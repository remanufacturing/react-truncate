# 常见问题

使用过程中常见的问题与处理说明。

Source: https://truncate.js.org/zh/guides/faq/

## 只有容器宽度变化（窗口尺寸没变）时，组件会自动更新吗？

从 `v0.7.0` 开始会的。在支持 [ResizeObserver](https://developer.mozilla.org/zh-CN/docs/Web/API/ResizeObserver) 的浏览器里，组件会自动监听父容器尺寸变化，包括侧边栏拖拽缩放、容器从隐藏变为可见等场景；在不支持的环境中仍会回退到 `window.resize` 事件。

以前为了解决类似问题（如 [#18](https://github.com/remanufacturing/react-truncate/issues/18)），常见做法是在容器缩放时手动改 `key` 强制重挂载。升级到 `v0.7.0` 之后不需要再这么做了，保持组件实例不变也能让 `<ShowMore />` 在缩放时保留当前的展开/收起状态。

## Web 字体加载完成后，截断位置会重新计算吗？

从 `v0.7.0` 开始会自动重算。即使容器宽度没有变化，字体加载完成后组件也会根据新的字形重新测量文本宽度；CSS `text-transform` 以及 Canvas 不可用时的降级测量也已在内部处理好，不需要额外配置。

## 中文或中英文混排还需要传 `separator=""` 吗？

从 `v0.7.0` 开始一般不需要了。默认已经支持中文等 CJK 语言的原生换行规则，也会识别 CSS 的 `word-break: break-all` 样式。如果业务有特殊的分词要求，依然可以传入自定义的 `separator`。

## 这几个组件和常用选项该怎么选？

* 需要 “展开 / 收起” 交互时，直接用 `<ShowMore />`。
* 需要保留首尾、只省略中间内容（如文件路径、地址）时，用 `<MiddleTruncate />`。
* 需要自定义省略节点或自行封装交互时，用基础组件 `<Truncate />`。
* 英文等内容希望在最后一行保留完整单词时，给 `<Truncate />` 或 `<ShowMore />` 加上 `truncateAt="word"`（`v0.7.0+`）；默认按字符截断会尽量多保留文本。
* 展示标签、头像、按钮组等不能被拆成半个的独立子项时，用 `<TruncateGroup />`（`v0.7.0+`）。
