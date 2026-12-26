# 安全策略 / Security Policy

## 支持的版本

| 版本 | 安全更新 |
| --- | --- |
| 1.0.x | ✅ |
| < 1.0 | ❌ |

## 报告漏洞

请**不要**通过公开 Issue 报告安全问题。请使用 GitHub 仓库的 **Security → Report a vulnerability**（私密漏洞报告）提交，并尽量包含：

- 受影响的版本与构建产物 SHA-256（`dist/SHA256SUMS.txt` 或 Release 中的 `SHA256SUMS.txt`）；
- 复现所需的最小 Markdown / 文件夹结构（可去除敏感内容）；
- 实际影响（例如：脚本执行、任意文件读取、外泄本地内容、拒绝服务）与浏览器/系统环境；
- 若可能，附修复建议。

维护者会在收到报告后尽快确认，并在修复发布后致谢（如你愿意）。

## 范围

在范围内：

- 通过恶意 Markdown / Front Matter / 代码块 / 相对链接 / 图片路径绕过消毒，在 `viewer.html` 中执行脚本或注入事件处理器；
- 通过 Mermaid 配置或标签注入脚本，或在 `securityLevel: 'strict'` 下绕过限制；
- Windows 启动器（`mdview.ps1`）的参数注入、路径处理导致执行任意代码或越权写入；
- 构建产物意外引入运行时外部请求或泄露本地路径/用户数据；
- 可复现构建校验失效（同一提交生成不同 SHA-256）。

不在范围内：

- 文档作者主动写入的远程图片 URL 被浏览器正常加载（这是 Markdown 内容行为；程序自身不发起请求）；
- 用户点击正文外部链接后在浏览器中打开第三方页面；
- 浏览器自身 0-day、操作系统级恶意软件、已被入侵的本机账户；
- 物理接触设备后修改 `%LOCALAPPDATA%` 缓存或 `HKCU` 注册表；
- 仅影响第三方依赖且上游已修复的问题（欢迎告知，我们会评估升级）。

## 设计基线

- **离线优先**：运行时无外部脚本、样式、字体或 CDN；`build.js` 与 `verify-build.js` 会阻止已知外部资源回流。
- **HTML 消毒**：`marked` 输出先经 DOMPurify（白名单标签/属性/URL 协议、关闭 `data-*`/`aria-*`、禁止内联样式），再经严格白名单 DOM 清洗；`<script>`、`<iframe>`、SVG、MathML、表单控件与事件属性均被移除（任务清单复选框除外，且强制 `disabled`）。
- **第三方渲染**：Mermaid 使用 `securityLevel: 'strict'`；KaTeX 固定 `trust: false`；链接统一加 `noopener noreferrer`。
- **本地数据**：无遥测、无账号、无网络同步；最近阅读与偏好保存在 `localStorage`；Windows 启动器缓存位于 `%LOCALAPPDATA%\MarkdownViewer\cache`，最多 60 份，可用 `scripts/clean.ps1 -Cache` 清理。

## 发布校验

每个 Release 附带 `SHA256SUMS.txt`。验证方式（PowerShell）：

```powershell
Get-FileHash .\viewer.html -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
```

源码构建可使用 `npm run verify` 复现同一 SHA-256。