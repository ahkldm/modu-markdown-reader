'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const buildDir = __dirname;
const repoRoot = path.resolve(buildDir, '..');
const outPath = path.resolve(process.argv[2] || path.join(repoRoot, 'dist', 'viewer.html'));

// 统一换行为 LF，保证 Windows/macOS/Linux 检出（CRLF 或 LF）构建出相同字节。
const readText = name => fs.readFileSync(path.join(buildDir, name), 'utf8').replace(/\r\n?/g, '\n');
const tpl = readText('template.html');

// 阻止运行时外部资源回流：样式表/脚本必须内联，字体与依赖只能来自 build/。
if (/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']https?:/i.test(tpl)) {
  throw new Error('template.html contains an external stylesheet');
}
if (/<script\b[^>]*\bsrc=["']https?:/i.test(tpl)) {
  throw new Error('template.html contains an external script');
}
for (const banned of ['miaoda.feishu.cn', 'fastly.jsdelivr.net', 'cdn.jsdelivr.net']) {
  if (tpl.includes(banned)) throw new Error('template.html still references ' + banned);
}
const esc = s => s.replace(/<\/script/gi, '<\\/script');
const readVendor = name => esc(readText(name));
const marked = readVendor('marked.min.js');
const hljs = readVendor('highlight.min.js');
const katex = readVendor('katex.min.js');
const purify = readVendor('purify.min.js');
const mermaid = readVendor('mermaid.min.js');
let katexCss = readText('katex.min.css');

const fontRe = /src:url\(fonts\/([A-Za-z0-9_\-]+)\.woff2\)\s*format\("woff2"\),url\(fonts\/[^)]+\.woff\)\s*format\("woff"\),url\(fonts\/[^)]+\.ttf\)\s*format\("truetype"\)/g;
let fontHits = 0;
katexCss = katexCss.replace(fontRe, (m, name) => {
  fontHits++;
  const b64 = fs.readFileSync(path.join(buildDir, 'katex-fonts', name + '.woff2')).toString('base64');
  return 'src:url(data:font/woff2;base64,' + b64 + ') format("woff2")';
});
if (fontHits !== 20) throw new Error('katex font-face replace count=' + fontHits);
if (/fonts\//.test(katexCss)) throw new Error('katex css still references external fonts');
if (/<\/style/i.test(katexCss)) throw new Error('katex css contains </style');

const placeholders = [
  '/*__MARKED_JS__*/',
  '/*__HLJS_JS__*/',
  '/*__KATEX_JS__*/',
  '/*__DOMPURIFY_JS__*/',
  '/*__MERMAID_JS__*/',
  '/*__KATEX_CSS__*/'
];
for (const p of placeholders) {
  if (!tpl.includes(p)) throw new Error('placeholder missing: ' + p);
}

const out = tpl
  .replace('/*__MARKED_JS__*/', () => marked)
  .replace('/*__HLJS_JS__*/', () => hljs)
  .replace('/*__KATEX_JS__*/', () => katex)
  .replace('/*__DOMPURIFY_JS__*/', () => purify)
  .replace('/*__MERMAID_JS__*/', () => mermaid)
  .replace('/*__KATEX_CSS__*/', () => katexCss);

if (/<\/script/i.test(out.slice(out.lastIndexOf('<script>') + 8, out.lastIndexOf('</script>')))) {
  throw new Error('unexpected closing script inside app script');
}

// 语法自检：只编译、不执行应用脚本，避免产生任何临时文件。
const appStart = out.lastIndexOf('<script>');
const appEnd = out.lastIndexOf('</script>');
const appJs = out.slice(appStart + 8, appEnd);
new vm.Script(appJs, { filename: 'yinli-app.js' });

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, out, 'utf8');
const bytes = Buffer.from(out, 'utf8');
const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
console.log('built', outPath);
console.log('bytes=' + bytes.length);
console.log('sha256=' + sha256);
console.log('app js bytes=' + Buffer.byteLength(appJs, 'utf8'), '(syntax ok)');