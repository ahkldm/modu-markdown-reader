# 启动性能：启动器缓存命中复用 + Mermaid 延迟注入

Windows 双击 `.md` 的打开耗时由两段叠加：启动器每次都读取 3.5 MB `viewer.html`、做 5 次整串替换并原地覆盖输出（实测约 9–10 秒，即使缓存已存在）；页面落地/开文档时又把 2.57 MB Mermaid 作为首屏可执行脚本同步 eval（实测 `contentReady` 约 +196–219ms）。用户要求「再优化下启动响应速度，打开 `.md` 文件会有点慢」，拍板 **C1 + C2 全做**，并确认测试接缝为 `scripts/verify-build.js` 与 `tests/smoke.spec.js`。

## 决定

**C1 · Windows 启动器（`windows/mdview.ps1`）**

- 缓存键不变：`文档完整路径 | 文档 mtime ticks | viewer.html mtime ticks` 的 SHA-1 前 10 位，文件放在 `%LOCALAPPDATA%\MarkdownViewer\cache`（发布包与源码仓库两种模板布局都保留）。
- **缓存命中**（目标 `.html` 存在且长度 > 0）时直接复用并打开，跳过模板读取、Base64 注入、5 次整串替换与写盘；未命中才生成。
- 未命中写入同目录临时文件 `<out>.<pid>.tmp` 后原子 `Move`；若并发进程已写好非空目标则复用并删 tmp，若目标为空则删后重试 `Move`（重试仍冲突且已有非空产物时同样复用）。
- 热路径改为纯 .NET：`[IO.Path]` / `[IO.File]` / `[IO.FileInfo]` / `Directory.GetFiles()` / `[type]::new()` / `[Diagnostics.Process]::Start()`；避免 PowerShell 5.1 首次加载 `New-Object`、`Sort-Object`、`Split-Path`、`Join-Path`、`Start-Process` 等命令带来的 ~120–180ms 初始化开销。
- 清理缓存仅当 `.html` 文件总数 > 60 时进入 `Sort-Object` 分支：保留当前文档并删到总数 60 份（按 mtime 删最旧的其余文件）。
- 行为契约不变：无模板 exit 2；无/无效文档 exit 1；`-NoOpen` 输出缓存页（无参时输出 `viewer.html`）路径；注入仍按原始字节 Base64 与 `file://` 基准 URL。

**C2 · Mermaid 延迟执行（`build/template.html`）**

- 内联 Mermaid 改为不可执行文本载体：`<script type="text/plain" id="mermaidLib">/*__MERMAID_JS__*/</script>`，首屏不再解析/执行这 2.57 MB。
- `loadMermaid()` 仅在文档出现 Mermaid 图表块时调用：把 `#mermaidLib` 的 `textContent` 写入新建 `<script>` 并 `appendChild` 到 `<head>`；同步检查 `window.mermaid` 后 resolve / reject；用 `mermaidLoad` 记忆 Promise（注入后若未得到 `window.mermaid` 则重置为 `null` 并 reject，允许下次重试）。
- 为满足体积守卫，裁剪模板中不承载语义的 HTML 分区注释（保留一条精简依赖声明）。

## 实测（交替 A/B，配对抵消本机负载漂移）

