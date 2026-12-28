# 墨印狸奴不变量进 `scripts/verify-build.js`

`npm run verify` 是仓库唯一的构建闸门，`verifyBrandmark()` 断言 墨印狸奴 自己的不变量：favicon 是 URL 编码的 data URI SVG（静态图标三色 `#27231C` / `#F3EEE3` / `#B23E2A`，无 `<text>` / 字体依赖 / 外链）；`.brand-seal` 内是内联 `<svg viewBox="0 0 64 64">`，含 `<mask id="yinliSealMask">`、`fill="currentColor"` 且 `mask="url(#yinliSealMask)"` 的墨块与 `.seal-nose` 路径，不再出现「墨」字；`.brand-seal` 样式不依赖字体，且有 `.brand-seal .seal-nose{fill:var(--accent)}`；`docs/logo.svg` 无文本/字体/外链且含三色，`docs/logo-preview.png` 存在；ICO 含 16/32/48/256 四帧、每帧 PNG 且真实像素与目录项一致。TDD：先改断言跑红，再换模板与 ICO 转绿。

**Considered Options**：继续断言 墨滴猫首 的 `evenodd` 单路径（与 墨印狸奴 的 mask 结构冲突，必红）；缩水成只查「favicon 存在 + ICO 四帧」（失去回归保护）。

**Consequences**：旧 Emblem（`<span class="brand-seal">墨</span>` 与 `<text>` favicon）与 墨滴猫首（无 mask）都会触发失败——这正是要的回归保护。