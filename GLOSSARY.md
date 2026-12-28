# 墨印狸奴（Yinli Markdown Reader）

一个零依赖、单文件构建的本地 Markdown 阅读器。本词汇表收的是「品牌标（brandmark）与命名」这个上下文里独有的词——改 `build/template.html` 的印章位 / 显示名、`docs/logo.svg` 或 `scripts/verify-build.js` 的断言前，先对齐这里的说法。

## 语言（Language）

**墨印狸奴（Yinli）**：
产品的显示名：中文四字「墨印狸奴」，拉丁 handle「Yinli」；同时也是图形标识（brandmark）的名字。出现在顶栏 `.brand-name` / `.brand-sub`、`<title>`、README 标题与包名 `yinli-markdown-reader` 里（见 `docs/adr/0005`）。

**墨印狸奴（图形标，Moyin Linu emblem）**：
一方 64×64 网格的 **墨印** 里，用负形刻出 **猫首**，脸上画回 **狸花记号**，再点一枚 **朱砂鼻点**。也是 `docs/logo.svg` 与 `docs/logo-preview.png` 的名字。

**墨印（ink seal）**：
`viewBox 0 0 64 64` 里的圆角方形墨块（x/y 4.6、边长 54.8、r 13.5）。顶栏 **印章位** 里它用 `currentColor`（即 `--ink`）镂空；**静态图标** 里是固定不透明的 `#27231C`。

**猫首（cat head）**：
墨印里镂空出来的中华狸花猫头：两只尖耳 + 圆颊。在 **印章位** 里它是真镂空，透出当前纸底（`--bg`）；在 **静态图标** 里填纸色 `#F3EEE3`。

**狸花记号（tabby marks）**：
在猫首负形里用 `currentColor` 画回的标记：额纹 `M`（圆头两笔，stroke 2.5）、两颊各两道斑纹（stroke 2.2 / 2.0）、一对杏仁眼（填充）。取狸花猫的「记号」，不是写实五官。

**朱砂鼻点（accent nose）**：
猫脸正中唯一带颜色的元素（局部坐标约 3.6×3.6u）。在 **印章位** 里由 `.seal-nose{fill:var(--accent)}` 跟随主题；在 **静态图标** 里固定 `#B23E2A`。

**印章位（seal tile）**：
顶栏 32×32 的 `.brand-seal`：内联 `<svg>`，`<mask id="yinliSealMask">` 把墨印镂空出猫首与狸花记号；是 `--accent` 在 UI 里唯一的点缀用途，保留 hover 弹簧微动效。

**静态图标（static icon）**：
favicon（URL 编码 data URI）与 `windows/markdown-viewer.ico`（16/24/32/48/64/128/256 七帧 PNG-in-ICO）：不透明的「墨块 `#27231C` + 猫首 `#F3EEE3` + 鼻点 `#B23E2A`」，不随主题变。

**Accent（朱砂红）**：
三主题各自的 `--accent`：paper `#B23E2A` / sepia `#9C4520` / dark `#E07B5C`。只作 **朱砂鼻点** 的点缀，与纸底对比 ≥3:1（WCAG 1.4.11）。

**旧名（墨读 / Modu）**：
改名前的显示名「墨读」与拉丁 handle「Modu」。现在只在迁移代码（`LS_OLD_PREFS` / `LS_OLD_RECENT` / `LS_OLD_RECENT_V1` / `LS_OLD_PROGRESS` 对应的 `modu.*` 键）、ADR-0005 与历史记录里出现；`verifyNaming()` 保证构建产物里不再出现「墨读」。

**旧 Emblem（旧徽标）**：
已被取代的旧标识：朱砂红圆角方块 + 白色「墨」字（`<text>` 渲染）。

**墨滴猫首（已弃方案）**：
上一轮重做过的另一套标识（曲肩墨滴 + `evenodd` 猫首负形、16px 简化标与 lockup）；被 **墨印狸奴** 取代，只在 ADR 的 Considered Options 与历史分支里出现。