- **启动器（生产实现 `raw/ab-production.json`，6 组热启动 + 5 文档冷启动）**：热启动 `medium.md` 中位 **9931.1ms → 482.6ms**（6/6 对改善，中位改善 +9448.5ms，T0 达标）；冷启动五文档配对中位改善 +52–73ms（候选 540–553ms vs 基线 591–598ms），**未达**预登记 T1 120ms（系统偶发 1–5s 尾延迟；脚本内部热路径约 45ms / 冷约 125ms），但无退化且全部输出 sha256 与基线一致。
- **页面（生产实现 `raw/page-ab-final-ab.json`，6 组）**：`readme-real` `contentReady` 中位 **571.8ms → 389.9ms**（+180.8ms，6/6 对改善，T2 达标）；`medium` **447.4ms → 296.1ms**（+155.6ms，6/6，T3 达标）；`gbk` +206ms、`small` +166.4ms（均 6/6）；`heavy` 中位 +29.4ms（5/6 为正，单对最小 −10.3ms，属噪声/未退化）；heap 13.9MB → 12.4MB。非 Mermaid 文档落地时 `window.mermaid === undefined`，示例图表仍全部生成 SVG、0 error。
- **体积守卫**：`dist/viewer.html` 3,567,445 B ≤ 基线 `db95f63` 3,567,471 B（−26 B，G5 达标）。

## 守卫与验证

- `scripts/verify-build.js` 新增 `verifyStartupBudget(html)`（`VIEWER_BASE_BYTES = 3567471`）：断言 `#mermaidLib` 存在且 `type="text/plain"`；断言首屏不存在可执行的 Mermaid 初始化脚本（负向前瞻排除 `text/plain` 载体）；断言构建产物字节数不超基线。
- `tests/smoke.spec.js` 新增：Mermaid 惰性加载（落地页、打开非图表 GBK 文档时 `window.mermaid` 未定义；示例文档渲染 SVG 后为 `object`）；启动器缓存复用（80ms 后二次运行路径与 mtime 不变；65 份旧缓存时清到 ≤60 且保留当前文档；改文档后生成不同缓存页）；发布包同目录 `viewer.html` 布局与 `-NoOpen` 注入。
- 交替 A/B 工具与方法沉淀在 `scripts/bench/`（`ab-launcher.js`、`ab-page.js`、`fixtures/`、`README.md`）；`AGENTS.md` 增加性能改动入口指针。`scripts/verify-build.js` 的 `verifyPowerShellScripts()` 校验 `windows/` 与 `scripts/` 下所有 `.ps1` 为 UTF-8 BOM + CRLF；CI `windows-build` 增加 Windows PowerShell 5.1 + 系统 Edge 的 Chromium 冒烟。

## Considered Options

- **只保留 `Test-Path` 判断模板**（`Get-Item`、`Sort-Object` 等仍加载）：原型测得热启动 0.57–0.79s 有效，但冷启动因 cmdlet 初始化反而比基线慢 0–86ms，弃。
- **只在缓存命中时跳过写盘、保留原 cmdlet 清理**：热启动仍要付出首次 `Sort-Object` / `Split-Path` 等 ~150–180ms，弃。
- **禁用或移除 Mermaid**：会让图表文档失去渲染，属于功能回退，弃。
- **把 Mermaid 拆成外部文件懒加载**：浏览器 `file://` 下无法可靠读取同目录脚本且破坏单文件/离线/发布包约束，弃。
- **换成原生可执行启动器（C#/Go）或改写缓存格式**：能进一步压低冷启动进程固定成本，但涉及新构建链、杀软/签名与发布包结构，超出本轮范围，留作后续。

## Consequences

- 缓存契约仍以 `mtime` 判定失效：若外部工具修改 `.md` 却保留原 `mtime`，会复用旧缓存页（与基线一致；可删除 `%LOCALAPPDATA%\MarkdownViewer\cache` 或运行 `scripts/clean.ps1 -Cache`）。
- 冷启动仍主要受 Windows PowerShell 5.1 进程启动固定成本（裸 `powershell.exe -Command exit 0` 在不同时段 340–550ms 波动）与系统尾延迟影响，本轮只做到约 50–70ms 配对改善。
- 升级内联 Mermaid/依赖使体积增长时，需有意识地评估并修改 `VIEWER_BASE_BYTES`，同时保持惰性载体与守卫通过。
- 启动器热路径新增的脚本逻辑不改变退出码与错误文案；相关测试均以 `scripts/verify-build.js` 与 `tests/smoke.spec.js` 为准。