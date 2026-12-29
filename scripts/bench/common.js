'use strict';

// scripts/bench 共用工具：参数解析、fixture 解析、统计与页面注入（见 scripts/bench/README.md 与 docs/adr/0007）。
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const FIXTURES = path.join(__dirname, 'fixtures');
const DEFAULT_OUT = path.join(ROOT, '.scratch', 'bench');
const DEFAULT_DOCS = 'small,readme-real,medium,heavy,gbk';

function argOf(argv, name, def) {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : def;
}

function parsePositiveInt(argv, name, def) {
  const raw = argOf(argv, name, String(def));
  const value = Number(raw);
  if (!Number.isInteger(value) || value < 1) throw new Error(`--${name} 须为正整数：${raw}`);
  return value;
}

function requireFile(input, label) {
  const full = path.resolve(input);
  if (!fs.existsSync(full) || !fs.statSync(full).isFile()) throw new Error(`${label} 不存在或不是文件：${full}`);
  return full;
}

function timestampLabel(prefix) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  return prefix + '-' + stamp;
}

function resolveDocs(argv, fixturesDir) {
  const dir = fixturesDir ? path.resolve(fixturesDir) : FIXTURES;
  const raw = argOf(argv, 'docs', DEFAULT_DOCS);
  const items = raw.split(',').map(s => s.trim()).filter(Boolean);
  if (!items.length) throw new Error('--docs 不能为空');
  return items.map(item => {
    const isPath = /\.md$/i.test(item) || item.includes('/') || item.includes('\\');
    const file = requireFile(isPath ? item : path.join(dir, item + '.md'), '基准文档');
    return { name: path.basename(file).replace(/\.md$/i, ''), file };
  });
}

function nowMs() {
  return Number(process.hrtime.bigint() / 1000n) / 1000;
}

function stats(arr) {
  if (!arr || !arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  const q = p => s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))];
  return { n: s.length, min: +s[0].toFixed(1), p50: +q(0.5).toFixed(1), max: +s[s.length - 1].toFixed(1) };
}

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function decodePsOutput(buf) {
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buf);
  if (!utf8.includes('\uFFFD')) return utf8;
  return new TextDecoder('gbk').decode(buf);
}

function revision() {
  try {
    return execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return null;
  }
}

function b64(s) {
  return Buffer.from(s, 'utf8').toString('base64');
}

// 按 mdview.ps1 的 5 个占位符把一个 viewer.html 注入为可打开的缓存页（供页面基准使用）。
function injectViewer(templateFile, docFile, outFile) {
  const tpl = fs.readFileSync(templateFile, 'utf8');
  for (const placeholder of ['__DOC_B64__', '__DOC_NAME_B64__', '__DOC_PATH_B64__', '__BASE_URL_B64__', '__DOC_TIME_B64__']) {
    if (!tpl.includes(placeholder)) throw new Error(`viewer.html 缺少注入占位符 ${placeholder}：${templateFile}`);
  }
  const full = path.resolve(docFile);
  const dir = path.dirname(full) + path.sep;
  let baseUrl = '';
  try {
    baseUrl = pathToFileURL(dir).href;
  } catch {
    baseUrl = '';
  }
  const html = tpl
    .replaceAll('__DOC_B64__', fs.readFileSync(full).toString('base64'))
    .replaceAll('__DOC_NAME_B64__', b64(path.basename(full)))
    .replaceAll('__DOC_PATH_B64__', b64(full))
    .replaceAll('__BASE_URL_B64__', b64(baseUrl))
    .replaceAll('__DOC_TIME_B64__', b64('2000-01-01 00:00'));
  fs.writeFileSync(outFile, html, 'utf8');
  return outFile;
}

function writeJson(outDir, filename, data) {
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, filename);
  fs.writeFileSync(outFile, JSON.stringify(data, null, 2));
  return outFile;
}

module.exports = {
  ROOT,
  FIXTURES,
  DEFAULT_OUT,
  DEFAULT_DOCS,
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
  injectViewer,
  writeJson
};