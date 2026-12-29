'use strict';

// 页面交替 A/B 基准（Chromium / Edge）：同一时段内背靠背比较 baseline 与候选 viewer.html（每次样本新启浏览器）。
// 用法与判读口径见 scripts/bench/README.md；背景见 docs/adr/0007。
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const {
  ROOT,
  DEFAULT_OUT,
  argOf,
  parsePositiveInt,
  requireFile,
  timestampLabel,
  resolveDocs,
  stats,
  revision,
  injectViewer,
  writeJson
} = require('./common');

const HELP = `页面交替 A/B 基准（Chromium / Edge，headless）

用法：
  node scripts/bench/ab-page.js --baseline <旧 viewer.html> [--candidate dist/viewer.html]
    [--samples 6] [--docs small,readme-real,medium,heavy,gbk] [--fixtures scripts/bench/fixtures]
    [--channel msedge] [--label <标签>] [--out-dir .scratch/bench]

说明：
  - 两侧 viewer.html 用相同的 5 个占位符注入 fixtures（与 mdview.ps1 一致），每侧每个样本新启浏览器。
  - 需要 Chromium/Edge（依赖 CDP 指标）；默认通道：--channel > PLAYWRIGHT_CHANNEL > Windows 上 msedge，
    其他平台用 Playwright 自带 Chromium（npx playwright install chromium）。
  - 配对差值 = baseline - candidate（正数表示候选更快）；原始 JSON 写入 <out-dir>/page-<label>.json。`;

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(HELP);
  process.exit(0);
}

const { chromium } = require('@playwright/test');

const KEYS = ['contentReadyMs', 'scriptDurationMs', 'taskDurationMs', 'longTaskTotalMs', 'jsHeapUsedMb'];

function initObserver() {
  const p = (window.__perf = { longTasks: [], marks: {} });
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) p.longTasks.push({ start: +e.startTime.toFixed(1), dur: +e.duration.toFixed(1) });
    }).observe({ entryTypes: ['longtask'] });
  } catch (e) {}
  const check = () => {
    if (!p.marks.contentReady) {
      const c = document.getElementById('content');
      if (c && c.childElementCount > 0 && !document.body.classList.contains('landing')) {
        p.marks.contentReady = +performance.now().toFixed(1);
      }
    }
    if (!p.marks.mermaidDone) {
      const m = document.querySelector('#content .mermaid');
      if (m && (m.querySelector('svg') || m.closest('.mermaid-error'))) p.marks.mermaidDone = +performance.now().toFixed(1);
    }
  };
  document.addEventListener('DOMContentLoaded', () => {
    p.marks.domContentLoaded = +performance.now().toFixed(1);
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-processed'] });
    const loop = () => {
      check();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  window.addEventListener('load', () => {
    p.marks.load = +performance.now().toFixed(1);
    check();
  });
}

async function measure(url, expectMermaid, channel, docName, who) {
  const browser = await chromium.launch({ headless: true, ...(channel ? { channel } : {}) });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 } });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');
    await page.addInitScript(initObserver);
    await page.goto(url, { waitUntil: 'load', timeout: 30000 });
    await page.waitForFunction(() => window.__perf && window.__perf.marks && window.__perf.marks.contentReady > 0, null, { timeout: 15000 });
    if (expectMermaid) await page.waitForFunction(() => window.__perf.marks.mermaidDone > 0, null, { timeout: 20000 });
    await page.waitForTimeout(120);
    const data = await page.evaluate(() => ({
      marks: window.__perf.marks,
      longTasks: window.__perf.longTasks,
      mermaidSvgs: document.querySelectorAll('#content .mermaid svg').length,
      mermaidErrors: document.querySelectorAll('#content .mermaid-error').length
    }));
    if (expectMermaid && (data.mermaidSvgs === 0 || data.mermaidErrors > 0)) {
      throw new Error(`Mermaid 未正确渲染（${docName} · ${who}）：svg=${data.mermaidSvgs}, error=${data.mermaidErrors}`);
    }
    const raw = (await cdp.send('Performance.getMetrics')).metrics;
    const m = {};
    for (const x of raw) m[x.name] = x.value;
    return {
      contentReadyMs: +data.marks.contentReady.toFixed(1),
      mermaidDoneMs: data.marks.mermaidDone !== undefined ? +data.marks.mermaidDone.toFixed(1) : null,
      longTaskCount: data.longTasks.length,
      longTaskTotalMs: +data.longTasks.reduce((a, x) => a + x.dur, 0).toFixed(1),
      scriptDurationMs: +((m.ScriptDuration || 0) * 1000).toFixed(1),
      taskDurationMs: +((m.TaskDuration || 0) * 1000).toFixed(1),
      jsHeapUsedMb: +((m.JSHeapUsedSize || 0) / 1048576).toFixed(2),
      mermaidSvgs: data.mermaidSvgs,
      mermaidErrors: data.mermaidErrors
    };
  } finally {
    await browser.close();
  }
}

