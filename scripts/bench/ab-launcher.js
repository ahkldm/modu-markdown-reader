'use strict';

// 启动器交替 A/B 基准（Windows）：同一时段内背靠背交替运行 baseline 与候选启动器，抵消系统状态漂移。
// 用法与判读口径见 scripts/bench/README.md；背景见 docs/adr/0007。
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const {
  ROOT,
  DEFAULT_OUT,
  argOf,
  parsePositiveInt,
  requireFile,
  timestampLabel,
  resolveDocs,
  nowMs,
  stats,
  sha256File,
  decodePsOutput,
  revision,
  writeJson
} = require('./common');

const HELP = `启动器交替 A/B 基准（仅 Windows；调用 Windows PowerShell 5.1）

用法：
  node scripts/bench/ab-launcher.js --baseline <旧 mdview.ps1> [--candidate windows/mdview.ps1]
    [--samples 10] [--warm-samples 6] [--warm-doc medium]
    [--docs small,readme-real,medium,heavy,gbk] [--fixtures scripts/bench/fixtures]
    [--label <标签>] [--out-dir .scratch/bench]

说明：
  - baseline 必填；两侧启动器各自按自身布局查找 viewer.html（发布包同目录 / 源码仓库 ../dist/viewer.html）。
  - 冷启动每个样本用全新 LOCALAPPDATA；热启动共用一个已填充缓存的 LOCALAPPDATA。
  - 配对差值 = baseline - candidate（正数表示候选更快）；原始 JSON 写入 <out-dir>/launcher-<label>.json。
  - 判读口径与限制见 scripts/bench/README.md。`;

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(HELP);
  process.exit(0);
}

const PS5 = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

function runLauncher(launcher, docPath, localAppData) {
  const t0 = nowMs();
  let raw;
  try {
    raw = execFileSync(PS5, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', launcher, docPath, '-NoOpen'], {
      env: { ...process.env, LOCALAPPDATA: localAppData },
      encoding: 'buffer',
      windowsHide: true
    });
  } catch (err) {
    const detail = err.stderr ? decodePsOutput(err.stderr).trim() : err.message;
    throw new Error(`启动器运行失败（${launcher}）：${detail}`);
  }
  const wallMs = nowMs() - t0;
  const outPath = decodePsOutput(raw).trim().split(/\r?\n/).pop().trim();
  if (!fs.existsSync(outPath)) throw new Error('启动器输出缓存页不存在：' + outPath);
  return { wallMs: +wallMs.toFixed(2), outPath };
}

