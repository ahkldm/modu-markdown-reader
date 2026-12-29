# 更新日志 / Changelog

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [Unreleased]

### 新增

- 阅读页文档信息区迁至左侧目录栏底部常驻显示（路径、字数、约读时长、版心 WCAG 1.4.8 提示、更新时间），采用 `section` + `dl` + `time` 语义；折叠侧栏与移动端可通过顶栏 `MD` 标签按钮打开文档信息弹窗，Esc/关闭后焦点回到标签，三主题正文对比度均 ≥ 4.5:1，打印时隐藏。
- 首页「最近阅读」上移至「先看看示例文档 →」下方、8 格功能表上方；默认显示 4 条（桌面两列、窄屏单列），支持「查看全部（N）/收起」，空状态整块隐藏；首屏密度与动效顺序（hero → 最近阅读 → 功能表）经过多视口验证。
- 最近阅读存储升级为 `modu.recent.v2`：按规范化完整路径区分同名文件，记录 `{path,name,mtime,content,at}`，兼容迁移旧 `modu.recent.v1`；条目显示目录尾段、字数、相对时间与「离线快照」，悬停标题展示完整路径与修改时间。
- 新增阅读位置记录（`modu.progress.v1`）：点击最近阅读或重新打开启动器注入页时恢复上次滚动位置；删除/清空记录时同步移除对应阅读位置。
- 启动器缓存页注入文档时自动写入最近阅读；`register.ps1` 桌面快捷方式改为调用 `mdview.ps1` 无参入口；`mdview.ps1` 无参并带 `-NoOpen` 时输出了 `viewer.html` 路径；`register.ps1` 新增 `-SkipRegistry` / `-DesktopDirectory` 便于测试。
- 同步重拍 `docs/screenshot.png`，展示侧栏底部常驻文档信息区的新版式。

### 改进

- 启动响应加速（Windows 启动器，`windows/mdview.ps1`）：缓存命中且非空时直接复用已生成的注入页，跳过 3.5 MB 模板读取、5 段 Base64 注入与整串替换以及写盘；未命中改为同目录临时文件 + 原子 `Move`（并发进程已生成非空产物时复用其产物）。热路径改用纯 .NET API（`[IO.Path]` / `[IO.File]` / `Directory.GetFiles` / `[Diagnostics.Process]::Start`），避免 PowerShell 5.1 首次加载 `New-Object`、`Sort-Object`、`Split-Path`、`Join-Path` 等 cmdlet 的初始化开销；缓存超过 60 份时才排序清理。交替 A/B：热启动 `medium.md` 中位 9931.1ms → 482.6ms（6/6 对改善，中位 +9448.5ms）；冷启动五文档配对约 +52–73ms（无退化，输出 sha256 与基线一致；受 PS 5.1 进程启动与系统尾延迟影响，未达预登记 120ms 门槛）。
- 启动响应加速（Mermaid 延迟执行，`build/template.html`）：Mermaid 库改为 `<script type="text/plain" id="mermaidLib">` 文本载体，首屏不解析/执行；`loadMermaid()` 仅在文档含图表块时创建 `<script>` 注入并记忆 Promise，不含图表的文档不再承担 2.57 MB 首屏 eval。交替 A/B：`readme-real` `contentReady` 571.8ms → 389.9ms（+180.8ms，6/6 对改善）、`medium` 447.4ms → 296.1ms（+155.6ms，6/6）、`gbk` +206ms、`small` +166.4ms（均 6/6）、`heavy` 中位 +29.4ms（5/6，单对最小 −10.3ms，属噪声/未退化）；JS heap 13.9 MB → 12.4 MB；`dist/viewer.html` 3,567,445 B（较基线 −26 B）。见 `docs/adr/0007`。
- 工程化与基准沉淀：`scripts/verify-build.js` 新增 `verifyPowerShellScripts()`，强制 `windows/` 与 `scripts/` 下所有 `.ps1` 为 UTF-8 BOM + CRLF；GitHub Actions `windows-build` 新增 Windows PowerShell 5.1 + 系统 Edge 的 Chromium 冒烟步骤；交替 A/B 基准工具移入 `scripts/bench/`（`ab-launcher.js`、`ab-page.js`、`common.js`、`fixtures/` 与 `README.md`），`AGENTS.md` 新增性能改动入口指针（`docs/adr/0007` + `scripts/bench/README.md`）。

