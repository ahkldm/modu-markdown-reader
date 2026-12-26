# Issue 跟踪器：本地 Markdown

本仓库的 issue 和 spec 以 `.scratch/` 下的 markdown 文件存在。

## 约定

- 每个功能一个目录：`.scratch/<feature-slug>/`
- spec 是 `.scratch/<feature-slug>/spec.md`
- 实现 issue 每张工单一个文件：`.scratch/<feature-slug>/issues/<NN>-<slug>.md`，从 `01` 编号，绝不用一个合并的 tickets 文件
- triage 状态记成每个 issue 文件顶部附近的 `Status:` 行（角色字符串见 `triage-labels.md`）
- 评论和对话历史追加到文件底部的 `## Comments` 标题下

## 当技能说“发布到 issue 跟踪器”

在 `.scratch/<feature-slug>/` 下创建新文件（需要就创建目录）。

## 当技能说“获取相关工单”

读所引用路径的文件。用户通常会直接给出路径或 issue 编号。