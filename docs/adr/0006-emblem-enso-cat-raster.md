# 圆相狸奴：以用户选定的「圆相负形猫」原画为图形标（取代墨印狸奴矢量印章）

产品「墨印狸奴 · Yinli Markdown Reader」的图形标改为 **圆相狸奴**：用户从早先生成的概念图里指定 **概念 B「圆相负形猫」**（1536×1536 墨稿）为准，要求「用这张图当 logo 并更新」。做法不是重画，而是把这幅画原样落地：

- `docs/logo.png` 是 **透明母版**（1024×1024 RGBA）：环外纸底抠净（透明），环内保留原画的纸色狸面、**圆相**（草书墨环、枯笔飞白）与 **朱砂鼻点**（约 `#B9191C`，全标唯一彩色）。
- 顶栏 **印章位** `.brand-seal`、favicon、`windows/markdown-viewer.ico`（16/24/32/48/64/128/256 七帧 PNG-in-ICO）与品牌板统一用 **纸底方标**：原画纸色 `#F8F3E8` 的圆角方底（圆角 ≈ 边长 22.5%）里嵌同一张画。这样深色标签栏 / 任务栏与墨夜主题下不靠反色也看得清，又不改动画作本身。
- `.brand-seal` 由 32px 内联 SVG 换成 36px `<img>`（96×96 base64 PNG，≤560px 收到 30px），保留 hover `rotate(-7deg) scale(1.07)` 弹簧回弹与按压 `scale(.93)`；`--accent` 不再染进标志，只做界面朱砂。
- favicon 是 64×64 **纸底方标** 的 base64 PNG data URI；`docs/logo.svg` 退役删除；README 标题旁改挂 `docs/logo.png`。

**Considered Options**：① 继续用 64×64 矢量墨印狸奴（与用户指定的整张画不符，弃）；② 顶栏与图标只用透明母版（墨夜主题 / 深色任务栏下墨环融进底色，只剩一张白猫脸，弃）；③ 墨夜主题对透明母版做 `invert(1) hue-rotate(180deg)` 反色（改动原作配色，且顶栏与 favicon/ICO 长得不一样，弃）；④ 把这张点阵插画重新描摹成纯路径 SVG（枯笔飞白与纸纹在 16px 无意义，且等于重画，弃）。

**Consequences**：

- **取代 ADR-0001 / 0002 / 0003 / 0004**（墨印狸奴的 `<mask>` / `currentColor` / `.seal-nose` 体系）。ADR-0005 的命名、包名与存储键不变；其中「`docs/logo.svg` 的 `aria-label`」断言改为「README 用 `docs/logo.png` 展示标志（alt 以『墨印狸奴』开头）」。
- `scripts/verify-build.js` 的 `verifyBrandmark()` 改为 **位图 + 像素断言**：在文件内用内置 `zlib` 实现极简 PNG 解码（8-bit RGB/RGBA、非隔行），断言 favicon / `.brand-seal` / `docs/logo.png` 都是正方形 PNG、左上角透明、墨环（暗像素）≥ 8%、纸底狸面（亮暖像素）≥ 10%、朱砂鼻点在（≥ 2 px）；`docs/logo.png` 须 ≥ 512px 且透明像素 ≥ 15%；ICO 七帧均为 8-bit RGBA PNG 且尺寸与目录项一致；`.brand-seal` 必须是 `<img>` + base64 `data:image/png`，并禁止残留 `yinliSealMask` / `seal-nose` / SVG favicon。TDD：先改断言跑红，再换模板与资源转绿。
- 模板体积因两段 base64（favicon 64px + 印章位 96px）增加约 33 KB，仍为单文件离线自包含；`docs/logo-preview.png` 品牌板按新标重拍。