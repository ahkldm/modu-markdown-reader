# 性能基准工具（交替 A/B）

启动与页面渲染性能改动的可复现对比工具。背景决策见 [`docs/adr/0007`](../../docs/adr/0007-startup-performance-cache-and-lazy-mermaid.md)；启动守卫在 `scripts/verify-build.js`（`verifyStartupBudget`）与 `tests/smoke.spec.js`。

## 何时用

- 改了 `windows/mdview.ps1` 的缓存/注入/打开路径 → 用 `ab-launcher.js`。
- 改了 `build/template.html` 的首屏脚本、样式、渲染逻辑 → 先 `node build/build.js`，再用 `ab-page.js`。
- 改动前先登记目标/守卫门槛（例如「某文档 `contentReady` 中位改善 ≥ 80ms」「体积不得增加」），再采样；不要先看结果再定门槛。

## 方法（固定口径）

- **同周期交替 A/B**：每对样本按 `AB` / `BA` 交替运行 baseline 与候选，抵消系统负载漂移；不要把不同时间窗口的绝对耗时直接对比（Windows PowerShell 裸进程启动可在 340–550ms 间波动）。
- **配对差值**：`diff = baseline − candidate`，正数表示候选更快。报告 `n / min / p50 / max`，原始逐对样本保存在 JSON 中。
- **判定强度**：脚本不做区间估计；只有方向在配对上一致、幅度明显大于观测噪声且跨过预登记门槛才可判为改善（标注为定性改善）；任一守卫超预算即回退或拆分机制。
- **隔离**：启动器冷启动每个样本用全新 `LOCALAPPDATA`，热启动共用已填充缓存的 `LOCALAPPDATA`；页面每个样本新启浏览器进程，固定视口 1440×960。
- **结果目录**：默认写入 `.scratch/bench/`（已被 `.gitignore` 忽略），不要提交原始 JSON 或生成页面。

## 前置

- Node.js ≥ 20；`npm install`（页面基准使用 `@playwright/test` 的 Chromium）。
- 启动器基准仅 Windows，调用 `powershell.exe`（Windows PowerShell 5.1）。
- 页面基准需要 Chromium/Edge（依赖 CDP 指标）：Windows 默认 `--channel msedge`；其他平台设置 `--channel chromium` 或先 `npx playwright install chromium`，也可用环境变量 `PLAYWRIGHT_CHANNEL` 指定。

## 1. 启动器交替 A/B

```powershell
# 把旧启动器放到与它匹配的布局里（示例：旧仓库版需要 <baseline>/windows/mdview.ps1 与 <baseline>/dist/viewer.html）
node scripts/bench/ab-launcher.js `
  --baseline .scratch/bench/baseline/windows/mdview.ps1 `
  --candidate windows/mdview.ps1 `
  --samples 10 --warm-samples 6 --warm-doc medium --label launcher-ab
```

- 两侧启动器各自按自身代码查找 `viewer.html`：发布包布局为同目录 `viewer.html`；源码仓库布局为 `../dist/viewer.html`。
- 默认 fixtures：`small`、`readme-real`、`medium`、`heavy`、`gbk`；可用 `--docs` 选择子集或用 `--fixtures <目录>` 换文档目录。
- 输出 `<out-dir>/launcher-<label>.json`，含每个文档冷启动 `A/B/improvement/pairs`、热启动 `warm`，以及最后一对 A/B 输出缓存页的 `equivalence`（sha256 与字节数）。
- 常用参数：`--samples 10`（冷启动每文档配对数）、`--warm-samples 6`（热启动配对数，0 关闭）、`--warm-doc medium`、`--label`、`--out-dir`。

## 2. 页面交替 A/B

```powershell
node build/build.js
node scripts/bench/ab-page.js `
  --baseline .scratch/bench/old-viewer.html `
  --candidate dist/viewer.html `
  --samples 6 --label page-ab
```

- 脚本用与 `mdview.ps1` 相同的 5 个占位符（`__DOC_B64__` 等）把两侧 `viewer.html` 注入为临时缓存页（临时目录跑完即删），不需要预先准备生成页。
- 每个文档每侧每样本新启 headless 浏览器，记录 `contentReadyMs`、`mermaidDoneMs`、长任务、`ScriptDuration` / `TaskDuration`、JS heap、Mermaid svg/error 数。
- 含 `mermaid` 代码块的文档会等待图表完成，并在 `svg=0` 或 `mermaid-error>0` 时直接报错，避免把图表回归误测成性能提升。
- 输出 `<out-dir>/page-<label>.json`，含每个文档的 `summary`（`A/B/improvement` 的 `n/min/p50/max`）与逐对 `pairs`。
- 常用参数：`--samples 6`、`--docs`、`--fixtures`、`--channel`、`--label`、`--out-dir`。

## fixtures

`fixtures/` 是固定文档集，避免 README 等源文件改动导致历史对比漂移：

| 文件 | 用途 |
| --- | --- |
| `small.md` | 143 B 纯文本短文 |
| `readme-real.md` | 约 12.5 KB 典型项目 README（相对图片在临时目录不可解析，两侧一致） |
| `medium.md` | 约 13 KB 混排，含 KaTeX 公式与多段代码 |
| `heavy.md` | 约 22 KB，含公式与 3 个 Mermaid 图 |
| `gbk.md` | 90 B，GB18030 编码回退 |

## 与守卫的关系

- `scripts/verify-build.js` 的 `verifyStartupBudget()` 是静态/体积守卫：Mermaid 必须是不执行的文本载体、首屏无可执行 Mermaid 脚本、`viewer.html` ≤ `VIEWER_BASE_BYTES`（升级依赖撑大体积时需评估并更新预算）；`verifyPowerShellScripts()` 校验所有 `.ps1` 为 UTF-8 BOM + CRLF。
- `tests/smoke.spec.js` 是确定性语义守卫：Mermaid 惰性加载、启动器缓存命中复用/清理、发布包布局等。
- 本目录的基准脚本用于采集噪声敏感的耗时数字；不要把耗时阈值写进自动化测试（机器负载波动会造成假红）。