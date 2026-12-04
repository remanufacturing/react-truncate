# TruncateGroup

Usage of the `TruncateGroup` component.

Source: https://truncate.js.org/zh/reference/truncate-group/

一个 “分组省略” 组件（新增于 `v0.7.0` ），会把每个直接子节点当作不可拆分的整体来排布，放不下时自动隐藏多余项并显示省略提示（默认 `+N` ）。适合标签列表、头像组、操作按钮组等场景，保留下来的子节点依然可以正常响应原有的 React 事件。

## 用法

像普通容器组件一样把子项放进去即可。默认只保留一行，超出后自动在末尾显示 `+N` 。

```tsx
import React from 'react'
import { TruncateGroup } from '@re-dev/react-truncate'

const tags = ['React', 'TypeScript', 'UI', '无障碍访问', '开发文档', '测试']

const TagList: React.FC = () => {
  return (
    <TruncateGroup>
      {tags.map((tag) => (
        <span key={tag} className="tag">
          {tag}
        </span>
      ))}
    </TruncateGroup>
  )
}
```

## 何时使用？

当你有一组标签、徽章或头像，希望空间不够时保留前面能完整放下的项，其余的收起来用 `+3` 或 `还有 3 项` 提示用户，就可以直接用 `<TruncateGroup />` 。

## 类型声明

这是组件的 Props 类型，继承自标准的 `div` HTML 属性（不包含 `children` 覆盖部分）。

```ts
/**
 * 传递给 `ellipsis` 渲染函数和 `onTruncate` 回调的截断结果
 *
 * @since V0.7.0
 */
export interface TruncateGroupResult {
  /**
   * 当前可见的子项数量
   */
  visibleCount: number

  /**
   * 被隐藏的子项数量
   */
  hiddenCount: number

  /**
   * 子项总数
   */
  totalCount: number

  /**
   * 是否发生了截断
   */
  truncated: boolean
}

/**
 * `<TruncateGroup />` 组件的 Props 类型
 *
 * @since V0.7.0
 */
export interface TruncateGroupProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * 作为不可拆分项排列的直接子节点（如标签、头像、按钮等）
   */
  children: React.ReactNode

  /**
   * 最多展示的子项行数
   *
   * 传入 `0` 或无效值时表示不截断。
   * 注意：这里控制的是子项排列的行数，而不是单个子项内部的文本行数。
   *
   * @default 1
   */
  lines?: number

  /**
   * 发生截断时显示在末尾的省略提示
   *
   * 支持直接传 ReactNode，或传渲染函数根据当前计数自定义展示内容。
   *
   * @default '+${hiddenCount}'
   */
  ellipsis?:
    | React.ReactNode
    | ((result: TruncateGroupResult) => React.ReactNode)

  /**
   * 测量完成以及可见数量变化时触发的回调函数
   *
   * @param result - 当前可见与隐藏的子项计数
   */
  onTruncate?: (result: TruncateGroupResult) => void
}
```

使用时的几个小细节：

* 子项默认间距为 `4px`，需要调整时直接通过 `style` 或 `className` 覆盖 CSS `gap` 即可。
* 被隐藏的子项会从 DOM 中卸载，因此请为每个子项提供稳定的 `key`，如果有需要长期保留的状态建议放在父组件管理。
* 组件会自动监听容器宽度和字体加载变化；在服务端渲染阶段会先输出全部子项，等浏览器端完成测量后再展示实际可见的前缀。

## 现场演示

调节滑块可以查看不同父级宽度下保留的标签数量，打开 “自定义提示” 可以对比默认的 `+N` 和自定义渲染函数的效果。

[交互示例](https://truncate.js.org/zh/reference/truncate-group/)
