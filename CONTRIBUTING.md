# 参与贡献 / Contributing

感谢愿意改进「墨印狸奴」！请先阅读以下约定，保持项目“离线、单文件、可复现”的核心约束。

## 开发环境

- Node.js ≥ 20（仅构建不需要安装任何 npm 依赖）
- PowerShell 5.1+（Windows 脚本与清理/打包脚本）
- 运行测试：`npm install`，然后 `npx playwright install chromium firefox webkit`
- 支持 Windows 10/11、macOS、Linux 用于构建与浏览器测试（Windows 文件关联仅 Windows）

## 本地流程

```powershell
node build/build.js      # 构建 dist/viewer.html
npm run verify           # 可复现构建 + 离线约束 + DOMPurify 内联检查
npm test                 # Playwright：Chromium / Firefox / WebKit（Windows 额外测试启动器）
```

改动构建源后请确保：

1. `build/` 只包含规范闭包：`build.js`、`template.html`、6 个 vendored 依赖文件（`marked.min.js`、`highlight.min.js`、`katex.min.js`、`katex.min.css`、`purify.min.js`、`mermaid.min.js`）与 20 个 KaTeX woff2 字体。不要提交备份、截图、报告或临时脚本到 `build/`。
2. 不引入运行时外部请求：不要新增外部 `<script src>`、`<link rel="stylesheet" href="http...">`、CDN 回退或在线字体。
3. 新增或升级 vendored 依赖时：
   - 固定上游版本，从官方发布渠道获取文件；
   - 更新 `THIRD_PARTY_NOTICES.md` 的版本、版权与完整许可证文本；
   - 同步更新 `build/build.js` 与 `scripts/clean.ps1` 的闭包清单；
   - 若许可不是 MIT/BSD-3-Clause/Apache-2.0/OFL 等宽松或文件级兼容许可，请先在 Issue 中讨论。
4. 涉及渲染安全（消毒、Mermaid、KaTeX、链接/图片处理）的改动必须补充或更新 `tests/smoke.spec.js` 中的回归用例。
5. 不要在仓库、脚本、文档或测试夹具中写入个人路径、真实姓名、邮箱、令牌或本机缓存截图。
6. 不要提交 `dist/`、`node_modules/`、`test-results/`、`playwright-report/` 等生成物。
7. `windows/` 与 `scripts/` 下的 PowerShell 脚本必须为 **UTF-8 BOM + CRLF**（PowerShell 5.1 解析中文与 `.gitattributes` 约定）；`npm run verify` 会强制校验。CI 的 `windows-build` 会用系统 Edge 运行 Chromium Playwright 项目，其中包含 Windows PowerShell 5.1 启动器冒烟。

## 提交与 PR

- 提交信息建议使用 Conventional Commits 风格，例如 `fix(security): strip data attributes`、`docs: update browser matrix`。
- 一个 PR 尽量聚焦一个主题；说明改动动机、验证命令与结果（跨浏览器差异请注明）。
- 界面文案默认中文；代码注释可使用中文或英文。
- 提交 PR 即表示你同意以 MIT 许可证贡献你的改动，并确认改动为原创或已注明来源与许可。

## 报告问题

- 功能缺陷 / 建议：使用 Issue 模板。
- 安全问题：请勿公开提交 Issue，按 [SECURITY.md](SECURITY.md) 私下报告。
- 行为准则问题：见 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

## 发布新版本

1. 更新 `package.json` 的 `version` 与 `CHANGELOG.md`。
2. 运行 `npm run verify` 与 `npm test`，确认可复现 SHA-256 与跨浏览器冒烟通过。
3. 提交并打标签：`git tag -a vX.Y.Z -m "vX.Y.Z"`，推送分支与标签。标签 `v*` 会触发 GitHub Actions：Windows 作业自动构建、校验、打包并上传 `viewer.html`、`yinli-markdown-reader-windows-vX.Y.Z.zip`、`SHA256SUMS.txt`；`release` 作业在 CI 通过后用这些资产创建 GitHub Release。
4. 如需本地产出发布资产（例如离线发布或检查 zip 内容），运行 `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/package-release.ps1`，产物在 `dist/`。