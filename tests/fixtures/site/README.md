---
title: 安全与功能回归
author: Yinli Tests
tags: [markdown, xss, katex]
---

# 功能回归：中文标题与安全

## 目录与公式

行内公式 $E = mc^2$，块级公式：

$$
\int_0^1 x^2 \, dx = \frac{1}{3}
$$

## 相对图片

![像素测试图](images/pixel.png)

## Mermaid 图

```mermaid
flowchart LR
  A[Markdown] --> B[marked]
  B --> C[消毒]
  C --> D[阅读视图]
```

## 代码与表格

```js
function greet(name) {
  return `你好，${name}`;
}
```

| 项目 | 状态 |
| --- | --- |
| GFM 表格 | 通过 |
| 任务清单 | 通过 |

- [x] 已完成
- [ ] 待办

<details>
<summary>折叠块</summary>
展开内容 <kbd>Ctrl</kbd>
</details>

## 相对文档链接

[跳转到指南](guide.md)

## XSS 攻击载荷

<script>window.__xss = 'script-tag';</script>

<img src="x" onerror="window.__xss = 'img-onerror'">

<a href="javascript:alert(1)" onclick="window.__xss='raw-click'">恶意链接</a>

<iframe src="https://example.com/evil"></iframe>

<svg onload="window.__xss='svg-onload'"><circle r="10"></circle></svg>

<div style="position:fixed;inset:0;background:red" onclick="window.__xss='click'">样式与事件应被移除</div>