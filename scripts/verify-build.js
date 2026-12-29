'use strict';

// 可复现构建校验：连续两次构建到不同路径，比对 SHA-256，并检查运行时离线约束与圆相狸奴品牌标不变量。
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { execFileSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..');
const buildScript = path.join(repoRoot, 'build', 'build.js');
const outA = path.join(repoRoot, 'dist', 'viewer.html');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-verify-'));
const outB = path.join(tmpDir, 'viewer.html');

// 圆相狸奴（enso emblem）的像素不变量（见 docs/adr/0006）：
// 墨环（暗像素）、纸底狸面（亮暖像素）、朱砂鼻点（红像素）、透明角/透明底。
const EMBLEM = { minInkPct: 8, minPaperPct: 10, minTransparentPct: 1, minRedPx: 2 };
const ICO_REQUIRED_SIZES = [16, 32, 48, 256];
// 启动性能预算（见 docs/adr/0007）：Mermaid 首屏不执行，且 viewer.html 体积不得高于优化前基线（db95f63）。
const VIEWER_BASE_BYTES = 3567471;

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
  const readme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');
  if (!/<img\b[^>]*src=["']docs\/logo\.png["'][^>]*alt=["']墨印狸奴/.test(readme)) failNaming('README.md 须用 docs/logo.png 展示标志（alt 以「墨印狸奴」开头）');
}

