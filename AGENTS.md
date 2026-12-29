# 墨印狸奴 · Yinli Markdown Reader — Agent 指南

## Agent skills

### Issue tracker

Issue 与 spec 以本地 markdown 文件保存在 `.scratch/<feature-slug>/`（不进 git）。See `docs/agents/issue-tracker.md`.

### Triage labels

五个规范 triage 角色，标签字符串即角色名（`needs-triage` / `needs-info` / `ready-for-agent` / `ready-for-human` / `wontfix`）。See `docs/agents/triage-labels.md`.

### Domain docs

单上下文（single-context）：仓库根 `GLOSSARY.md` + `docs/adr/`。See `docs/agents/domain.md`.

### Performance

改启动器缓存/注入、首屏脚本或渲染性能前，先读 `docs/adr/0007`（缓存复用、Mermaid 延迟注入、启动预算）与 `scripts/bench/README.md`（交替 A/B 基准与判读口径）；守卫在 `scripts/verify-build.js`（`verifyStartupBudget`、`verifyPowerShellScripts`）与 `tests/smoke.spec.js`。