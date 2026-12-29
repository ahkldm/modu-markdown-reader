# 墨印狸奴 · Yinli Markdown Reader

<img src="docs/logo.png" alt="墨印狸奴标志：圆相里的中华狸花猫" width="104" align="right">

**把本地 `.md` 文件当作一份可以离线阅读、一键导出 PDF 的文档。** 一个约 3.5 MB 的自包含单文件 HTML：零后端、零遥测，程序自身不加载任何外部脚本、样式、字体或 CDN；Windows 下可通过文件关联双击打开。

## 特性

- **单文件、离线可用**：构建产物 `dist/viewer.html` 内联 marked、highlight.js、KaTeX（含 20 个 woff2 字体）、DOMPurify、Mermaid、样式与脚本，程序自身不加载任何外部脚本、样式、字体或 CDN（文档正文中的远程图片/链接除外）。
- **GFM 渲染**：表格、任务清单、删除线、自动链接、代码块语法高亮与复制按钮。
- **Front Matter**：YAML 头部属性渲染为属性卡。
- **标题锚点与目录**：自动生成稳定 Slug、重复标题去重、侧栏目录与滚动高亮。
- **常驻文档信息**：阅读页的文档信息（路径、字数、约读时长、版心 WCAG 1.4.8 提示、更新时间）固定在左侧目录栏底部，长目录滚动时始终可见；折叠侧栏或移动端可随时点击顶栏 `MD` 文档标签，在弹窗中查看同一份信息，支持 Esc/关闭按钮并把焦点归还标签。
- **最近阅读**：首页「最近阅读」位于「先看看示例文档 →」下方、8 格功能表上方；按完整路径区分同名文件，默认展示最近 4 条，可展开查看全部（最多 10 条）。条目标注「离线快照」，记录阅读位置以便接着看；文件夹文档、双击 `.md`、右键菜单与桌面快捷方式打开的文档都会进入同一列表。
- **公式与图表**：KaTeX 排版行内/块级公式（`trust: false`）；`mermaid` 代码块用内联 Mermaid 按需注入渲染（`securityLevel: 'strict'`），不含图表的文档不加载执行该库。
- **安全消毒**：DOMPurify 主消毒（白名单标签/属性/URL 协议，禁止 `data-*` / `aria-*` / 内联样式）+ 严格白名单二次清洗。
- **本地文件夹与相对路径**：选择文件夹（`<input webkitdirectory>`）或直接拖入文件夹，自动建立 `.md` 与相对路径图片的映射；多文档间相对链接可点击跳转。
- **编码回退**：按原始字节读取，UTF-8 优先，出现替换字符时自动回退到 GB18030（兼容 GBK）。
- **阅读体验**：素纸 / 米黄 / 墨夜三主题，14–24 px 字号，三档版心宽度并提示是否落在 WCAG 2.2 SC 1.4.8（AAA）建议的每行约 40 个汉字以内。
- **顺滑动效**：阅读视图、目录逐项出现、拖拽遮罩、粘贴弹窗、Toast、返回顶部与主题切换采用柔和缓动与轻量回弹；支持 View Transitions 的浏览器在切换主题时交叉淡入。全部动效尊重 `prefers-reduced-motion`，打印时自动禁用。
- **打印与 PDF**：`@page` 打印样式表隐藏界面控件，避免代码块、图片、表格、公式与图表跨页断裂；通过浏览器“打印 → 另存为 PDF”导出。
- **Windows 文件关联**：ProgID `MarkdownBrowserView` + Shell 谓词 + 桌面快捷方式；PowerShell 启动器按原始字节 Base64 注入文档并传入 `file://` 基准 URL，文档与阅读器未修改时直接复用已生成的缓存页，桌面快捷方式与文件关联统一走启动器的无参 / 带文件入口和同一个 `viewer.html`，双击/右键打开的文档会自动加入最近阅读。
- **可复现构建**：无随机/时间戳输出；`npm run verify` 连续构建两次并比对 SHA-256。

## 截图

![示例文档与目录](docs/screenshot.png)

> 截图由无头 Chromium 实际渲染 `tests/fixtures/site/README.md` 生成。

## 快速开始

### 普通用户（Windows 10/11）

