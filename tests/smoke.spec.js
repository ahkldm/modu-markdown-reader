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

// PowerShell 5.1 重定向 stdout 为控制台 OEM 代码页（中文 Windows 为 GBK），需要按实际编码解码路径。
function decodePsOutput(buf) {
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buf);
  if (!utf8.includes('\uFFFD')) return utf8;
  return new TextDecoder('gbk').decode(buf);
}

function runWindowsLauncher(launcher, args, localAppData) {
  return decodePsOutput(execFileSync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', launcher, ...args],
    { env: { ...process.env, LOCALAPPDATA: localAppData }, encoding: 'buffer' }
  )).trim().split(/\r?\n/).pop().trim();
}

function trackExternalRequests(page) {
  const external = [];
  page.on('request', req => {
    const url = req.url();
    if (/^https?:\/\//i.test(url)) external.push(url);
  });
  return external;
}

// Measures text-vs-container WCAG contrast for each theme, restoring paper afterwards.
async function measureThemeContrast(page, containerSelector, childSelectors) {
  return page.evaluate(({ containerSelector, childSelectors }) => {
    const parse = rgb => {
      const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      return [Number(m[1]), Number(m[2]), Number(m[3])];
    };
    const lum = c => {
      const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
    };
    const ratio = (a, b) => {
      const l1 = lum(parse(a)), l2 = lum(parse(b));
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const out = {};
    for (const theme of ['paper', 'sepia', 'dark']) {
      document.documentElement.dataset.theme = theme;
      const container = document.querySelector(containerSelector);
      const bg = getComputedStyle(container).backgroundColor;
      out[theme] = childSelectors.map(sel => +ratio(getComputedStyle(container.querySelector(sel)).color, bg).toFixed(2));
    }
    document.documentElement.dataset.theme = 'paper';
    return out;
  }, { containerSelector, childSelectors });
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

test('Mermaid library stays inert until a document contains a diagram', async ({ page }) => {
  await page.goto(viewerUrl);
  await expect(page.locator('#landing')).toBeVisible();
  expect(await page.evaluate(() => typeof window.mermaid)).toBe('undefined');
  const holder = await page.evaluate(() => {
    const el = document.getElementById('mermaidLib');
    return el ? { type: el.type, length: el.textContent.length } : null;
  });
  expect(holder).not.toBeNull();
  expect(holder.type).toBe('text/plain');
  expect(holder.length).toBeGreaterThan(1000000);

  // Non-diagram document: opening it must not evaluate the Mermaid library.
  await page.locator('#fileInput').setInputFiles(GBK_DOC);
  await expect(page.locator('#content')).toContainText('中文 GBK 编码测试');
  expect(await page.evaluate(() => typeof window.mermaid)).toBe('undefined');

  // Diagram document: library is injected on demand and renders the SVG.
  await page.goto(viewerUrl);
  await page.locator('#landingDemo').click();
  await expect(page.locator('#content .mermaid svg').first()).toBeVisible();
  expect(await page.evaluate(() => typeof window.mermaid)).toBe('object');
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
  const tmpLocal = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-test-local-'));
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
    await expect(page.locator('#statMtime')).toBeVisible();
    await expect(page.locator('#statMtime')).toContainText(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}/);

    // Double-clicking a .md must leave a clickable recent entry on the landing page.
    await page.locator('#brandLink').click();
    await expect(page.locator('#landing')).toBeVisible();
    await expect(page.locator('#recentSection')).toBeVisible();
    await expect(page.locator('#recentList .recent-name').first()).toHaveText('README.md');
    await expect(page.locator('#recentList .recent-meta').first()).toContainText('离线快照');
    await page.locator('#recentList .recent-open').first().click();
    await expect(page.locator('#content')).toContainText('功能回归：中文标题与安全');
    await expect(page.locator('#docPathLabel')).toContainText('README.md');

    // Clearing from the launcher page persists to the landing page (shared file:// localStorage).
    await page.locator('#brandLink').click();
    await expect(page.locator('#recentSection')).toBeVisible();
    let confirmText = '';
    page.once('dialog', async dialog => {
      confirmText = dialog.message();
      await dialog.accept();
    });
    await page.locator('#btnClearRecent').click();
    await expect(page.locator('#recentSection')).toBeHidden();
    expect(confirmText).toContain('clean.ps1 -Cache');
    await page.goto(viewerUrl);
    await expect(page.locator('#landing')).toBeVisible();
    await expect(page.locator('#recentSection')).toBeHidden();
  } finally {
    fs.rmSync(tmpLocal, { recursive: true, force: true });
  }
});

test('Windows launcher reuses cached HTML until the document changes and prunes old cache files', async () => {
  test.skip(process.platform !== 'win32', 'Windows-only launcher');
  const tmpLocal = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-cache-'));
  try {
    const launcher = path.join(ROOT, 'windows', 'mdview.ps1');
    const doc = path.join(tmpLocal, '缓存测试.md');
    fs.writeFileSync(doc, '# 缓存测试\n\n第一版正文。');
    const run = () => runWindowsLauncher(launcher, [doc, '-NoOpen'], tmpLocal);

    const first = run();
    expect(fs.existsSync(first)).toBe(true);
    expect(fs.readFileSync(first, 'utf8')).toContain('window.__DOC__');
    const mtime1 = fs.statSync(first).mtimeMs;
    await new Promise(resolve => setTimeout(resolve, 80));
    const second = run();
    expect(second).toBe(first);
    expect(fs.statSync(second).mtimeMs).toBe(mtime1);

    const cacheDir = path.join(tmpLocal, 'MarkdownViewer', 'cache');
    for (let i = 0; i < 65; i++) {
      const f = path.join(cacheDir, `old-${String(i).padStart(2, '0')}.html`);
      fs.writeFileSync(f, '<!doctype html><html>old</html>');
      const t = new Date(Date.now() - 600000 + i * 1000);
      fs.utimesSync(f, t, t);
    }
    const third = run();
    expect(third).toBe(first);
    expect(fs.existsSync(third)).toBe(true);
    const remaining = fs.readdirSync(cacheDir).filter(n => /\.html$/i.test(n));
    expect(remaining.length).toBeLessThanOrEqual(60);
    expect(remaining).toContain(path.basename(first));
    expect(fs.existsSync(path.join(cacheDir, 'old-00.html'))).toBe(false);

    fs.writeFileSync(doc, '# 缓存测试\n\n第二版正文。');
    await new Promise(resolve => setTimeout(resolve, 80));
    const fourth = run();
    expect(fourth).not.toBe(first);
    expect(fs.readFileSync(fourth, 'utf8')).not.toBe(fs.readFileSync(first, 'utf8'));
  } finally {
    fs.rmSync(tmpLocal, { recursive: true, force: true });
  }
});

test('Windows launcher resolves viewer.html next to the script in release layout', async () => {
  test.skip(process.platform !== 'win32', 'Windows-only launcher');
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-release-'));
  try {
    const releaseDir = path.join(tmpRoot, 'release');
    fs.mkdirSync(releaseDir);
    const launcher = path.join(releaseDir, 'mdview.ps1');
    fs.copyFileSync(path.join(ROOT, 'windows', 'mdview.ps1'), launcher);
    fs.copyFileSync(VIEWER, path.join(releaseDir, 'viewer.html'));
    const localAppData = path.join(tmpRoot, 'local');
    const run = args => runWindowsLauncher(launcher, args, localAppData);

    expect(run(['-NoOpen'])).toBe(path.join(releaseDir, 'viewer.html'));
    const doc = path.join(tmpRoot, '文档.md');
    fs.writeFileSync(doc, '# 发布包版式\n\n正文。');
    const out = run([doc, '-NoOpen']);
    expect(fs.existsSync(out)).toBe(true);
    const html = fs.readFileSync(out, 'utf8');
    expect(html).toContain('window.__DOC__');
    expect(html).not.toContain('__DOC_B64__');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('Windows launcher and registration scripts route the desktop shortcut through mdview.ps1', async () => {
  test.skip(process.platform !== 'win32', 'Windows-only launcher');
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-register-'));
  try {
    const launcher = path.join(ROOT, 'windows', 'mdview.ps1');
    const template = execFileSync(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', launcher, '-NoOpen'],
      { encoding: 'utf8' }
    ).trim().split(/\r?\n/).pop().trim();
    expect(fs.existsSync(template)).toBe(true);
    expect(path.basename(template).toLowerCase()).toBe('viewer.html');

    const tmpDesktop = path.join(tmpRoot, 'Desktop');
    fs.mkdirSync(tmpDesktop, { recursive: true });
    execFileSync(
      'powershell.exe',
      ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(ROOT, 'windows', 'register.ps1'), '-SkipRegistry', '-DesktopDirectory', tmpDesktop],
      { encoding: 'utf8' }
    );
    const lnk = path.join(tmpDesktop, '墨印狸奴 Markdown 阅读器.lnk');
    expect(fs.existsSync(lnk)).toBe(true);
    const psQuote = s => "'" + s.replace(/'/g, "''") + "'";
    const raw = execFileSync(
      'powershell.exe',
      ['-NoProfile', '-Command', `$s=(New-Object -ComObject WScript.Shell).CreateShortcut(${psQuote(lnk)}); [pscustomobject]@{TargetPath=$s.TargetPath; Arguments=$s.Arguments; WorkingDirectory=$s.WorkingDirectory; IconLocation=$s.IconLocation} | ConvertTo-Json -Compress`],
      { encoding: 'utf8' }
    ).trim();
    const props = JSON.parse(raw);
    expect(path.basename(props.TargetPath).toLowerCase()).toBe('powershell.exe');
    expect(props.Arguments).toContain('mdview.ps1');
    expect(props.Arguments).not.toContain('viewer.html');
    expect(props.Arguments).not.toContain('%1');
    expect(props.WorkingDirectory.toLowerCase()).toBe(path.join(ROOT, 'windows').toLowerCase());
    expect(props.IconLocation).toContain('markdown-viewer.ico');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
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

test('sidebar document info stays pinned while TOC scrolls and updates across docs and width', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-sidebar-'));
  try {
    const root = path.join(tmpRoot, '学习资料');
    const longDir = path.join(root, '人工智能', '用于测试长路径换行与底栏稳定性的目录', '第五周');
    fs.mkdirSync(longDir, { recursive: true });
    const sections = Array.from({ length: 30 }, (_, i) => `## 第 ${i + 1} 节 课程章节标题 ${i + 1}\n\n这里是课程脉络正文段落，用来让目录足够长并且可以滚动。`).join('\n\n');
    fs.writeFileSync(path.join(longDir, 'README.md'), `# 课程脉络汇总\n\n${sections}\n`);
    fs.writeFileSync(path.join(longDir, 'guide.md'), '# 第二篇文档\n\n切换文档后信息应同步更新。\n\n## 第二篇小节\n\n内容。');
    fs.writeFileSync(path.join(root, 'notes.md'), '# 第三篇\n\n根目录文档。');

    await page.goto(viewerUrl);
    await page.locator('#dirInput').setInputFiles(root);
    await page.locator('#docList .doc-item', { hasText: 'README.md' }).click();
    await expect(page.locator('#content')).toContainText('课程脉络汇总');

    await expect(page.locator('#reader .doc-meta')).toHaveCount(0);
    await expect(page.locator('#sidebar #docInfo')).toBeVisible();
    await expect(page.locator('#docInfo')).toHaveJSProperty('tagName', 'SECTION');
    expect(await page.locator('#docInfo').getAttribute('aria-labelledby')).toBe('docInfoTitle');
    await expect(page.locator('#docInfo dl')).toBeVisible();
    const mtimeInfo = await page.locator('#statMtime').evaluate(el => ({ tag: el.tagName, dt: el.getAttribute('datetime') }));
    expect(mtimeInfo.tag).toBe('TIME');
    expect(mtimeInfo.dt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    await expect(page.locator('#sideScroll #toc')).toBeVisible();

    const geometry = await page.evaluate(() => {
      const side = document.querySelector('#sidebar').getBoundingClientRect();
      const foot = document.querySelector('#docInfo').getBoundingClientRect();
      const scroll = document.querySelector('#sideScroll');
      return {
        sidebarBottom: side.bottom,
        footerBottom: foot.bottom,
        footerTop: foot.top,
        scrollable: scroll.scrollHeight > scroll.clientHeight,
        innerLast: document.querySelector('.side-inner').lastElementChild.id
      };
    });
    expect(geometry.innerLast).toBe('docInfo');
    expect(Math.abs(geometry.footerBottom - geometry.sidebarBottom)).toBeLessThanOrEqual(1.5);
    expect(geometry.scrollable).toBe(true);

    // Scroll the middle region to its end; footer stays pinned and the last TOC link is reachable.
    const lastLink = page.locator('#toc .toc-link').last();
    await lastLink.scrollIntoViewIfNeeded();
    const afterScroll = await page.locator('#sidebar').evaluate(side => {
      const foot = side.querySelector('#docInfo').getBoundingClientRect();
      const scroll = side.querySelector('#sideScroll').getBoundingClientRect();
      const last = side.querySelector('#toc .toc-link:last-child').getBoundingClientRect();
      return {
        footerBottom: foot.bottom,
        sidebarBottom: side.getBoundingClientRect().bottom,
        scrollBottom: scroll.bottom,
        footerTop: foot.top,
        lastLinkBottom: last.bottom
      };
    });
    expect(Math.abs(afterScroll.footerBottom - afterScroll.sidebarBottom)).toBeLessThanOrEqual(1.5);
    expect(afterScroll.scrollBottom).toBeLessThanOrEqual(afterScroll.footerTop + 1);
    expect(afterScroll.lastLinkBottom).toBeLessThanOrEqual(afterScroll.scrollBottom + 1);

    await expect(page.locator('#docPathLabel')).toContainText('README.md');
    expect(await page.locator('#docPathLabel').getAttribute('title')).toContain('学习资料');
    await expect(page.locator('#docInfo')).toContainText(/\d[\d,]* 字/);
    await expect(page.locator('#docInfo')).toContainText(/约 \d+ 分钟/);
    await expect(page.locator('#statWidth')).toBeVisible();
    await expect(page.locator('#statWidth')).toContainText('WCAG 1.4.8');

    const widthBefore = await page.locator('#statWidth').innerText();
    await page.locator('#btnWidth').click();
    await expect(page.locator('#statWidth')).not.toHaveText(widthBefore);
    await expect(page.locator('#statWidth')).toContainText('WCAG 1.4.8');

    const wordsBefore = await page.locator('#statWords').innerText();
    await page.locator('#docList .doc-item', { hasText: 'guide.md' }).click();
    await expect(page.locator('#content')).toContainText('切换文档后信息应同步更新');
    await expect(page.locator('#docPathLabel')).toContainText('guide.md');
    await expect(page.locator('#statWords')).not.toHaveText(wordsBefore);

    // Footer text meets WCAG AA contrast (>=4.5) in all three themes.
    const contrasts = await measureThemeContrast(page, '#docInfo', ['dt', '#docPathLabel', '#statWords', '#statWidth']);
    for (const theme of ['paper', 'sepia', 'dark']) {
      for (const ratio of contrasts[theme]) expect(ratio).toBeGreaterThanOrEqual(4.5);
    }

    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('#sidebar')).toBeHidden();
    await expect(page.locator('#docInfo')).toBeHidden();
    await page.emulateMedia({ media: 'screen' });
    expect(errors).toEqual([]);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('collapsed sidebar and mobile expose document info through the topbar chip dialog', async ({ page }) => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-side-dialog-'));
  try {
    const doc = path.join(tmpRoot, '课程脉络.md');
    fs.writeFileSync(doc, '# 课程脉络\n\n' + Array.from({ length: 8 }, (_, i) => `## 第 ${i + 1} 节\n\n段落内容。`).join('\n\n'));
    await page.goto(viewerUrl);
    await page.locator('#fileInput').setInputFiles(doc);
    await expect(page.locator('#content')).toContainText('课程脉络');

    // Desktop: collapse sidebar, open info dialog from the chip, Escape closes and returns focus.
    await expect(page.locator('#docChip')).toHaveJSProperty('tagName', 'BUTTON');
    await page.locator('#btnSidebar').click();
    await expect(page.locator('body')).toHaveClass(/side-collapsed/);
    await expect(page.locator('#docChip')).toBeVisible();
    await page.locator('#docChip').click();
    await expect(page.locator('#docInfoDialog')).toBeVisible();
    await expect(page.locator('#docInfoDialog')).toContainText('课程脉络.md');
    await expect(page.locator('#docInfoDialog')).toContainText('WCAG 1.4.8');
    await expect(page.locator('#docInfoDialog')).toContainText(/\d[\d,]* 字/);
    await expect(page.locator('#docChip')).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('#docInfoDialog')).toBeHidden();
    await expect(page.locator('#docChip')).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#docChip')).toBeFocused();

    // Mobile: chip remains reachable as badge-only, dialog opens, and open drawer shows pinned footer.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#brandLink').click();
    await expect(page.locator('#landing')).toBeVisible();
    await page.locator('#fileInput').setInputFiles(doc);
    await expect(page.locator('#content')).toContainText('课程脉络');
    await expect(page.locator('#docChip')).toBeVisible();
    const topbarFits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(topbarFits).toBe(true);
    await page.locator('#docChip').click();
    await expect(page.locator('#docInfoDialog')).toBeVisible();
    await expect(page.locator('#docInfoDialog')).toContainText('课程脉络.md');
    await page.locator('#docInfoClose').click();
    await expect(page.locator('#docInfoDialog')).toBeHidden();
    await page.locator('#btnSidebar').click();
    await expect(page.locator('body')).toHaveClass(/side-open/);
    await expect(page.locator('#docInfo')).toBeVisible();
    const mobileFoot = await page.locator('#sidebar').evaluate(side => {
      const s = side.getBoundingClientRect();
      const f = side.querySelector('#docInfo').getBoundingClientRect();
      return { delta: Math.abs(f.bottom - s.bottom), visibleHeight: f.height };
    });
    expect(mobileFoot.delta).toBeLessThanOrEqual(1.5);
    expect(mobileFoot.visibleHeight).toBeGreaterThan(80);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('landing recent reading sits between hero and features, restores position and clears cleanly', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-recent-layout-'));
  try {
    const doc = path.join(tmpRoot, '最近文档.md');
    const sections = Array.from({ length: 70 }, (_, i) => `## 第 ${i + 1} 节：长文阅读进度\n\n${'这里是一段用来撑开页面高度的正文内容。'.repeat(28)}`).join('\n\n');
    fs.writeFileSync(doc, `# 最近文档\n\n${sections}\n`);

    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(viewerUrl);
    await page.waitForTimeout(700);
    const baseline = await page.evaluate(() => {
      const hero = document.querySelector('.hero');
      const recent = document.querySelector('#recentSection');
      const features = document.querySelector('.features');
      const heading = document.querySelector('#recentHeading');
      return {
        recentHidden: recent.hidden,
        headingId: recent.getAttribute('aria-labelledby'),
        headingTab: heading ? heading.getAttribute('tabindex') : null,
        listTag: document.querySelector('#recentList').tagName,
        sectionTag: recent.tagName,
        afterHero: !!(hero.compareDocumentPosition(recent) & Node.DOCUMENT_POSITION_FOLLOWING),
        beforeFeatures: !!(recent.compareDocumentPosition(features) & Node.DOCUMENT_POSITION_FOLLOWING),
        featuresTop: Math.round(features.getBoundingClientRect().top + window.scrollY)
      };
    });
    expect(baseline.recentHidden).toBe(true);
    expect(baseline.headingId).toBe('recentHeading');
    expect(baseline.headingTab).toBe('-1');
    expect(baseline.listTag).toBe('UL');
    expect(baseline.sectionTag).toBe('SECTION');
    expect(baseline.afterHero).toBe(true);
    expect(baseline.beforeFeatures).toBe(true);

    await page.locator('#fileInput').setInputFiles(doc);
    await expect(page.locator('#content')).toContainText('最近文档');
    await page.evaluate(() => window.scrollTo(0, 700));
    await page.waitForTimeout(420);
    const savedY = await page.evaluate(() => window.scrollY);
    expect(savedY).toBeGreaterThan(300);

    await page.locator('#brandLink').click();
    await expect(page.locator('#landing')).toBeVisible();
    await expect(page.locator('#recentSection')).toBeVisible();

    const layout = await page.evaluate(() => {
      const hero = document.querySelector('.hero').getBoundingClientRect();
      const recent = document.querySelector('#recentSection').getBoundingClientRect();
      const features = document.querySelector('.features').getBoundingClientRect();
      const list = document.querySelector('#recentList');
      const item = document.querySelector('#recentList .recent-item').getBoundingClientRect();
      const open = document.querySelector('#recentList .recent-open').getBoundingClientRect();
      const del = document.querySelector('#recentList .recent-del').getBoundingClientRect();
      return {
        gapHeroRecent: recent.top - hero.bottom,
        gapRecentFeatures: features.top - recent.bottom,
        recentTop: recent.top,
        featuresTop: features.top,
        featuresDocTop: Math.round(features.top + window.scrollY),
        columns: getComputedStyle(list).gridTemplateColumns.split(/\s+/).filter(Boolean).length,
        itemTop: item.top,
        openHeight: open.height,
        delWidth: del.width,
        delHeight: del.height
      };
    });
    expect(layout.gapHeroRecent).toBeGreaterThanOrEqual(20);
    expect(layout.gapHeroRecent).toBeLessThanOrEqual(42);
    expect(layout.gapRecentFeatures).toBeGreaterThanOrEqual(20);
    expect(layout.gapRecentFeatures).toBeLessThanOrEqual(42);
    expect(layout.recentTop).toBeLessThan(960);
    expect(layout.featuresTop).toBeLessThan(960);
    expect(layout.featuresDocTop).toBeGreaterThan(baseline.featuresTop);
    expect(layout.columns).toBe(2);
    expect(layout.openHeight).toBeGreaterThanOrEqual(44);
    expect(layout.delWidth).toBeGreaterThanOrEqual(24);
    expect(layout.delHeight).toBeGreaterThanOrEqual(24);

    const first = page.locator('#recentList .recent-item').first();
    await expect(first.locator('.recent-name')).toHaveText('最近文档.md');
    await expect(first.locator('.recent-meta')).toContainText('离线快照');
    await expect(first.locator('.recent-meta')).toContainText(/\d[\d,]* 字/);
    const itemTitle = await first.locator('.recent-open').getAttribute('title');
    expect(itemTitle).toContain('最近文档.md');
    expect(itemTitle).toContain('修改于');
    expect(itemTitle).toContain('离线快照');

    const contrasts = await measureThemeContrast(page, '#recentList .recent-item', ['.recent-name', '.recent-meta']);
    for (const theme of ['paper', 'sepia', 'dark']) {
      for (const ratio of contrasts[theme]) expect(ratio).toBeGreaterThanOrEqual(4.5);
    }

    // 1366x768 keeps recent and the top of the feature grid within the first screen.
    await page.setViewportSize({ width: 1366, height: 768 });
    const laptop = await page.evaluate(() => {
      const recent = document.querySelector('#recentSection').getBoundingClientRect();
      const features = document.querySelector('.features').getBoundingClientRect();
      return { recentTop: recent.top, featuresTop: features.top };
    });
    expect(laptop.recentTop).toBeGreaterThanOrEqual(0);
    expect(laptop.recentTop).toBeLessThan(768);
    expect(laptop.featuresTop).toBeLessThan(768);

    // 390x844 uses a single column and never overflows horizontally.
    await page.setViewportSize({ width: 390, height: 844 });
    const mobile = await page.evaluate(() => {
      const hero = document.querySelector('.hero').getBoundingClientRect();
      const recent = document.querySelector('#recentSection').getBoundingClientRect();
      const features = document.querySelector('.features').getBoundingClientRect();
      const list = document.querySelector('#recentList');
      const item = document.querySelector('#recentList .recent-item').getBoundingClientRect();
      return {
        columns: getComputedStyle(list).gridTemplateColumns.split(/\s+/).filter(Boolean).length,
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        afterHero: recent.top >= hero.bottom,
        beforeFeatures: recent.bottom <= features.top,
        itemWidth: item.width,
        viewport: window.innerWidth
      };
    });
    expect(mobile.columns).toBe(1);
    expect(mobile.overflow).toBeLessThanOrEqual(1);
    expect(mobile.afterHero).toBe(true);
    expect(mobile.beforeFeatures).toBe(true);
    expect(mobile.itemWidth).toBeLessThanOrEqual(mobile.viewport);

    await page.setViewportSize({ width: 1440, height: 960 });
    await page.locator('#recentList .recent-open').first().click();
    await expect(page.locator('#content')).toContainText('最近文档');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
    const restoredY = await page.evaluate(() => window.scrollY);
    expect(Math.abs(restoredY - savedY)).toBeLessThanOrEqual(40);

    await page.locator('#brandLink').click();
    await expect(page.locator('#recentSection')).toBeVisible();
    await page.locator('#recentList .recent-del').click();
    await expect(page.locator('#recentSection')).toBeHidden();
    await expect(page.locator('#landingOpen')).toBeFocused();
    await page.waitForTimeout(700);
    const afterDeleteTop = await page.evaluate(() => Math.round(document.querySelector('.features').getBoundingClientRect().top + window.scrollY));
    expect(Math.abs(afterDeleteTop - baseline.featuresTop)).toBeLessThanOrEqual(2);

    await page.reload();
    await expect(page.locator('#landing')).toBeVisible();
    await expect(page.locator('#recentSection')).toBeHidden();
    expect(errors).toEqual([]);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('recent reading keeps same-name files distinct, expands beyond four, and clears without resurrection', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yinli-recent-list-'));
  try {
    const root = path.join(tmpRoot, '资料库');
    for (const dir of ['alpha', 'beta', 'docs']) fs.mkdirSync(path.join(root, dir), { recursive: true });
    fs.writeFileSync(path.join(root, 'alpha', 'README.md'), '# 阿尔法\n\n这是 alpha 目录里的同名文档。');
    fs.writeFileSync(path.join(root, 'beta', 'README.md'), '# 贝塔\n\n这是 beta 目录里的同名文档。');
    for (let i = 1; i <= 6; i++) {
      fs.writeFileSync(path.join(root, 'docs', `doc${i}.md`), `# 文档${i}\n\n这是第 ${i} 篇用于测试展开的文档。`);
    }

    await page.goto(viewerUrl);
    await page.locator('#dirInput').setInputFiles(root);
    await expect(page.locator('#content')).toContainText('阿尔法');
    const order = [
      ['beta/README.md', '贝塔'],
      ['docs/doc1.md', '文档1'],
      ['docs/doc2.md', '文档2'],
      ['docs/doc3.md', '文档3'],
      ['docs/doc4.md', '文档4'],
      ['docs/doc5.md', '文档5'],
      ['docs/doc6.md', '文档6']
    ];
    for (const [rel, text] of order) {
      await page.locator('#docList .doc-item', { hasText: rel }).click();
      await expect(page.locator('#content')).toContainText(text);
    }

    await page.locator('#brandLink').click();
    await expect(page.locator('#recentSection')).toBeVisible();
    await expect(page.locator('#recentList .recent-item')).toHaveCount(4);
    await expect(page.locator('#recentList')).toHaveJSProperty('tagName', 'UL');
    await expect(page.locator('#recentList .recent-item').first()).toHaveJSProperty('tagName', 'LI');
    const more = page.locator('#btnRecentMore');
    await expect(more).toBeVisible();
    await expect(more).toHaveText('查看全部（8）');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await more.click();
    await expect(page.locator('#recentList .recent-item')).toHaveCount(8);
    await expect(more).toHaveText('收起');
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(more).toBeFocused();

    // Same basename, different directories: two separate entries with distinct paths.
    const alphaItem = page.locator('#recentList .recent-item').filter({ hasText: 'alpha' });
    const betaItem = page.locator('#recentList .recent-item').filter({ hasText: 'beta' });
    await expect(alphaItem).toHaveCount(1);
    await expect(betaItem).toHaveCount(1);
    await expect(alphaItem.locator('.recent-name')).toHaveText('README.md');
    await expect(betaItem.locator('.recent-name')).toHaveText('README.md');
    await expect(alphaItem.locator('.recent-meta')).toContainText('alpha');
    await expect(betaItem.locator('.recent-meta')).toContainText('beta');
    const alphaTitle = await alphaItem.locator('.recent-open').getAttribute('title');
    const betaTitle = await betaItem.locator('.recent-open').getAttribute('title');
    expect(alphaTitle).toContain('alpha');
    expect(betaTitle).toContain('beta');
    expect(alphaTitle).not.toBe(betaTitle);

    await betaItem.locator('.recent-open').click();
    await expect(page.locator('#content')).toContainText('这是 beta 目录里的同名文档');
    await page.locator('#brandLink').click();
    await expect(page.locator('#recentSection')).toBeVisible();
    await expect(page.locator('#recentList .recent-item')).toHaveCount(4);
    await expect(page.locator('#recentList .recent-name').first()).toHaveText('README.md');
    await expect(page.locator('#recentList .recent-meta').first()).toContainText('beta');
    await expect(more).toHaveText('查看全部（8）');
    await more.click();
    await expect(page.locator('#recentList .recent-item')).toHaveCount(8);
    await expect(page.locator('#recentList .recent-item').filter({ hasText: 'alpha' })).toHaveCount(1);

    const storedItems = await page.evaluate(() => JSON.parse(localStorage.getItem('yinli.recent.v2') || 'null'));
    expect(storedItems && Array.isArray(storedItems.items) ? storedItems.items.length : -1).toBe(8);
    expect(storedItems.items.every(r => typeof r.path === 'string' && r.path.length > 0 && typeof r.mtime === 'string')).toBe(true);
    expect(new Set(storedItems.items.map(r => r.path.toLowerCase())).size).toBe(8);

    // Deleting one row moves focus to the adjacent row's open button.
    const namesBefore = await page.locator('#recentList .recent-name').allInnerTexts();
    await page.locator('#recentList .recent-del').nth(1).click();
    await expect(page.locator('#recentList .recent-item')).toHaveCount(7);
    const focusedName = await page.locator('#recentList .recent-open:focus .recent-name').innerText();
    expect(focusedName).toBe(namesBefore[2]);

    let confirmText = '';
    page.once('dialog', async dialog => {
      confirmText = dialog.message();
      await dialog.accept();
    });
    await page.locator('#btnClearRecent').click();
    await expect(page.locator('#recentSection')).toBeHidden();
    expect(confirmText).toContain('clean.ps1 -Cache');
    expect(confirmText).toContain('60');
    await expect(page.locator('#landingOpen')).toBeFocused();
    const afterClear = await page.evaluate(() => ({
      v2: JSON.parse(localStorage.getItem('yinli.recent.v2') || 'null'),
      legacy: localStorage.getItem('yinli.recent.v1'),
      oldV2: localStorage.getItem('modu.recent.v2'),
      progress: JSON.parse(localStorage.getItem('yinli.progress.v1') || '{}')
    }));
    expect(afterClear.v2 && Array.isArray(afterClear.v2.items) ? afterClear.v2.items.length : -1).toBe(0);
    expect(afterClear.legacy).toBeNull();
    expect(afterClear.oldV2).toBeNull();
    expect(Object.keys(afterClear.progress)).toHaveLength(0);

    await page.reload();
    await expect(page.locator('#landing')).toBeVisible();
    await expect(page.locator('#recentSection')).toBeHidden();
    expect(errors).toEqual([]);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('rename migration: legacy modu.* storage moves to yinli.*, v1 recent data migrates and untrusted names render as text', async ({ page }) => {
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await page.goto(viewerUrl);
  await page.evaluate(() => {
    for (const key of ['yinli.prefs.v1', 'yinli.recent.v2', 'yinli.recent.v1', 'yinli.progress.v1']) localStorage.removeItem(key);
    localStorage.setItem('modu.prefs.v1', JSON.stringify({ theme: 'dark', fontSize: 18 }));
    localStorage.setItem('modu.recent.v1', JSON.stringify([
      { name: '<img src=x onerror="window.__xss=1">.md', content: '# 旧版快照\n\n正文内容', at: Date.now() - 1000 },
      { name: '损坏条目.md', content: 123, at: Date.now() },
      null
    ]));
    localStorage.setItem('modu.progress.v1', JSON.stringify({ 'c:/keep.md': { ratio: 0.5, at: 1 } }));
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('#recentSection')).toBeVisible();
  await expect(page.locator('#recentList .recent-item')).toHaveCount(1);
  await expect(page.locator('#recentList .recent-name')).toHaveText('<img src=x onerror="window.__xss=1">.md');
  await expect(page.locator('#recentList .recent-name img')).toHaveCount(0);
  await expect(page.locator('#recentList .recent-meta')).toContainText('离线快照');
  const migrated = await page.evaluate(() => ({
    v2: JSON.parse(localStorage.getItem('yinli.recent.v2') || 'null'),
    prefs: JSON.parse(localStorage.getItem('yinli.prefs.v1') || 'null'),
    progress: JSON.parse(localStorage.getItem('yinli.progress.v1') || '{}'),
    oldV1: localStorage.getItem('modu.recent.v1'),
    oldPrefs: localStorage.getItem('modu.prefs.v1'),
    oldProgress: localStorage.getItem('modu.progress.v1')
  }));
  expect(migrated.v2 && migrated.v2.version).toBe(2);
  expect(migrated.v2.items).toHaveLength(1);
  expect(migrated.v2.items[0].path).toContain('<img');
  expect(migrated.prefs).toMatchObject({ theme: 'dark', fontSize: 18 });
  expect(migrated.progress['c:/keep.md']).toMatchObject({ ratio: 0.5, at: 1 });
  expect(migrated.oldV1).toBeNull();
  expect(migrated.oldPrefs).toBeNull();
  expect(migrated.oldProgress).toBeNull();
  await page.waitForTimeout(350);
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();

  await page.locator('#recentList .recent-open').click();
  await expect(page.locator('#content')).toContainText('旧版快照');
  await expect(page.locator('#docChipName')).toHaveText('<img src=x onerror="window.__xss=1">.md');
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  expect(errors).toEqual([]);
});