function main() {
  if (process.platform !== 'win32') throw new Error('ab-launcher 仅支持 Windows（调用 Windows PowerShell 5.1）');
  const baselineArg = argOf(process.argv, 'baseline');
  if (!baselineArg) throw new Error('缺少 --baseline（旧启动器路径）');
  const baseline = requireFile(baselineArg, '--baseline');
  const candidate = requireFile(argOf(process.argv, 'candidate', path.join(ROOT, 'windows', 'mdview.ps1')), '--candidate');
  const samples = parsePositiveInt(process.argv, 'samples', 10);
  const warmSamples = Number(argOf(process.argv, 'warm-samples', '6'));
  if (!Number.isInteger(warmSamples) || warmSamples < 0) throw new Error('--warm-samples 须为非负整数');
  const docs = resolveDocs(process.argv, argOf(process.argv, 'fixtures'));
  const warmDocArg = argOf(process.argv, 'warm-doc');
  const warmDocName = warmDocArg || (docs.some(d => d.name === 'medium') ? 'medium' : docs[0].name);
  const warmDoc = docs.find(d => d.name === warmDocName);
  if (warmSamples > 0 && !warmDoc) throw new Error(`--warm-doc 须在 --docs 中：${warmDocName}`);
  const label = argOf(process.argv, 'label', timestampLabel('launcher'));
  const outDir = path.resolve(argOf(process.argv, 'out-dir', DEFAULT_OUT));

  const result = {
    label,
    kind: 'ab-launcher',
    startedAt: new Date().toISOString(),
    revision: revision(),
    baseline,
    candidate,
    fixturesDir: path.resolve(argOf(process.argv, 'fixtures', path.join(__dirname, 'fixtures'))),
    cold: {},
    warm: null
  };

  // 预热（不计）：填系统文件缓存，排除首次运行偏差。
  {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-ab-warmup-'));
    try {
      runLauncher(candidate, docs[0].file, tmp);
      runLauncher(baseline, docs[0].file, tmp);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }

  // ---- 冷启动：每对 AB/BA 交替，每侧独立 LOCALAPPDATA ----
  for (const doc of docs) {
    const pairs = [];
    const equivalence = {};
    for (let i = 0; i < samples; i++) {
      const order = i % 2 === 0 ? ['A', 'B'] : ['B', 'A'];
      const rec = { pair: i + 1, order: order.join('') };
      for (const who of order) {
        const local = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-ab-cold-'));
        try {
          const r = runLauncher(who === 'A' ? baseline : candidate, doc.file, local);
          rec[who] = r.wallMs;
          if (i === samples - 1) {
            equivalence[who] = { sha256: sha256File(r.outPath), bytes: fs.statSync(r.outPath).size };
          }
        } finally {
          fs.rmSync(local, { recursive: true, force: true });
        }
      }
      rec.diff = +(rec.A - rec.B).toFixed(2);
      pairs.push(rec);
    }
    if (equivalence.A && equivalence.B) equivalence.shaEqual = equivalence.A.sha256 === equivalence.B.sha256;
    result.cold[doc.name] = {
      A: stats(pairs.map(p => p.A)),
      B: stats(pairs.map(p => p.B)),
      improvement: stats(pairs.map(p => p.diff)),
      equivalence,
      pairs
    };
  }

  // ---- 热启动：共用已填充缓存的 LOCALAPPDATA ----
  if (warmSamples > 0) {
    const shared = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-ab-warm-'));
    try {
      // 两侧各自先填好自己的缓存键（viewer.html mtime 不同会生成不同键），保证正式样本都处于缓存已存在状态。
      runLauncher(candidate, warmDoc.file, shared);
      runLauncher(baseline, warmDoc.file, shared);
      const pairs = [];
      for (let i = 0; i < warmSamples; i++) {
        const order = i % 2 === 0 ? ['A', 'B'] : ['B', 'A'];
        const rec = { pair: i + 1, order: order.join('') };
        for (const who of order) {
          rec[who] = runLauncher(who === 'A' ? baseline : candidate, warmDoc.file, shared).wallMs;
        }
        rec.diff = +(rec.A - rec.B).toFixed(2);
        pairs.push(rec);
      }
      result.warm = {
        doc: warmDoc.name,
        A: stats(pairs.map(p => p.A)),
        B: stats(pairs.map(p => p.B)),
        improvement: stats(pairs.map(p => p.diff)),
        pairs
      };
    } finally {
      fs.rmSync(shared, { recursive: true, force: true });
    }
  }

  result.finishedAt = new Date().toISOString();
  const outFile = writeJson(outDir, `launcher-${label}.json`, result);
  console.log('saved ' + outFile);
  console.log('equivalence:', JSON.stringify(Object.fromEntries(docs.map(d => [d.name, result.cold[d.name].equivalence.shaEqual]))));
  for (const doc of docs) {
    const c = result.cold[doc.name];
    console.log(doc.name.padEnd(15), 'cold A', JSON.stringify(c.A), 'B', JSON.stringify(c.B), 'improve', JSON.stringify(c.improvement));
  }
  if (result.warm) {
    const w = result.warm;
    console.log((w.doc + ' (warm)').padEnd(15), 'A', JSON.stringify(w.A), 'B', JSON.stringify(w.B), 'improve', JSON.stringify(w.improvement));
  }
}

try {
  main();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}