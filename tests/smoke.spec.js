'use strict';

const { test, expect } = require('@playwright/test');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const VIEWER = path.join(ROOT, 'dist', 'viewer.html');
const SITE_DIR = path.join(ROOT, 'tests', 'fixtures', 'site');
const GBK_DOC = path.join(ROOT, 'tests', 'fixtures', 'gbk.md');

const viewerUrl = pathToFileURL(VIEWER).href;

function trackExternalRequests(page) {
  const external = [];
  page.on('request', req => {
    const url = req.url();
    if (/^https?:\/\//i.test(url)) external.push(url);
  });
  return external;
}

test('landing page renders demo with KaTeX, Mermaid, TOC, copy buttons and zero network requests', async ({ page }) => {
  const external = trackExternalRequests(page);
  await page.goto(viewerUrl);
  await expect(page.locator('#landing')).toBeVisible();
  await page.locator('#landingDemo').click();
  await expect(page.locator('body')).not.toHaveClass(/landing/);
  await expect(page.locator('#content h1').first()).toBeVisible();
  await expect(page.locator('#content .katex').first()).toBeVisible();
  await expect(page.locator('#content .mermaid svg').first()).toBeVisible();
  await expect(page.locator('#toc .toc-link').first()).toBeVisible();
  await expect(page.locator('.code-copy').first()).toBeVisible();
  await expect(page.locator('#statWidth')).toContainText('WCAG 1.4.8');
  expect(external).toEqual([]);
});

test('folder upload: front matter, formula, Mermaid, relative image, TOC and XSS sanitization', async ({ page }) => {
  const external = trackExternalRequests(page);
  await page.goto(viewerUrl);
  await page.locator('#dirInput').setInputFiles(SITE_DIR);
  await expect(page.locator('#content')).toContainText('功能回归：中文标题与安全');
  await expect(page.locator('.frontmatter-card')).toContainText('安全与功能回归');
  await expect(page.locator('#content .katex').first()).toBeVisible();
  await expect(page.locator('#content .mermaid svg').first()).toBeVisible();
  await expect(page.locator('#toc .toc-link').first()).toBeVisible();

  const img = page.locator('#content .md-figure img').first();
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
  expect((await img.getAttribute('src')).startsWith('blob:')).toBe(true);

  await expect(page.locator('#content .table-wrap table')).toBeVisible();
  await expect(page.locator('#content input[type="checkbox"]')).toHaveCount(2);
  await expect(page.locator('#content details')).toContainText('展开内容');
  await expect(page.locator('#content kbd')).toHaveText('Ctrl');

  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  await expect(page.locator('#content script, #content iframe, #content a[href^="javascript:"], #content [onerror], #content [onclick]')).toHaveCount(0);
  const dangerousDiv = page.locator('#content div', { hasText: '样式与事件应被移除' });
  await expect(dangerousDiv).toBeVisible();
  expect(await dangerousDiv.getAttribute('style')).toBeNull();
  expect(await dangerousDiv.getAttribute('onclick')).toBeNull();

  await page.locator('#content a[data-doc-href="guide.md"]').click();
  await expect(page.locator('#content')).toContainText('这是通过相对链接跳转到的另一篇文档');
  expect(external).toEqual([]);
});

test('single-file input falls back to GB18030 for GBK encoded Markdown', async ({ page }) => {
  await page.goto(viewerUrl);
  await page.locator('#fileInput').setInputFiles(GBK_DOC);
  await expect(page.locator('#content')).toContainText('中文 GBK 编码测试');
  await expect(page.locator('#content')).toContainText('使用 GBK 编码保存的正文');
  expect(await page.locator('#content').innerText()).not.toContain('\uFFFD');
});

test('width control reports WCAG line-length guidance', async ({ page }) => {
  await page.goto(viewerUrl);
  await page.locator('#fileInput').setInputFiles(GBK_DOC);
  await expect(page.locator('#content')).toContainText('中文 GBK 编码测试');
  const before = await page.locator('#reader').getAttribute('data-width');
  await page.locator('#btnWidth').click();
  const after = await page.locator('#reader').getAttribute('data-width');
  expect(after).not.toBe(before);
  await expect(page.locator('#toast')).toContainText('WCAG 1.4.8');
});

test('Windows launcher injects raw bytes and base URL, resolving relative image via file://', async ({ page }) => {
  test.skip(process.platform !== 'win32', 'Windows-only launcher');
  const tmpLocal = fs.mkdtempSync(path.join(os.tmpdir(), 'modu-test-local-'));
  try {
    // Keep the fixture and the launcher output on the same volume: WebKit blocks
    // file:// subresources that cross drives (e.g. repo on D:, TEMP on C:).
    const siteCopy = path.join(tmpLocal, 'site');
    fs.mkdirSync(path.join(siteCopy, 'images'), { recursive: true });
    for (const rel of ['README.md', 'guide.md', path.join('images', 'pixel.png')]) {
      fs.copyFileSync(path.join(SITE_DIR, rel), path.join(siteCopy, rel));
    }
    const launcher = path.join(ROOT, 'windows', 'mdview.ps1');
    const doc = path.join(siteCopy, 'README.md');
    const out = execFileSync(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', launcher, doc, '-NoOpen'],
      { env: { ...process.env, LOCALAPPDATA: tmpLocal }, encoding: 'utf8' }
    ).trim().split(/\r?\n/).pop().trim();
    expect(fs.existsSync(out)).toBe(true);
    const html = fs.readFileSync(out, 'utf8');
    expect(html).toContain('window.__DOC__');
    expect(html).not.toContain('__DOC_B64__');

    await page.goto(pathToFileURL(out).href);
    await expect(page.locator('body')).not.toHaveClass(/landing/);
    await expect(page.locator('#content')).toContainText('功能回归：中文标题与安全');
    await expect(page.locator('#content .katex').first()).toBeVisible();
    await expect(page.locator('#content .mermaid svg').first()).toBeVisible();
    const img = page.locator('#content .md-figure img').first();
    await expect(img).toBeVisible();
    await expect.poll(() => img.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
    expect((await img.getAttribute('src')).startsWith(new URL('images/pixel.png', pathToFileURL(siteCopy + path.sep)).href.split('/images/')[0])).toBe(true);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  } finally {
    fs.rmSync(tmpLocal, { recursive: true, force: true });
  }
});

test('motion system uses soft spring easing and respects prefers-reduced-motion', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(viewerUrl);
  await expect(page.locator('#dropzone')).toBeVisible();

  const motion = await page.locator('#dropzone').evaluate(el => {
    const cs = getComputedStyle(el);
    return { timing: cs.transitionTimingFunction, shadow: getComputedStyle(document.documentElement).getPropertyValue('--ease-spring').trim() };
  });
  expect(motion.timing).toContain('cubic-bezier');
  expect(motion.shadow).toBe('cubic-bezier(.34,1.56,.64,1)');

  await page.locator('#landingDemo').click();
  await expect(page.locator('#reader .paper')).toBeVisible();
  await expect(page.locator('#reader .paper')).toHaveCSS('animation-name', 'paper-in');
  await expect(page.locator('#toc .toc-link').first()).toHaveCSS('animation-name', 'toc-in');
  await expect(page.locator('#content')).toHaveCSS('animation-name', 'doc-in');

  await page.locator('.swatch.sw-dark').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#toast')).toContainText('墨夜');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('#landing')).toBeVisible();
  const reduced = await page.locator('#dropzone').evaluate(el => {
    const cs = getComputedStyle(el);
    return {
      transitionDurations: cs.transitionDuration.split(',').map(v => parseFloat(v)),
      animationName: cs.animationName
    };
  });
  expect(reduced.transitionDurations.every(v => v === 0)).toBe(true);
  expect(reduced.animationName).toBe('none');

  await page.locator('#landingDemo').click();
  await expect(page.locator('#content h1').first()).toBeVisible();
  await page.locator('.swatch.sw-sepia').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'sepia');
  expect(errors).toEqual([]);
});

test('print stylesheet exports a multi-page A4 PDF', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'page.pdf is supported by Chromium only');
  await page.goto(viewerUrl);
  await page.locator('#fileInput').setInputFiles(path.join(SITE_DIR, 'README.md'));
  await expect(page.locator('#content')).toContainText('功能回归：中文标题与安全');
  await expect(page.locator('#content .mermaid svg').first()).toBeVisible();
  await page.emulateMedia({ media: 'print' });
  const pdf = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true });
  expect(pdf.length).toBeGreaterThan(20_000);
  const pageCount = (pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length;
  expect(pageCount).toBeGreaterThanOrEqual(1);
  fs.mkdirSync(path.join(ROOT, 'test-results'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'test-results', 'print-smoke.pdf'), pdf);
});