### 变更

- `scripts/verify-build.js` 新增 `verifyStartupBudget()`：断言 `#mermaidLib` 为 `type="text/plain"`、首屏无 Mermaid 可执行初始化脚本，并设置 `VIEWER_BASE_BYTES = 3567471` 体积预算（`viewer.html` 不得高于优化前基线）；模板裁剪不承载语义的 HTML 分区注释，仅保留精简依赖声明。
- 图形标换成 **圆相狸奴**：按用户指定，用「概念 B · 圆相负形猫」原画（1536×1536）作标志。新增 `docs/logo.png`（1024×1024 RGBA 透明母版：环外纸底抠净，环内保留草书墨环、纸色狸花猫首与朱砂鼻点）；顶栏 `.brand-seal` 由 32px 内联 SVG 改为 36px `<img>`（96×96 纸底方标 base64，≤560px 收 30px，保留 hover −7° / 1.07 回弹与按压 .93）；favicon 改为 64×64 纸底方标 base64 PNG；`windows/markdown-viewer.ico` 重出为 16/24/32/48/64/128/256 七帧 RGBA；`docs/logo.svg` 退役删除，README 改挂 `docs/logo.png`；品牌板 `docs/logo-preview.png` 与 `docs/screenshot.png` 已重拍。`--accent` 不再染进标志（见 `docs/adr/0006`，取代 ADR-0001–0004）。
- `scripts/verify-build.js` 的 `verifyBrandmark()` 改写为位图不变量：内置 `zlib` 极简 PNG 解码，断言 favicon / `.brand-seal` / `docs/logo.png` 为正方形 RGBA PNG、左上角透明、墨环 ≥8%、纸底狸面 ≥10%、朱砂鼻点 ≥2px；`.brand-seal` 须为 `<img>` + base64 PNG 且无 `yinliSealMask` / `seal-nose` 残留；ICO 七帧须 8-bit RGBA；`verifyNaming()` 改为断言 README 挂 `docs/logo.png`。
- 项目更名为「墨印狸奴 · Yinli Markdown Reader」：显示名从「墨读」改为「墨印狸奴」（顶栏 `.brand-name` / `.brand-sub`、`<title>`、示例文档、落地页与 README），拉丁 handle 与包名改为 `Yinli` / `yinli-markdown-reader`（`package.json`、zip 名、CI artifact、LICENSE 署名、Windows 应用名 / 右键菜单 / 桌面快捷方式同步）；SVG `<mask id>` 改为 `yinliSealMask`；`localStorage` 键迁到 `yinli.*`（`yinli.prefs.v1` / `yinli.recent.v2` / `yinli.progress.v1`），打开旧版留下的 `modu.*` 键时自动迁移并清除；`scripts/verify-build.js` 新增 `verifyNaming()`；品牌板 `docs/logo-preview.png` 与 `docs/screenshot.png` 已按新名重拍。图形标（墨印狸奴印章标）未改。
- 品牌标识焕新：新 Logo **墨印狸奴** —— 圆角墨印负形刻出中华狸花猫头（额纹 `M`、两颊虎斑、杏仁眼）并点一枚朱砂鼻点。顶栏 `.brand-seal` 改为内联 SVG 印章位（`currentColor` 墨块 + `<mask>` 负形猫首，鼻点跟随 `--accent` 适配三主题，保留 hover 回弹）；favicon 换为 URL 编码静态图标（墨块 `#27231C` + 纸色猫 `#F3EEE3` + 鼻点 `#B23E2A`）；`windows/markdown-viewer.ico` 重出为 16/24/32/48/64/128/256 七帧；新增 `docs/logo.svg` 与品牌板 `docs/logo-preview.png`，README 标题旁展示标志；`docs/screenshot.png` 已按新版式重拍。
- `scripts/verify-build.js` 新增 `verifyBrandmark()`：断言 favicon / 印章位 / `docs/logo.svg` / ICO 的墨印狸奴不变量。

### 修复