1. 从 [Releases](https://github.com/ahkldm/yinli-markdown-reader/releases) 下载 `yinli-markdown-reader-windows-v1.1.0.zip` 并解压到**长期保留的目录**（不要放在 `%TEMP%`）。
2. 进入解压出的 `yinli-markdown-reader` 文件夹，双击 `注册.cmd`：注册 `.md` 默认打开方式、右键菜单“用墨印狸奴打开 Markdown”和桌面快捷方式。
3. 之后双击任意 `.md`、右键选择“用墨印狸奴打开 Markdown”，或打开桌面“墨印狸奴 Markdown 阅读器”，都会进入同一个阅读器。
4. 卸载关联：双击 `卸载注册.cmd`；查看器文件不会被删除。

> 也可以不注册，直接双击 `viewer.html`，把 `.md` 或包含 Markdown 的整个文件夹拖进页面。

### 不安装，直接预览

```powershell
# 仅构建，无 npm 依赖
node build/build.js
# 用默认浏览器打开落地页
Start-Process .\dist\viewer.html
```

## 浏览器与平台兼容性

不承诺“所有浏览器都能完整使用”。当前验证范围与已知边界如下：

| 能力 | Chromium 桌面（Chrome / Edge） | Firefox 桌面 | Safari / WebKit 桌面 | 移动端 |
| --- | --- | --- | --- | --- |
| 渲染、目录、KaTeX、Mermaid、消毒 | ✅ 一等支持 | ✅ 通过冒烟 | ✅ 通过 Playwright WebKit 冒烟 | 基础阅读可用，交互未优化 |
| 选择单文件 / 文件夹、GB18030 回退 | ✅ | ✅ | ✅ | 文件夹选择在部分旧版移动浏览器不可用 |
| 拖放文件夹 / `file://` 相对图片 | ✅ | ✅（建议用“选择文件夹”作为回退） | ✅（建议用“选择文件夹”作为回退） | 仅单文件为主 |
| 打印 / 导出分页 PDF | ✅ 最佳 | 浏览器打印预览行为略有差异 | 浏览器打印预览行为略有差异 | 不适用 |
| Windows 文件关联、启动器、桌面快捷方式 | ✅ | —（由系统默认浏览器承载渲染） | — | 不适用 |

实现细节与回退：

- 未使用 `showDirectoryPicker()`；文件夹读取使用 `<input type="file" webkitdirectory multiple>` 与拖放 `webkitGetAsEntry()`，兼容桌面 Chromium / Firefox / Safari。
- `@page` 打印样式依赖浏览器打印引擎；Chromium 经过 `page.pdf()` 自动验证，Firefox / Safari 建议打印前在预览中确认分页。
- 动效在支持 View Transitions 的浏览器（桌面 Chromium 已作为一等支持）提供主题交叉淡入，其他浏览器回退为普通颜色过渡；开启“减少动态效果”（`prefers-reduced-motion: reduce`）时所有动画与过渡自动关闭。
- Windows 文件关联与 `mdview.ps1` 仅适用于 Windows 10/11 + Windows PowerShell 5.1（`powershell.exe`）。桌面快捷方式与 `.md` 关联都经由 `mdview.ps1` 启动；启动器无参时打开 `viewer.html` 首页，`-NoOpen` 仅输出解析到的 `viewer.html` 路径。
- 最近阅读列表、阅读位置与主题偏好保存在浏览器 `localStorage`。在已验证的桌面 Chromium / Firefox / WebKit 中，同一浏览器 profile 下的 `file://` 页面（落地页、启动器缓存页）共享同一份本地存储，因此双击 `.md` 与首页最近阅读可以互通；`file:` 源的本地存储行为未被 HTML 标准保证，其他浏览器若按目录或文件隔离存储，跨入口的最近阅读可能不共享。

## 从源码构建

要求：Node.js ≥ 20（构建零 npm 依赖）；Windows 脚本需要 PowerShell 5.1+；运行测试需要 `npm install` 与 Playwright 浏览器。

```powershell
git clone https://github.com/ahkldm/yinli-markdown-reader.git
cd yinli-markdown-reader
node build/build.js                # 输出 dist/viewer.html
npm run verify                     # 可复现构建 + 离线约束校验
npm install                        # 仅测试需要
npx playwright install chromium firefox webkit
npm test                           # 3 引擎冒烟测试（Windows 额外运行启动器注入测试）
```

性能回归（可选）：`node scripts/bench/ab-launcher.js --baseline <旧 mdview.ps1> --samples 6` 与 `node scripts/bench/ab-page.js --baseline <旧 viewer.html> --samples 6`；交替 A/B 口径与参数见 [scripts/bench/README.md](scripts/bench/README.md)。

`npm run verify` 会输出构建产物的 SHA-256。将 `dist/viewer.html` 复制或通过仓库目录直接使用均可；源码仓库布局下，`windows/mdview.ps1` 与 `windows/register.ps1` 会自动查找 `../dist/viewer.html`。

### 打包 Windows 发布资产

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/package-release.ps1
```

产物位于 `dist/`：

- `yinli-markdown-reader-windows-v1.1.0.zip`（根目录为 `yinli-markdown-reader/`，含 `viewer.html` 与全部 Windows 脚本）
- `viewer.html`
- `SHA256SUMS.txt`

发布前可校验：

```powershell
Get-FileHash .\dist\viewer.html -Algorithm SHA256
Get-Content .\dist\SHA256SUMS.txt
```

### 清理脚本

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/clean.ps1 -DryRun   # 预演
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/clean.ps1           # 清理 build/ 非规范文件与遗留临时目录
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/clean.ps1 -Dist    # 额外删除 dist/ 生成物
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/clean.ps1 -Cache   # 额外清空运行时缓存
```

## 仓库结构

```text
yinli-markdown-reader/
├─ build/                     # 构建输入闭包：构建脚本、模板、6 个 vendored 依赖文件 + 20 个 KaTeX 字体
│  ├─ build.js                # 内存拼装、语法编译自检、SHA-256 输出；不写临时文件
│  ├─ template.html           # 单文件应用模板（无外部资源）
│  ├─ marked.min.js / highlight.min.js / katex.min.js / katex.min.css / purify.min.js / mermaid.min.js
│  └─ katex-fonts/            # 20 个 woff2（构建时 Base64 内联）
├─ windows/                   # 启动器、文件关联、卸载脚本、图标与用户说明
├─ scripts/                   # 可复现校验、幂等清理、发布打包、性能基准（bench/）
├─ tests/                     # Playwright 冒烟测试与夹具（含 GBK、XSS、相对图片）
├─ docs/                      # ADR、品牌板与截图等文档资源
├─ .github/                   # Actions CI 与 Issue 模板
├─ dist/                      # 生成物（git 忽略）
└─ LICENSE / THIRD_PARTY_NOTICES.md / README.md / ...
```

## 安全与隐私

- **离线**：程序自身不发起网络请求；无统计、无遥测、无账号。若文档正文包含 `https://` 远程图片，浏览器仍会加载该图片；打开不可信文档前请留意。
- **XSS 防护**：DOMPurify 3.5.2 + 严格白名单二次清洗；Mermaid `securityLevel: 'strict'`；KaTeX `trust: false`；外部链接自动加 `target="_blank" rel="noopener noreferrer"`。
- **本地数据**：最近阅读（`yinli.recent.v2`，含离线快照、完整路径与修改时间）、阅读位置（`yinli.progress.v1`）与主题偏好（`yinli.prefs.v1`）保存在浏览器 `localStorage`；打开旧版留下的 `modu.*` 键时会自动迁移到 `yinli.*` 并清除旧键。Windows 启动器将渲染页缓存在 `%LOCALAPPDATA%\MarkdownViewer\cache`（按路径、文档修改时间与阅读器时间哈希命名，最多保留 60 份；文档与阅读器未变化时直接复用，不重写缓存页），不修改源 `.md` 文件。页面中的删除/清空会同步移除浏览器里的记录、离线快照与阅读位置，但浏览器不能直接删除磁盘缓存文件——源码仓库可运行 `scripts/clean.ps1 -Cache` 清空，发布包用户可手动删除该缓存文件夹。
- 漏洞报告方式见 [SECURITY.md](SECURITY.md)；请勿在公开 Issue 中粘贴敏感文档内容。

## 已知限制

- 移动端仅保证基础阅读；文件关联、快捷方式与启动器为 Windows 专属。
- Windows 11 的资源管理器“默认应用”可能受系统 `UserChoice` 保护；若双击仍由旧程序打开，请通过“打开方式 → 选择其他应用 → 墨印狸奴 Markdown 阅读器”确认一次。
- 不追求完整 CommonMark/GFM 规范一致性；复杂嵌套 HTML、脚注等扩展语法未支持。
- 内联 Mermaid 使单文件体积约 3.5 MB；该库以惰性文本内嵌，仅当文档包含图表时首次注入执行（有短暂延迟）。
- `webkitdirectory`、`webkitGetAsEntry` 在不同浏览器内核的实现存在差异；若拖放目录不可用，请改用页面上的“选择文件夹”。

## 参与贡献

欢迎 Issue 与 PR。开始前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)、[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) 与 [SECURITY.md](SECURITY.md)。

## 许可证

本项目代码以 [MIT License](LICENSE) 发布。内联的第三方组件与字体保留各自许可证，完整声明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)：

- marked 12.0.2（MIT）
- highlight.js 11.9.0（BSD-3-Clause）
- KaTeX 0.16.11（MIT）及 KaTeX fonts（SIL OFL 1.1）
- Mermaid 11.4.1（MIT）
- DOMPurify 3.5.2（Apache-2.0 OR MPL-2.0，本项目按 Apache-2.0 使用）

变更记录见 [CHANGELOG.md](CHANGELOG.md)。