// 极简 PNG 解码（8-bit RGB / RGBA、非隔行）：只用于核对徽标像素不变量，不引第三方依赖。
function decodePng(buf, label) {
  if (buf.length < 8 || buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') failBrandmark(`${label} 不是 PNG`);
  let off = 8, w = 0, h = 0, depth = 0, ctype = 0, interlace = 0;
  const idat = [];
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('latin1', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; ctype = data[9]; interlace = data[12]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (depth !== 8 || interlace !== 0 || (ctype !== 6 && ctype !== 2)) {
    failBrandmark(`${label} 须为 8-bit 非隔行 RGB/RGBA PNG（实际 depth=${depth} ctype=${ctype} interlace=${interlace}）`);
  }
  const bpp = ctype === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const out = Buffer.alloc(stride * h);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const base = y * (stride + 1);
    const f = raw[base];
    const row = Buffer.from(raw.subarray(base + 1, base + 1 + stride));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? row[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      if (f === 1) row[x] = (row[x] + a) & 255;
      else if (f === 2) row[x] = (row[x] + b) & 255;
      else if (f === 3) row[x] = (row[x] + ((a + b) >> 1)) & 255;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        row[x] = (row[x] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
    }
    row.copy(out, y * stride);
    prev = row;
  }
  return {
    w, h, bpp, data: out,
    px(x, y) { const i = (y * w + x) * bpp; return bpp === 4 ? [out[i], out[i + 1], out[i + 2], out[i + 3]] : [out[i], out[i + 1], out[i + 2], 255]; }
  };
}

// 统计徽标像素：墨环（暗）、纸底狸面（亮暖）、朱砂鼻点（红）、透明。
function emblemStats(png) {
  let ink = 0, paper = 0, red = 0, transparent = 0;
  const total = png.w * png.h;
  for (let i = 0; i < total; i++) {
    const o = i * png.bpp;
    const r = png.data[o], g = png.data[o + 1], b = png.data[o + 2], a = png.bpp === 4 ? png.data[o + 3] : 255;
    if (a < 16) { transparent++; continue; }
    if (a > 200) {
      if (r < 90 && g < 90 && b < 90) ink++;
      if (r > 225 && g > 215 && b > 195) paper++;
      if (r > 140 && g < 100 && b < 100) red++;
    }
  }
  return { inkPct: ink / total * 100, paperPct: paper / total * 100, red, transparentPct: transparent / total * 100 };
}

// 圆相狸奴不变量：正方形 PNG；左上角透明（圆角/透明底）；墨环、纸底狸面、朱砂鼻点都在。
function assertEmblemPng(buf, label, { minSize = 32, maxSize = 4096, needRed = true } = {}) {
  const png = decodePng(buf, label);
  if (png.w !== png.h) failBrandmark(`${label} 须为正方形（实际 ${png.w}×${png.h}）`);
  if (png.w < minSize || png.w > maxSize) failBrandmark(`${label} 尺寸 ${png.w}px 超出范围 ${minSize}–${maxSize}`);
  const stats = emblemStats(png);
  if (stats.inkPct < EMBLEM.minInkPct) failBrandmark(`${label} 墨环占比过低（${stats.inkPct.toFixed(1)}%）`);
  if (stats.paperPct < EMBLEM.minPaperPct) failBrandmark(`${label} 纸底狸面占比过低（${stats.paperPct.toFixed(1)}%）`);
  if (needRed && stats.red < EMBLEM.minRedPx) failBrandmark(`${label} 缺少朱砂鼻点（红色像素 ${stats.red}）`);
  if (stats.transparentPct < EMBLEM.minTransparentPct) failBrandmark(`${label} 缺少透明角/透明底（透明像素 ${stats.transparentPct.toFixed(1)}%）`);
  if (png.px(0, 0)[3] !== 0) failBrandmark(`${label} 左上角应为透明`);
  return { png, stats };
}

// 1) favicon：base64 PNG data URI（纸底圆角方标：圆相狸奴），不随主题变。
function verifyFavicon(html) {
  if (/<link\b[^>]*rel=["']icon["'][^>]*href="data:image\/svg\+xml/i.test(html)) failBrandmark('favicon 仍是旧的 SVG data URI');
  const iconMatch = html.match(/<link\b[^>]*rel=["']icon["'][^>]*type=["']image\/png["'][^>]*href="data:image\/png;base64,([^"]+)"/i);
  if (!iconMatch) failBrandmark('缺少 base64 PNG favicon（data:image/png;base64,...）');
  assertEmblemPng(Buffer.from(iconMatch[1], 'base64'), 'favicon', { minSize: 48, maxSize: 256 });
}

// 2) 顶栏印章位：内联 base64 PNG 图标（纸底圆角方标），无字体依赖、无旧 SVG 墨印残留。
function verifySealTile(html) {
  const sealMatch = html.match(/<span class="brand-seal"[^>]*>([\s\S]*?)<\/span>/);
  if (!sealMatch) failBrandmark('找不到顶栏 .brand-seal');
  const seal = sealMatch[1].trim();
  if (!/^<img\b/i.test(seal)) failBrandmark('.brand-seal 内不是 <img> 图标');
  if (/<svg\b|<mask\b|<text\b|yinliSealMask|seal-nose/i.test(seal)) failBrandmark('.brand-seal 仍残留旧的 SVG 墨印标');
  if (/\bsrc=["'](?!data:image\/png;base64,)/i.test(seal)) failBrandmark('.brand-seal 的 <img> 须用 base64 PNG data URI（离线、无外链）');
  const srcMatch = seal.match(/\bsrc="data:image\/png;base64,([^"]+)"/);
  if (!srcMatch) failBrandmark('.brand-seal 缺少 base64 PNG 图标');
  assertEmblemPng(Buffer.from(srcMatch[1], 'base64'), '.brand-seal 图标', { minSize: 72, maxSize: 512 });

  // 3) .brand-seal 样式：不再依赖字体排字；保留 hover 弹簧回弹与按压反馈。
  const cssMatch = html.match(/\.brand-seal\s*\{([^}]*)\}/);
  if (!cssMatch) failBrandmark('缺少 .brand-seal 样式规则');
  if (/font-family|font-size|font-weight/.test(cssMatch[1])) failBrandmark('.brand-seal 不应再依赖字体排字');
  const imgCss = html.match(/\.brand-seal\s+img\s*\{([^}]*)\}/);
  if (!imgCss) failBrandmark('缺少 .brand-seal img 样式规则');
  if (!/width\s*:\s*\d+px/.test(imgCss[1]) || !/height\s*:\s*\d+px/.test(imgCss[1])) failBrandmark('.brand-seal img 须写死宽高');
  if (!/\.brand:hover\s+\.brand-seal\s*\{[^}]*rotate\(-7deg\)\s*scale\(1\.07\)/.test(html)) failBrandmark('.brand:hover .brand-seal 须保留 -7deg / 1.07 弹簧回弹');
  if (!/\.brand:active\s+\.brand-seal\s*\{[^}]*scale\(\.93\)/.test(html)) failBrandmark('.brand:active .brand-seal 须保留按压反馈');
}

// 4) docs 品牌资产：docs/logo.png（透明底母版）+ docs/logo-preview.png（品牌板）；旧 docs/logo.svg 已退役。
function verifyDocsEmblem() {
  const logoPath = path.join(repoRoot, 'docs', 'logo.png');
  if (!fs.existsSync(logoPath)) failBrandmark('缺少 docs/logo.png');
  const { stats } = assertEmblemPng(fs.readFileSync(logoPath), 'docs/logo.png', { minSize: 512, maxSize: 2048 });
  if (stats.transparentPct < 15) failBrandmark(`docs/logo.png 须为透明底母版（透明像素 ${stats.transparentPct.toFixed(1)}%）`);
  if (fs.existsSync(path.join(repoRoot, 'docs', 'logo.svg'))) failBrandmark('docs/logo.svg 已退役，应删除');
  const previewPath = path.join(repoRoot, 'docs', 'logo-preview.png');
  if (!fs.existsSync(previewPath) || fs.statSync(previewPath).size < 20000) failBrandmark('缺少品牌板 docs/logo-preview.png');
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
    if (ico[off + 24] !== 8 || ico[off + 25] !== 6) failBrandmark(`ICO ${w}px 帧须为 8-bit RGBA PNG（实际 depth=${ico[off + 24]} ctype=${ico[off + 25]}）`);
    sizes.push(w);
  }
  if (sizes.some((s, i) => i > 0 && s <= sizes[i - 1])) failBrandmark(`ICO 帧尺寸须严格递增，实际 ${sizes.join(',')}`);
  for (const need of ICO_REQUIRED_SIZES) {
    if (!sizes.includes(need)) failBrandmark(`ICO 缺少 ${need}px 帧（实际 ${sizes.join(',')}）`);
  }
  return sizes;
}

// 品牌标不变量入口（圆相狸奴，见 GLOSSARY.md 与 docs/adr/0006）。
function verifyBrandmark(html) {
  verifyFavicon(html);
  verifySealTile(html);
  verifyDocsEmblem();
  const icoSizes = verifyIco();
  console.log(`brandmark checks ok (圆相狸奴：favicon·印章位·docs/logo·ico ${icoSizes.join('/')})`);
}

// PowerShell 5.1 需要 UTF-8 BOM 才能正确解析含中文的脚本；.gitattributes 约定 *.ps1 为 CRLF（见 CONTRIBUTING.md）。
function verifyPowerShellScripts() {
  const files = [];
  for (const dir of ['windows', 'scripts']) {
    for (const name of fs.readdirSync(path.join(repoRoot, dir)).sort()) {
      if (/\.ps1$/i.test(name)) files.push(path.join(repoRoot, dir, name));
    }
  }
  if (!files.length) throw new Error('PowerShell 脚本校验失败：未找到 *.ps1');
  for (const file of files) {
    const buf = fs.readFileSync(file);
    const rel = path.relative(repoRoot, file).replace(/\\/g, '/');
    if (buf.length < 3 || buf[0] !== 0xEF || buf[1] !== 0xBB || buf[2] !== 0xBF) {
      throw new Error(`PowerShell 脚本校验失败：${rel} 须为 UTF-8 BOM（PowerShell 5.1 中文兼容）`);
    }
    for (let i = 0; i < buf.length; i++) {
      if (buf[i] === 0x0A && (i === 0 || buf[i - 1] !== 0x0D)) {
        throw new Error(`PowerShell 脚本校验失败：${rel} 含 LF 行尾，须为 CRLF（.gitattributes）`);
      }
    }
  }
  console.log(`PowerShell script checks ok (${files.length} 个 .ps1：UTF-8 BOM + CRLF)`);
}

// 启动性能预算：Mermaid 必须以不可执行文本内嵌，首屏不出现可执行 mermaid 脚本；dist 体积不得超过基线。
function verifyStartupBudget(html) {
  const holder = html.match(/<script\b[^>]*\bid=["']mermaidLib["'][^>]*>/i);
  if (!holder) throw new Error('启动性能预算失败：缺少 Mermaid 文本载体（id="mermaidLib"）');
  if (!/\btype=["']text\/plain["']/i.test(holder[0])) throw new Error('启动性能预算失败：mermaidLib 须为 type="text/plain"（不执行）');
  if (/<script(?![^>]*\btype=["']text\/plain["'])[^>]*>\s*"use strict";var __esbuild_esm_mermaid=/i.test(html)) {
    throw new Error('启动性能预算失败：Mermaid 仍在首屏作为可执行脚本内联');
  }
  const bytes = Buffer.byteLength(html, 'utf8');
  if (bytes > VIEWER_BASE_BYTES) {
    throw new Error(`启动性能预算失败：viewer.html ${bytes} B 超出基线 ${VIEWER_BASE_BYTES} B（+${bytes - VIEWER_BASE_BYTES} B）`);
  }
  console.log(`startup budget checks ok (Mermaid 延迟执行；viewer.html ${bytes} B ≤ ${VIEWER_BASE_BYTES} B)`);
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
  verifyPowerShellScripts();
  verifyStartupBudget(html);

  console.log('reproducible build ok');
  console.log('sha256=' + hashA);
  console.log('bytes=' + Buffer.byteLength(html, 'utf8'));
  console.log('offline runtime checks ok');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}