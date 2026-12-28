# 墨印狸奴：墨印 + `<mask>` 负形猫首（内联 SVG）

产品「墨印狸奴 · Yinli Markdown Reader」的品牌标定为 **墨印狸奴**：64×64 网格的圆角 **墨印**（x/y 4.6、边长 54.8、r 13.5）里用 `<mask id="yinliSealMask">` 镂空出 **猫首**，再用 `currentColor` 画回 **狸花记号**（额纹 M、两颊斑纹、杏仁眼），**朱砂鼻点** 单独一条 `<path class="seal-nose">` 跟随 `--accent`。选它是因为用户从另一会话的原型（`wip/moyin-linu`）里拍板了这一版：墨底留白、三主题随底色自动反转，无需两套图。

**Considered Options**：① 上一轮的 **墨滴猫首**（单一 `evenodd` 复合路径、无 mask、16px 简化标；用户改选墨印狸奴，已弃）；② 更早的 `<text>墨</text>` 印章（依赖字体，已弃）；③ 静态图标也用 mask（favicon 只需一份 `docs/logo.svg` 的显式三色，无必要）。

**Consequences**：模板内联标由多条 `<path>` + 一个 `<mask>` 组成，不再能用「单一路径 `evenodd`」断言守护；`scripts/verify-build.js` 的 `verifyBrandmark()` 改为断言 mask / `currentColor` / `.seal-nose`（见 ADR-0004）。