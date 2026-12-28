# 改名：墨读 / Modu → 墨印狸奴 / Yinli

产品显示名从「墨读」改为中文四字 **墨印狸奴**，拉丁 handle 从 `Modu` 改为 **`Yinli`**（README 标题、页面 `<title>` 与品牌板写作「墨印狸奴 · Yinli Markdown Reader」）；包名改为 `yinli-markdown-reader`；图形标不动（仍是 **墨印狸奴** 印章标）。命名依据：`墨读 / Modu` 与「默读」同音、撞 `module` / 魔都，npm `modu` 已被占用；同轮候选预检里，`朱墨`（Zhumo）撞同品类 App「朱墨PDF编辑器」、`墨印`（Moyin）在 09 类已被注册、`猫印` / `墨猫` 已有同名公司，`印狸`（Yinli，臆造词、npm 空闲、无同类产品）、`狸奴`（Linu）与 `衔蝉`（Xianchan）相对干净。用户拍板：中文用品牌板原名「墨印狸奴」，拉丁 handle 用「Yinli」，显示名、包名、拉丁 handle 与存储键一起换。

**Considered Options**：① 保留 墨读 / Modu；② 印狸 / Yinli（主推候选，臆造词最好保护，但与品牌板原名不同源）；③ 狸奴 / Linu（拉丁一眼像 Linux）；④ 衔蝉 / Xianchan（拉丁 8 字母偏长）；⑤ 朱墨 / Zhumo（同品类已有同名 App）；⑥ 只换显示名、保留 `modu.*` 存储键（用户选一起换，因此加只读迁移）。

**Consequences**：
- 显示名 `墨印狸奴`；拉丁 handle `Yinli`；包名 `yinli-markdown-reader`；SVG `<mask id="yinliSealMask">`；CI 产物 `yinli-windows-release` 与 `yinli-markdown-reader-windows-v*.zip`；Windows 应用名「墨印狸奴 Markdown 阅读器」、右键菜单「用墨印狸奴打开 Markdown」、桌面快捷方式「墨印狸奴 Markdown 阅读器.lnk」（`register.ps1` 顺手删除旧「墨读 Markdown 阅读器.lnk」）。
- `localStorage` 键改为 `yinli.prefs.v1` / `yinli.recent.v2` / `yinli.recent.v1` / `yinli.progress.v1`；`modu.prefs.v1` / `modu.recent.v2` / `modu.recent.v1` / `modu.progress.v1` 只作为迁移来源被读取，随后写入新键并清除旧键。
- `verifyNaming()` 进入 `npm run verify`：断言 `<title>`、`.brand-name`（墨印狸奴）/ `.brand-sub`（Yinli · Markdown 阅读器）、`yinli.*` 键与 `modu.*` 迁移读取、`package.json name`、`docs/logo.svg` 的 `aria-label`，并断言构建产物不再含「墨读」。
- 顶栏 4 字在 ≤560px 缩小字号与字距，避免 390px 视口下与主题色块、按钮争位。
- 文档里的 GitHub 链接按 `yinli-markdown-reader` 指向；仓库改名后旧链接由 GitHub 重定向。