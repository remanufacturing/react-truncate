# 实现原理

了解 `@re-dev/react-truncate` 各截断路径的测量机制、响应式更新策略与实测性能基线。

Source: https://truncate.js.org/zh/guides/how-it-works/

不同内容的截断诉求差别很大：纯英文文本可以用 Canvas 在内存中快速算完，中文排版要照顾浏览器原生换行规则，富文本需要保留 DOM 结构，而标签组必须保持每个子项完整。`@re-dev/react-truncate` 会根据当前组件和配置，自动选择对应成本最低的测量路径。

## 测量路径一览

| 路径                | 测量方式                 | 适用场景                              |
| ----------------- | -------------------- | --------------------------------- |
| 默认纯文本             | Canvas `measureText` | 英文等拉丁文本、或传 `separator=""`         |
| CJK / `break-all` | 浏览器 DOM 换行           | 中日韩混排默认路径、`word-break: break-all` |
| `preserveMarkup`  | 内联 DOM 高度二分          | 折叠态需保留链接与行内样式（按需）                 |
| `TruncateGroup`   | 子节点边界框二分             | 标签、头像、按钮等不可拆分项                    |

## 各路径的工作方式

### 默认纯文本

当内容不包含 CJK 字符、未开启 `preserveMarkup` 且样式未使用 `word-break: break-all` 时，`<Truncate />`（以及基于它的 `<ShowMore />`、`<MiddleTruncate />`）会先读取父容器内容宽度和当前元素的字体、字号、字重与 `letter-spacing`，同步到离屏 Canvas 上下文，随后完全在内存中通过 `canvas.measureText()` 计算每一行的截断位置，最后一次性提交渲染。

当遇到 Canvas 无法还原的排版属性（如 `text-transform`、非默认 `word-spacing` / `font-variant`）或运行环境不支持 Canvas 时，组件会自动降级到隐藏的 DOM 测量节点，无需手动切换配置。

### CJK 与 `break-all`

中文、日文、韩文在浏览器中存在原生换行规则和行首行尾标点禁则，仅靠空格分词或逐字宽度相加很难与浏览器实际换行结果完全一致。因此从 `v0.7.0` 开始，在默认 `separator=" "` 下检测到文本包含 CJK 字符，或节点设置了 `word-break: break-all` 时，组件会转入 `browser-text` 路径，借助浏览器真实排版结果确定截断位置。

如果你的业务是超长中文列表、对性能要求极高且不强求原生标点禁则，可以显式传入 `separator=""`，跳过 `browser-text` 回到纯 Canvas 路径（见下方实测数据）。

### 内联富文本

`preserveMarkup` 为按需开启选项。启用后，组件会收集并克隆折叠态所需的内联 DOM 节点，在隐藏测量容器内按行高做二分查找，从而在截断后尽量保留链接、类名和内联样式。由于涉及 DOM 节点操作和布局读取，只在确实需要保留折叠态富文本时开启即可。

### 分组项截断

`<TruncateGroup />`（新增于 `v0.7.0`）直接测量每个子项的边界框（`getBoundingClientRect`），通过二分查找在限定行数内选出能完整放下的最长前缀，并将剩余数量交给 `+N` 或自定义 `ellipsis`。因为操作单位是整个子项，布局重算次数远低于逐字符测量。

### 容器与字体更新

从 `v0.7.0` 开始，容器尺寸与 Web 字体变化均已自动处理：

* **容器尺寸变化**：内置 `ResizeObserver` 监听父容器宽度变化（含侧边栏拖拽缩放、元素从隐藏变为可见），在回调中结合 `flushSync` 同步完成重算，避免缩放过程中闪出多余行数；不支持 `ResizeObserver` 的环境自动回退到 `window.resize`。
* **Web 字体加载**：监听 `document.fonts.ready` 与 `loadingdone`，字体就绪后即使容器宽度未变也会自动重新测量。

## 性能基线参考

以下数据来自仓库内置的真实浏览器基准测试（源码位于 `bench/`，可在本地运行 `pnpm bench` 复现），将各路径与浏览器原生 CSS `-webkit-line-clamp` 基线放在同一环境下对比。