function summarize(pairs) {
  const summary = {};
  for (const key of KEYS) {
    summary[key] = {
      A: stats(pairs.map(p => p.A[key])),
      B: stats(pairs.map(p => p.B[key])),
      improvement: stats(pairs.map(p => p.A[key] - p.B[key]))
    };
  }
  const mermaidPairs = pairs.filter(p => p.A.mermaidDoneMs !== null && p.B.mermaidDoneMs !== null);
  if (mermaidPairs.length) {
    summary.mermaidDoneMs = {
      A: stats(mermaidPairs.map(p => p.A.mermaidDoneMs)),
      B: stats(mermaidPairs.map(p => p.B.mermaidDoneMs)),
      improvement: stats(mermaidPairs.map(p => p.A.mermaidDoneMs - p.B.mermaidDoneMs))
    };
  }
  return summary;
}

async function main() {
  const baselineArg = argOf(process.argv, 'baseline');
  if (!baselineArg) throw new Error('缺少 --baseline（旧 viewer.html 路径）');
  const baseline = requireFile(baselineArg, '--baseline');
  const candidate = requireFile(argOf(process.argv, 'candidate', path.join(ROOT, 'dist', 'viewer.html')), '--candidate');
  const samples = parsePositiveInt(process.argv, 'samples', 6);
  const docs = resolveDocs(process.argv, argOf(process.argv, 'fixtures'));
  const channel = argOf(process.argv, 'channel', process.env.PLAYWRIGHT_CHANNEL || (process.platform === 'win32' ? 'msedge' : '')) || undefined;
  const label = argOf(process.argv, 'label', timestampLabel('page'));
  const outDir = path.resolve(argOf(process.argv, 'out-dir', DEFAULT_OUT));

  const pageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-bench-pages-'));
  try {
    const entries = docs.map((doc, i) => {
      const files = {
        A: injectViewer(baseline, doc.file, path.join(pageDir, `A-${i}.html`)),
        B: injectViewer(candidate, doc.file, path.join(pageDir, `B-${i}.html`))
      };
      const expectMermaid = /```\s*mermaid\b/.test(fs.readFileSync(doc.file, 'utf8'));
      return {
        name: doc.name,
        expectMermaid,
        urls: { A: pathToFileURL(files.A).href, B: pathToFileURL(files.B).href }
      };
    });

    const result = {
      label,
      kind: 'ab-page',
      startedAt: new Date().toISOString(),
      revision: revision(),
      baseline,
      candidate,
      channel: channel || 'playwright-chromium',
      samples,
      docs: {}
    };

    // 预热一对（不计入样本）。
    await measure(entries[0].urls.A, entries[0].expectMermaid, channel, entries[0].name, 'A');
    await measure(entries[0].urls.B, entries[0].expectMermaid, channel, entries[0].name, 'B');

    for (const entry of entries) {
      const pairs = [];
      for (let i = 0; i < samples; i++) {
        const order = i % 2 === 0 ? ['A', 'B'] : ['B', 'A'];
        const rec = { pair: i + 1, order: order.join('') };
        for (const who of order) rec[who] = await measure(entry.urls[who], entry.expectMermaid, channel, entry.name, who);
        rec.diffContentReady = +(rec.A.contentReadyMs - rec.B.contentReadyMs).toFixed(1);
        rec.diffScript = +(rec.A.scriptDurationMs - rec.B.scriptDurationMs).toFixed(1);
        if (rec.A.mermaidDoneMs !== null && rec.B.mermaidDoneMs !== null) {
          rec.diffMermaidDone = +(rec.A.mermaidDoneMs - rec.B.mermaidDoneMs).toFixed(1);
        }
        pairs.push(rec);
      }
      result.docs[entry.name] = { summary: summarize(pairs), pairs };
    }

    result.finishedAt = new Date().toISOString();
    const outFile = writeJson(outDir, `page-${label}.json`, result);
    console.log('saved ' + outFile);
    for (const entry of entries) {
      const s = result.docs[entry.name].summary;
      console.log(
        entry.name.padEnd(12),
        'contentReady', `A=${s.contentReadyMs.A.p50} B=${s.contentReadyMs.B.p50} improve=${s.contentReadyMs.improvement.p50}`,
        'script', `improve=${s.scriptDurationMs.improvement.p50}`,
        'heap', `A=${s.jsHeapUsedMb.A.p50} B=${s.jsHeapUsedMb.B.p50}`,
        s.mermaidDoneMs ? `mermaid A=${s.mermaidDoneMs.A.p50} B=${s.mermaidDoneMs.B.p50} improve=${s.mermaidDoneMs.improvement.p50}` : ''
      );
    }
  } finally {
    fs.rmSync(pageDir, { recursive: true, force: true });
  }
}

main().catch(err => {
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
});