- 修复 Windows 双击/右键/缓存页打开的文档不进入首页最近阅读的问题。
- 修复最近阅读仅按文件名去重导致不同目录同名 `.md` 互相覆盖的问题；列表改用 `ul/li`，删除条目后焦点落到相邻条目，删完/清空后焦点回到主操作按钮而不是 `body`。
- 清空最近阅读的确认文案如实说明磁盘缓存（最多 60 份）需用 `scripts/clean.ps1 -Cache` 清理，不再暗示浏览器已删除缓存文件。
- 修复落地页与阅读页切换时主区域 `margin-left` 过渡期间可能引发移动端横向溢出的问题，并补充 `body` 横向溢出保护。

### 测试

- 扩展 Playwright 冒烟：侧栏底栏贴底与目录滚动、切版心/切文档、折叠与移动端弹窗焦点、三主题对比度、打印隐藏；最近阅读 DOM 顺序与多视口布局、恢复阅读位置、同名不同路径、4 条折叠/展开、删除焦点、legacy v1 迁移与 HTML 名称安全渲染；改名迁移（旧 `modu.prefs.v1` / `modu.recent.v1` / `modu.progress.v1` 迁到 `yinli.*` 并清除旧键）；Windows 启动器注入后落地页可点击、清空跨落地页持久、`register.ps1` 临时桌面快捷方式参数验证；Mermaid 惰性加载（落地页与非图表文档不加载库，图表文档按需注入渲染）；Windows 启动器缓存命中复用（路径与 mtime 不变）、旧缓存超过 60 份时清理且保留当前文档、文档修改后缓存失效；发布包同目录 `viewer.html` 版式与 `-NoOpen` 注入。

## [1.1.0] - 2026-12-26

### 改进

- 动效升级：引入 `--ease-soft` / `--ease-glide` / `--ease-spring` / `--ease-bounce` 缓动令牌，为落地页、文档切换、目录逐项出现、拖拽遮罩、粘贴弹窗、Toast、返回顶部与主题切换加入柔和过渡与轻量回弹。
- 主题切换在支持的浏览器使用 View Transitions 交叉淡入，其他浏览器回退为普通颜色过渡；`prefers-reduced-motion: reduce` 全覆盖关闭动画与过渡，打印 / 导出 PDF 时自动禁用动效。
- 新增动效与 `prefers-reduced-motion` 自动化冒烟测试。

## [1.0.0] - 2026-12-26

首个公开版本，将早期「墨读」与本地双击查看器收敛为单一渲染内核。

### 新增

- 单文件自包含 Markdown 阅读器 `dist/viewer.html`：marked 12.0.2（GFM）、highlight.js 11.9.0、KaTeX 0.16.11（含 20 个内联 woff2 字体）、Mermaid 11.4.1、DOMPurify 3.5.2。
- 标题 Slug 与目录、Front Matter 属性卡、三主题、14–24 px 字号、三档版心与 WCAG 2.2 SC 1.4.8（AAA）行宽提示。
- 选择文件夹（`webkitdirectory`）与拖放文件夹（`webkitGetAsEntry`），解析相对路径图片与多文档相对链接。
- UTF-8 → GB18030 编码自动回退。
- Windows 文件关联（ProgID `MarkdownBrowserView`）、右键菜单与桌面快捷方式；`mdview.ps1` 按原始字节 Base64 注入文档并传入 `file://` 基准 URL。
- `@page` 打印样式与 Chromium `page.pdf()` 分页冒烟测试。
- 开源工程化：MIT 许可证、第三方声明、Issue 模板、GitHub Actions（Windows 构建校验 + 三引擎 Playwright 冒烟）、发布 zip 与 `SHA256SUMS.txt`。

### 安全与离线

- 移除运行时外部字体样式表与 Mermaid CDN 回退，构建脚本阻止外部资源回流。
- 新增 DOMPurify 白名单消毒作为主防线，保留严格白名单 DOM 清洗作为第二道防线。
- 启动注入页与运行目录使用仓库/发布包统一布局，不依赖个人路径。

### 变更

- `build.js` 支持默认输出到 `dist/viewer.html`，使用 `vm.Script` 做语法自检，不再生成临时调试文件。
- `scripts/clean.ps1` 改为针对开源仓库结构，支持 `-DryRun`、`-Dist`、`-Cache`。
- 新增 `scripts/verify-build.js`、`scripts/package-release.ps1`。

### 移除

- 旧独立 viewer 与重复入口；个人目录硬编码；固定“用 Edge 打开”的过时说明。