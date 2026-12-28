'use strict';

// 可复现构建校验：连续两次构建到不同路径，比对 SHA-256，并检查运行时离线约束与墨印狸奴品牌标不变量。
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..');
const buildScript = path.join(repoRoot, 'build', 'build.js');
const outA = path.join(repoRoot, 'dist', 'viewer.html');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-verify-'));
const outB = path.join(tmpDir, 'viewer.html');

// 墨印狸奴固定色（静态图标 = 墨块 + 纸色猫首 + 朱砂鼻点；见 docs/adr/0002）
const EMBLEM = { ink: '#27231C', paper: '#F3EEE3', accent: '#B23E2A' };
const ICO_REQUIRED_SIZES = [16, 32, 48, 256];

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function failBrandmark(msg) {
  throw new Error('品牌标校验失败：' + msg);
}

function failNaming(msg) {
  throw new Error('命名校验失败：' + msg);
}

// 命名不变量（见 docs/adr/0005）：显示名 墨印狸奴 · Yinli、包名 yinli-markdown-reader、存储键 yinli.*（保留 modu.* 迁移读取）。
function verifyNaming(html) {
  const titleMatch = html.match(/<title>([^<]*)<\/title>/);
  if (!titleMatch || !titleMatch[1].includes('墨印狸奴') || !titleMatch[1].includes('Yinli')) failNaming('页面 <title> 须含「墨印狸奴 · Yinli」');
  if (!/<span class="brand-name">墨印狸奴<\/span>/.test(html)) failNaming('.brand-name 须为「墨印狸奴」');
  if (!/<span class="brand-sub">Yinli · Markdown 阅读器<\/span>/.test(html)) failNaming('.brand-sub 须含「Yinli」');
  if (html.includes('墨读')) failNaming('页面仍含旧名「墨读」');
  if (!/var LS_PREFS = 'yinli\.prefs\.v1'/.test(html)) failNaming('主题偏好键未切到 yinli.prefs.v1');
  if (!/var LS_RECENT = 'yinli\.recent\.v2'/.test(html)) failNaming('最近阅读键未切到 yinli.recent.v2');
  if (!/var LS_PROGRESS = 'yinli\.progress\.v1'/.test(html)) failNaming('阅读位置键未切到 yinli.progress.v1');
  if (!/var LS_OLD_RECENT = 'modu\.recent\.v2'/.test(html)) failNaming('缺少旧 modu.recent.v2 的迁移读取');
  if (!/var LS_OLD_PREFS = 'modu\.prefs\.v1'/.test(html)) failNaming('缺少旧 modu.prefs.v1 的迁移读取');
  if (!/var LS_OLD_PROGRESS = 'modu\.progress\.v1'/.test(html)) failNaming('缺少旧 modu.progress.v1 的迁移读取');
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  if (pkg.name !== 'yinli-markdown-reader') failNaming('package.json name 须为 yinli-markdown-reader');
  const logoSvg = fs.readFileSync(path.join(repoRoot, 'docs', 'logo.svg'), 'utf8');
  if (!/aria-label=["']墨印狸奴["']/.test(logoSvg)) failNaming('docs/logo.svg 的 aria-label 须为「墨印狸奴」');
}

function hasFill(svg, color) {
  return new RegExp(`fill=["']${color}["']`, 'i').test(svg);
}

// 品牌标 SVG 一律是纯路径内联实现：无 <text>/字体依赖、无位图、无外链（内部 url(#id) 允许）。
function assertEmblemSvg(svg, label) {
  if (!/<svg\b/i.test(svg)) failBrandmark(`${label} 不是 <svg>`);
  if (/<text\b|<tspan\b|font-family|font-/i.test(svg)) failBrandmark(`${label} 含文本/字体依赖`);
  if (!/<path\b/i.test(svg)) failBrandmark(`${label} 缺少 <path>`);
  if (/<image\b|<use\b|href=/i.test(svg)) failBrandmark(`${label} 含位图或外链`);
  if (/url\((?!#)/i.test(svg)) failBrandmark(`${label} 含外部 url()`);
}

// 静态图标（favicon / docs/logo.svg）：不透明的「墨块 + 纸色猫首 + 朱砂鼻点」，不随主题变。
function assertStaticIcon(svg, label) {
  assertEmblemSvg(svg, label);
  for (const [part, color] of [['墨块', EMBLEM.ink], ['纸色猫首', EMBLEM.paper], ['朱砂鼻点', EMBLEM.accent]]) {
    if (!hasFill(svg, color)) failBrandmark(`${label} 缺少${part}（${color}）`);
  }
}

// 1) favicon：URL 编码的内联 SVG 静态图标。
function verifyFavicon(html) {
  const iconMatch = html.match(/<link\b[^>]*rel=["']icon["'][^>]*href="(data:image\/svg\+xml,[^"]+)"/i);
  if (!iconMatch) failBrandmark('缺少 URL 编码的内联 favicon（data:image/svg+xml）');
  let favicon;
  try { favicon = decodeURIComponent(iconMatch[1].slice('data:image/svg+xml,'.length)); } catch (e) { failBrandmark('favicon data URI 不是合法的 URL 编码'); }
  assertStaticIcon(favicon, 'favicon');
}

// 2) 顶栏印章位：内联 SVG —— currentColor 墨块 + <mask> 负形猫首 + .seal-nose 鼻点（不再是「墨」字）。
function verifySealTile(html) {
  const sealMatch = html.match(/<span class="brand-seal"[^>]*>([\s\S]*?)<\/span>/);
  if (!sealMatch) failBrandmark('找不到顶栏 .brand-seal');
  const seal = sealMatch[1].trim();
  if (!/^<svg\b/i.test(seal)) failBrandmark('.brand-seal 内不是内联 <svg>');
  assertEmblemSvg(seal, '.brand-seal');
  if (!/<mask\b[^>]*\bid=["']yinliSealMask["']/i.test(seal)) failBrandmark('.brand-seal 缺少 <mask id="yinliSealMask"> 负形镂空');
  if (!/<rect\b/i.test(seal) || !/fill=["']currentColor["']/i.test(seal)) failBrandmark('.brand-seal 墨块必须 fill="currentColor"');
  if (!/mask=["']url\(#yinliSealMask\)["']/i.test(seal)) failBrandmark('.brand-seal 墨块须 mask="url(#yinliSealMask)"');
  if (!/class=["']seal-nose["']/i.test(seal)) failBrandmark('.brand-seal 缺少朱砂鼻点（.seal-nose）');
  if (!/viewBox=["']0 0 64 64["']/i.test(seal)) failBrandmark('.brand-seal 标 viewBox 应为 0 0 64 64');
  if (/>\s*墨\s*</.test(seal)) failBrandmark('.brand-seal 仍是旧「墨」字 Emblem');

  // 3) .brand-seal 样式：不再依赖字体排字；鼻点跟随 --accent。
  const cssMatch = html.match(/\.brand-seal\s*\{([^}]*)\}/);
  if (!cssMatch) failBrandmark('缺少 .brand-seal 样式规则');
  if (/font-family|font-size|font-weight/.test(cssMatch[1])) failBrandmark('.brand-seal 不应再依赖字体排「墨」字');
  if (!/\.brand-seal\s+\.seal-nose\s*\{[^}]*fill\s*:\s*var\(--accent\)/.test(html)) failBrandmark('.brand-seal .seal-nose 须 fill:var(--accent)');
}

// 4) docs 品牌资产：docs/logo.svg（静态图标母版）+ docs/logo-preview.png（品牌板）。
function verifyDocsEmblem() {
  const logoSvgPath = path.join(repoRoot, 'docs', 'logo.svg');
  if (!fs.existsSync(logoSvgPath)) failBrandmark('缺少 docs/logo.svg');
  assertStaticIcon(fs.readFileSync(logoSvgPath, 'utf8'), 'docs/logo.svg');
  const previewPath = path.join(repoRoot, 'docs', 'logo-preview.png');
  if (!fs.existsSync(previewPath) || fs.statSync(previewPath).size < 400) failBrandmark('缺少品牌板 docs/logo-preview.png');
}

// 5) ICO：含 16/32/48/256 四帧，均嵌 PNG 且真实像素尺寸与目录项一致；返回帧尺寸列表。
function verifyIco() {
  const icoPath = path.join(repoRoot, 'windows', 'markdown-viewer.ico');
  if (!fs.existsSync(icoPath)) failBrandmark('缺少 windows/markdown-viewer.ico');
  const ico = fs.readFileSync(icoPath);
  if (ico.readUInt16LE(0) !== 0 || ico.readUInt16LE(2) !== 1) failBrandmark('ICO 头无效（reserved/type）');
  const count = ico.readUInt16LE(4);
  if (count < ICO_REQUIRED_SIZES.length) failBrandmark(`ICO 帧数不足（${count}）`);
  const sizes = [];
  for (let i = 0; i < count; i++) {
    const e = 6 + i * 16;
    const w = ico[e] === 0 ? 256 : ico[e];
    const h = ico[e + 1] === 0 ? 256 : ico[e + 1];
    const len = ico.readUInt32LE(e + 8);
    const off = ico.readUInt32LE(e + 12);
    if (w !== h) failBrandmark(`ICO 第 ${i + 1} 帧非正方形（${w}×${h}）`);
    if (off + len > ico.length) failBrandmark(`ICO 第 ${i + 1} 帧越界`);
    if (ico.subarray(off, off + 8).toString('hex') !== '89504e470d0a1a0a') failBrandmark(`ICO ${w}px 帧不是 PNG`);
    const pw = ico.readUInt32BE(off + 16), ph = ico.readUInt32BE(off + 20);
    if (pw !== w || ph !== h) failBrandmark(`ICO ${w}px 帧实际 PNG 尺寸 ${pw}×${ph} 与目录项不符`);
    sizes.push(w);
  }
  if (sizes.some((s, i) => i > 0 && s <= sizes[i - 1])) failBrandmark(`ICO 帧尺寸须严格递增，实际 ${sizes.join(',')}`);
  for (const need of ICO_REQUIRED_SIZES) {
    if (!sizes.includes(need)) failBrandmark(`ICO 缺少 ${need}px 帧（实际 ${sizes.join(',')}）`);
  }
  return sizes;
}

// 品牌标不变量入口（墨印狸奴，见 GLOSSARY.md 与 docs/adr/0001–0004）。
function verifyBrandmark(html) {
  verifyFavicon(html);
  verifySealTile(html);
  verifyDocsEmblem();
  const icoSizes = verifyIco();
  console.log(`brandmark checks ok (墨印狸奴：favicon·印章位·docs/logo·ico ${icoSizes.join('/')})`);
}

try {
  execFileSync(process.execPath, [buildScript, outA], { cwd: repoRoot, stdio: 'inherit' });
  execFileSync(process.execPath, [buildScript, outB], { cwd: repoRoot, stdio: 'inherit' });
  const hashA = sha256(outA);
  const hashB = sha256(outB);
  if (hashA !== hashB) {
    throw new Error(`不可复现构建：\n  A=${hashA}\n  B=${hashB}`);
  }

  const html = fs.readFileSync(outA, 'utf8');
  const checks = [
    [/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']https?:/i, '外部样式表'],
    [/<script\b[^>]*\bsrc=["']https?:/i, '外部脚本'],
    [/miaoda\.feishu\.cn|fastly\.jsdelivr\.net|cdn\.jsdelivr\.net/i, '已知外部 CDN/字体域名'],
    [/__DOMPURIFY_JS__|__MARKED_JS__|__KATEX_CSS__/, '未替换的构建占位符']
  ];
  for (const [re, label] of checks) {
    if (re.test(html)) throw new Error('离线校验失败：' + label);
  }
  if (!html.includes('window.DOMPurify')) throw new Error('离线校验失败：DOMPurify 未内联');
  if (!html.includes('window.__DOC__')) throw new Error('离线校验失败：启动注入占位符缺失');

  verifyBrandmark(html);
  verifyNaming(html);
  console.log('naming checks ok (墨印狸奴 · Yinli：title·brand-name·存储键·package)');

  console.log('reproducible build ok');
  console.log('sha256=' + hashA);
  console.log('bytes=' + Buffer.byteLength(html, 'utf8'));
  console.log('offline runtime checks ok');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}