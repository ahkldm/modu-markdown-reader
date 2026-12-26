# 墨印狸奴只有一个矢量尺寸；ICO 出 7 帧（含 16/32/48/256）

**墨印狸奴** 不拆「主标 + 16px 简化标」两套图：同一份 64×64 矢量按需光栅化——32×32 **印章位** 内联 SVG、favicon data URI、`windows/markdown-viewer.ico` 的 7 帧（16 / 24 / 32 / 48 / 64 / 128 / 256，PNG-in-ICO）。`docs/logo.svg` 是静态图标母版，`docs/logo-preview.png` 品牌板给出主标解构、96→16px 尺寸阶梯与剪影、三种纸色。

**Considered Options**：上一轮的「主标 + 16px 简化标」双尺寸（用户改选墨印狸奴，已弃）；只出 16/32/48/256 四帧（另一会话的 ICO 已出 16→256 共 7 帧，保留它，覆盖原四档）。

**Consequences**：`scripts/verify-build.js` 断言 ICO 必须含 16/32/48/256 四帧且每帧 PNG 真实像素与目录项吻合（允许更多帧）；改形只需重出 favicon data URI 与 ICO。