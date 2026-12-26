# 更新日志 / Changelog

本项目遵循 [语义化版本](https://semver.org/lang/zh-CN/)，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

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