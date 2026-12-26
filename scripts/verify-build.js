'use strict';

// 可复现构建校验：连续两次构建到不同路径，比对 SHA-256，并检查运行时离线约束。
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '..');
const buildScript = path.join(repoRoot, 'build', 'build.js');
const outA = path.join(repoRoot, 'dist', 'viewer.html');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'modu-verify-'));
const outB = path.join(tmpDir, 'viewer.html');

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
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

  console.log('reproducible build ok');
  console.log('sha256=' + hashA);
  console.log('bytes=' + Buffer.byteLength(html, 'utf8'));
  console.log('offline runtime checks ok');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}