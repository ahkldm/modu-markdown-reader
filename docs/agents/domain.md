# 领域文档（Domain Docs）

工程技能在探索代码库时应如何消费本仓库的领域文档。

## 探索之前，先读这些

- 仓库根目录的 **`GLOSSARY.md`**，或
- 仓库根目录的 **`GLOSSARY-MAP.md`**（如果存在）：它指向每个上下文一个 `GLOSSARY.md`。读与主题相关的每一个。
- **`docs/adr/`**：读涉及你即将工作的区域的 ADR。多上下文仓库里还要查 `src/<context>/docs/adr/` 里的上下文级决策。

如果这些文件里有不存在的，**默默继续**。别指出它们缺失；别建议预先创建它们。`/domain-modeling` 技能（经由 `/grill-with-docs` 和 `/improve-codebase-architecture` 到达）会在术语或决策真正定下来时按需创建它们。

## 文件结构

单上下文仓库（本仓库）：

```
/
├── GLOSSARY.md
├── docs/adr/
│   ├── 0001-event-sourced-orders.md
│   └── 0002-postgres-for-write-model.md
└── build/ · scripts/ · tests/ · windows/
```

## 使用词汇表的词汇

当你的输出命名一个领域概念（在 issue 标题、重构提议、假设、测试名里），使用 `GLOSSARY.md` 中定义的术语。不要漂向词汇表明确回避的同义词。

如果你需要的概念还不在词汇表里，那是一个信号：要么你在发明项目不用的语言（重新考虑），要么存在真实的缺口（记下来交给 `/domain-modeling`）。

## 标出 ADR 冲突

如果你的输出与现有 ADR 矛盾，明确摆出来，而不是默默覆盖：

> _与 ADR-0007（事件溯源订单）冲突，但值得重开，因为……_