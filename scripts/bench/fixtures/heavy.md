# 重型文档基线（约 90KB，含公式与 mermaid）

> 用于测量含图表的文档。

## 第 1 节 · 主题 1：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 1 | 37 | 表格用于触发布局与样式计算 |
| 代码 1 | 11 | 高亮路径 |

```js
function demo1(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 1 节结束

## 第 2 节 · 主题 2：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 2 | 74 | 表格用于触发布局与样式计算 |
| 代码 2 | 22 | 高亮路径 |

```js
function demo2(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 2 节结束

## 第 3 节 · 主题 3：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 3 | 111 | 表格用于触发布局与样式计算 |
| 代码 3 | 33 | 高亮路径 |

```js
function demo3(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 3 节结束

行内公式 $\alpha_i$ 与 $\beta_i$ 以及分式 $\frac{x^2 + y^2}{r^2}$。

$$
\int_0^3 x^2 \, dx = \frac{3^3}{3}
$$

## 第 4 节 · 主题 4：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 4 | 148 | 表格用于触发布局与样式计算 |
| 代码 4 | 44 | 高亮路径 |

```js
function demo4(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 4 节结束

```mermaid
graph TD
  A4[打开 .md] --> B4[注入模板]
  B4 --> C4[浏览器渲染]
  C4 --> D4[正文可读]
```

## 第 5 节 · 主题 5：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 5 | 185 | 表格用于触发布局与样式计算 |
| 代码 5 | 55 | 高亮路径 |

```js
function demo5(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 5 节结束

## 第 6 节 · 主题 6：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 6 | 222 | 表格用于触发布局与样式计算 |
| 代码 6 | 66 | 高亮路径 |

```js
function demo6(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 6 节结束

行内公式 $\alpha_i$ 与 $\beta_i$ 以及分式 $\frac{x^2 + y^2}{r^2}$。

$$
\int_0^6 x^2 \, dx = \frac{6^3}{3}
$$

## 第 7 节 · 主题 7：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 7 | 259 | 表格用于触发布局与样式计算 |
| 代码 7 | 77 | 高亮路径 |

```js
function demo7(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 7 节结束

## 第 8 节 · 主题 8：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 8 | 296 | 表格用于触发布局与样式计算 |
| 代码 8 | 88 | 高亮路径 |

```js
function demo8(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 8 节结束

## 第 9 节 · 主题 9：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 9 | 333 | 表格用于触发布局与样式计算 |
| 代码 9 | 99 | 高亮路径 |

```js
function demo9(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 9 节结束

行内公式 $\alpha_i$ 与 $\beta_i$ 以及分式 $\frac{x^2 + y^2}{r^2}$。

$$
\int_0^9 x^2 \, dx = \frac{9^3}{3}
$$

## 第 10 节 · 主题 10：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 10 | 370 | 表格用于触发布局与样式计算 |
| 代码 10 | 110 | 高亮路径 |

```js
function demo10(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 10 节结束

## 第 11 节 · 主题 11：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 11 | 407 | 表格用于触发布局与样式计算 |
| 代码 11 | 121 | 高亮路径 |

```js
function demo11(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 11 节结束

## 第 12 节 · 主题 12：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 12 | 444 | 表格用于触发布局与样式计算 |
| 代码 12 | 132 | 高亮路径 |

```js
function demo12(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 12 节结束

行内公式 $\alpha_i$ 与 $\beta_i$ 以及分式 $\frac{x^2 + y^2}{r^2}$。

$$
\int_0^12 x^2 \, dx = \frac{12^3}{3}
$$

## 第 13 节 · 主题 13：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 13 | 481 | 表格用于触发布局与样式计算 |
| 代码 13 | 143 | 高亮路径 |

```js
function demo13(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 13 节结束

```mermaid
graph TD
  A13[打开 .md] --> B13[注入模板]
  B13 --> C13[浏览器渲染]
  C13 --> D13[正文可读]
```

## 第 14 节 · 主题 14：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 14 | 518 | 表格用于触发布局与样式计算 |
| 代码 14 | 154 | 高亮路径 |

```js
function demo14(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 14 节结束

## 第 15 节 · 主题 15：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 15 | 555 | 表格用于触发布局与样式计算 |
| 代码 15 | 165 | 高亮路径 |

```js
function demo15(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 15 节结束

行内公式 $\alpha_i$ 与 $\beta_i$ 以及分式 $\frac{x^2 + y^2}{r^2}$。

$$
\int_0^15 x^2 \, dx = \frac{15^3}{3}
$$

## 第 16 节 · 主题 16：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 16 | 592 | 表格用于触发布局与样式计算 |
| 代码 16 | 176 | 高亮路径 |

```js
function demo16(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 16 节结束

## 第 17 节 · 主题 17：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 17 | 629 | 表格用于触发布局与样式计算 |
| 代码 17 | 187 | 高亮路径 |

```js
function demo17(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 17 节结束

## 第 18 节 · 主题 18：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 18 | 666 | 表格用于触发布局与样式计算 |
| 代码 18 | 198 | 高亮路径 |

```js
function demo18(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 18 节结束

行内公式 $\alpha_i$ 与 $\beta_i$ 以及分式 $\frac{x^2 + y^2}{r^2}$。

$$
\int_0^18 x^2 \, dx = \frac{18^3}{3}
$$

## 第 19 节 · 主题 19：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 19 | 703 | 表格用于触发布局与样式计算 |
| 代码 19 | 209 | 高亮路径 |

```js
function demo19(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 19 节结束

## 第 20 节 · 主题 20：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 20 | 740 | 表格用于触发布局与样式计算 |
| 代码 20 | 220 | 高亮路径 |

```js
function demo20(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 20 节结束

## 第 21 节 · 主题 21：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 21 | 777 | 表格用于触发布局与样式计算 |
| 代码 21 | 231 | 高亮路径 |

```js
function demo21(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 21 节结束

行内公式 $\alpha_i$ 与 $\beta_i$ 以及分式 $\frac{x^2 + y^2}{r^2}$。

$$
\int_0^21 x^2 \, dx = \frac{21^3}{3}
$$

## 第 22 节 · 主题 22：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 22 | 814 | 表格用于触发布局与样式计算 |
| 代码 22 | 242 | 高亮路径 |

```js
function demo22(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 22 节结束

```mermaid
graph TD
  A22[打开 .md] --> B22[注入模板]
  B22 --> C22[浏览器渲染]
  C22 --> D22[正文可读]
```

## 第 23 节 · 主题 23：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 23 | 851 | 表格用于触发布局与样式计算 |
| 代码 23 | 253 | 高亮路径 |

```js
function demo23(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 23 节结束

## 第 24 节 · 主题 24：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 24 | 888 | 表格用于触发布局与样式计算 |
| 代码 24 | 264 | 高亮路径 |

```js
function demo24(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 24 节结束

行内公式 $\alpha_i$ 与 $\beta_i$ 以及分式 $\frac{x^2 + y^2}{r^2}$。

$$
\int_0^24 x^2 \, dx = \frac{24^3}{3}
$$

## 第 25 节 · 主题 25：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 25 | 925 | 表格用于触发布局与样式计算 |
| 代码 25 | 275 | 高亮路径 |

```js
function demo25(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 25 节结束

## 第 26 节 · 主题 26：本地阅读与排版

这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。这是一段用于基线测量的固定正文，讨论 **Markdown 渲染**、`inline code` 与[相对链接](#top)的处理。

| 项目 | 数值 | 说明 |
| --- | ---: | --- |
| 段落 26 | 962 | 表格用于触发布局与样式计算 |
| 代码 26 | 286 | 高亮路径 |

```js
function demo26(items) {
  return items.filter(Boolean).map((x, idx) => `${idx}: ${x}`).join("\n");
}
```

- 列表项 A：离线优先
- 列表项 B：单文件自包含
- 列表项 C：第 26 节结束