**测试环境**

* **系统与硬件**：macOS（Darwin 27.3.0，arm64），Apple M3 Max（14 逻辑核心）
* **运行时与浏览器**：Node v22.19.0，Playwright Chromium 145.0.7632.6（headless），视口 `1440 × 900`
* **采样方式**：每个场景 2 轮预热 + 10 轮正式采样；连续 Resize 每轮从 `640px` 缩至 `320px` 共 50 步（汇总 500 个单步样本）

### 首屏批量渲染

100 张卡片，单位 ms：

| 场景（100 条）                       |    首屏 P50 / P95 |   CPU P50 / P95 | Layout / Style |
| ------------------------------- | --------------: | --------------: | -------------: |
| CSS `-webkit-line-clamp`        |   31.90 / 33.00 |   11.37 / 25.23 |              1 |
| `Truncate`（纯英文，Canvas）          |   58.00 / 90.70 |   59.10 / 94.07 |            101 |
| `Truncate`（中英 + `separator=""`） | 115.30 / 149.80 | 113.61 / 148.56 |            101 |
| `TruncateGroup`（每卡 12 标签）       |  90.40 / 189.90 |  83.01 / 183.37 |             12 |
| `Truncate`（中英默认，CJK DOM）        | 298.10 / 340.30 | 289.34 / 339.44 |           2500 |
| `Truncate`（`preserveMarkup`）    | 340.40 / 396.80 | 347.99 / 397.85 |           2500 |

注：上述 6 组场景的 `LayoutCount` 与 `RecalcStyleCount` 数值一致，合并列示为 `Layout / Style`。

### 容器连续 Resize

20 张卡片连续缩放 50 步的单步耗时，单位 ms：

| 场景（20 条）                        | Wall P50 / P95 | CPU P50 / P95 |
| ------------------------------- | -------------: | ------------: |
| CSS `-webkit-line-clamp`        |  16.70 / 18.00 |   1.49 / 1.73 |
| `Truncate`（纯英文，Canvas）          |  16.70 / 17.60 |   6.56 / 7.12 |
| `Truncate`（中英 + `separator=""`） |  16.70 / 17.60 |   8.59 / 8.96 |
| `TruncateGroup`（每卡 12 标签）       |  16.70 / 25.10 | 12.25 / 12.67 |
| `Truncate`（中英默认，CJK DOM）        |  16.70 / 22.20 | 14.33 / 15.07 |
| `Truncate`（`preserveMarkup`）    |  25.00 / 33.50 | 22.27 / 25.12 |

### 产物体积与依赖

| 构建产物                  |      原始大小 |     Gzip |
| --------------------- | --------: | -------: |
| `dist/index.mjs`（ESM） | 17.85 KiB | 6.54 KiB |
| `dist/index.cjs`（CJS） | 18.97 KiB | 6.80 KiB |
| `dist/index.js`（IIFE） | 18.97 KiB | 6.84 KiB |

运行时零第三方依赖（`dependencies` 为空），仅声明 `react` 和 `react-dom` 为 peer 依赖。

## 选型与性能建议

* **纯静态多行省略**：如果不需要 “展开 / 收起” 按钮、自定义省略节点、中间省略或 `onTruncate` 回调，直接使用原生 CSS `-webkit-line-clamp` 始终是最轻量的方案。
* **英文或拉丁文长列表**：默认走 Canvas 路径，100 条首屏仅约 1 次/卡的布局读取，20 条连续缩放也能保持 60fps（单步 CPU 6.56ms）。
* **中文大列表**：如果一次性渲染上百条中文卡片且对首屏或重排敏感，建议配合虚拟滚动（只挂载视口内卡片）；在不强求浏览器标点禁则的场景下，传入 `separator=""` 可将 100 张卡的 Layout 次数从 2500 次降到 101 次。
* **富文本与标签组**：`preserveMarkup` 仅在折叠态必须展示链接或行内样式时按需开启；标签、头像等不可拆分项优先使用 `<TruncateGroup />`。
