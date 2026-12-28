# 墨印狸奴（Yinli Markdown Reader）

一个零依赖、单文件构建的本地 Markdown 阅读器。本词汇表收的是「品牌标、命名与启动性能」这三个上下文里独有的词——改 `build/template.html` 的印章位 / 显示名 / Mermaid 载体、`docs/logo.png`、`windows/mdview.ps1` 或 `scripts/verify-build.js` 的断言前，先对齐这里的说法。

## 语言（Language）

**墨印狸奴（Yinli）**：
产品的显示名：中文四字「墨印狸奴」，拉丁 handle「Yinli」。出现在顶栏 `.brand-name` / `.brand-sub`、`<title>`、README 标题与包名 `yinli-markdown-reader` 里（见 `docs/adr/0005`）。

**圆相狸奴（enso emblem）**：
产品的图形标：一方 **圆相**（草书「一圆相」墨环）里留白出 **狸花猫首**，鼻尖一点 **朱砂鼻点**。取用户选定的原画（概念 B「圆相负形猫」，1536×1536），抠底后成为 `docs/logo.png`（**透明母版**）与 `docs/logo-preview.png`（品牌板）里的主标；取代已弃的 **墨印狸奴（矢量印章标）**（见 `docs/adr/0006`）。

**圆相（enso）**：
画面里的草书墨环：外沿飞白、内沿厚积的一笔枯墨。原画纸底 `#F8F3E8`，墨色近 `#1A1A1A`。

**狸花猫首（tabby cat face）**：
圆相留白处的中华狸花猫头：额纹 `M`、两颊虎斑、杏仁眼、左右长须；写实但按下锋芒。在 **圆相狸奴** 里它是原画的一部分，不再由 `<mask>` 镂空生成。

**朱砂鼻点（cinnabar nose）**：
猫脸正中唯一点彩，原画取色约 `#B9191C`。它是画里自带的像素，不跟随 `--accent`。

**印章位（seal tile）**：
顶栏 36×36 的 `.brand-seal`：内联 `<img>`（96×96 base64 PNG 的 **纸底方标**），保留 hover `rotate(-7deg) scale(1.07)` 弹簧回弹与按压 `scale(.93)`；≤560px 收到 30px。`--accent` 不再用于品牌标。

**纸底方标（paper tile）**：
`#F8F3E8` 纸色圆角方底（圆角约边长 22.5%）里嵌圆相狸奴——**印章位**、favicon（64×64 base64 PNG）与 `windows/markdown-viewer.ico`（16/24/32/48/64/128/256 七帧 PNG-in-ICO）共用；深色标签栏 / 任务栏与墨夜主题下不靠反色也看得清。

**静态图标（static icon）**：
favicon 与 `windows/markdown-viewer.ico`：不随主题变，都是同一枚 **纸底方标**。

**透明母版（transparent master）**：
`docs/logo.png`：1024×1024 RGBA，环外纸底抠净；README 标题旁与品牌板用它，可落回素纸 / 米黄 / 墨夜三种纸色。

**Accent（朱砂红）**：
三主题各自的 `--accent`：paper `#B23E2A` / sepia `#9C4520` / dark `#E07B5C`。只做界面点缀（强调条、主题色块、按钮等），不再染进标志。

**旧名（墨读 / Modu）**：
改名前的显示名「墨读」与拉丁 handle「Modu」。现在只在迁移代码（`LS_OLD_PREFS` / `LS_OLD_RECENT` / `LS_OLD_RECENT_V1` / `LS_OLD_PROGRESS` 对应的 `modu.*` 键）、ADR-0005 与历史记录里出现；`verifyNaming()` 保证构建产物里不再出现「墨读」。

**旧 Emblem（旧徽标）**：
已被取代的旧标识：朱砂红圆角方块 + 白色「墨」字（`<text>` 渲染）。

**墨印狸奴（已弃图形标）**：
上一版矢量印章标：64×64 圆角墨块 + `<mask id="yinliSealMask">` 负形猫首 + `.seal-nose` 跟随 `--accent`、`docs/logo.svg` 母版；被 **圆相狸奴** 取代（`docs/adr/0006`），只在历史 ADR 与变更日志里出现。

**墨滴猫首（已弃方案）**：
更早的一版标识（曲肩墨滴 + `evenodd` 猫首负形、16px 简化标与 lockup）；只在 ADR 的 Considered Options 与历史分支里出现。

## 启动性能（startup performance）

**缓存命中（cache hit）**：
`mdview.ps1` 按 `完整路径|文档 mtime ticks|viewer.html mtime ticks` 的 SHA-1 前 10 位在 `%LOCALAPPDATA%\MarkdownViewer\cache` 定位注入页；文件存在且非空时跳过模板读取、5 段注入替换与写盘，直接打开。缓存最多保留 60 份（含当前文档，超过才清理最旧的其余文件），未命中以同目录 tmp + 原子 `Move` 写入（见 `docs/adr/0007`）。

**Mermaid 延迟注入（lazy Mermaid）**：
`build/template.html` 把 Mermaid 库放在不可执行的文本载体 `<script type="text/plain" id="mermaidLib">` 中，首屏不解析/执行；`loadMermaid()` 仅在文档出现图表块时创建 `<script>` 写入 `textContent` 注入并记忆 Promise，不含图表的文档不加载该库（见 `docs/adr/0007`）。

**启动性能预算（startup budget）**：
`scripts/verify-build.js` 的 `verifyStartupBudget()` 断言 `#mermaidLib` 为 `text/plain`、首屏无可执行 Mermaid 初始化脚本，且 `viewer.html` ≤ `VIEWER_BASE_BYTES`（3567471 B 基线）；`tests/smoke.spec.js` 另有 Mermaid 惰性加载与启动器缓存复用/清理冒烟。升级内联依赖撑大产物体积时需有意识评估并更新预算。