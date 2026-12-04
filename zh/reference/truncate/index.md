# Truncate

Usage of the `Truncate` component.

Source: https://truncate.js.org/zh/reference/truncate/

裁剪文本的基础组件，通常不需要直接使用它，本包提供的 `<ShowMore />` 和 `<MiddleTruncate />` 均基于本组件进行扩展。

## 用法

像普通的组件一样使用它，只需要将长文本作为 `children` prop 传递。

如果希望折叠态尽量保留已经渲染出来的内联富文本结构，例如链接、类名、内联样式等，可以启用 `preserveMarkup` 。该能力为按需开启，因为它比默认的纯文本裁剪路径有更高的计算开销。

```tsx
import React from 'react'
import { Truncate } from '@re-dev/react-truncate'

const MyComponent: React.FC = () => {
  return (
    <Truncate
      lines={3}
      ellipsis={
        <span>
          … <a href="/link/to/article">Read more</a>
        </span>
      }
      onTruncate={(didTruncate) => {
        console.log(didTruncate)
      }}
    >
      {longText}
    </Truncate>
  )
}
```

```tsx
<Truncate lines={2} preserveMarkup>
  Hello <a href="/docs">docs</a> and more content here
</Truncate>
```

`preserveMarkup` 主要面向已经渲染为标准内联 DOM 的内容，例如 `a`、`span`、`strong`、`em`、`code`，以及最终输出这些节点的组件。对于块级布局和任意自定义组件在折叠态下的完整行为，不保证完全保留。

从 `v0.7.0` 开始，如果你希望英文等以空格分词的文本在最后一行按完整单词截断（而不是把单词截成一半），可以设置 `truncateAt="word"`，`ShowMore` 和 `preserveMarkup` 同样支持该选项：

```tsx
<Truncate lines={2} truncateAt="word">
  {longText}
</Truncate>
```

默认按字符截断（`"character"`），以尽量保留更多内容；在 `"word"` 模式下，如果放不下某个单词就会整个省掉（首个单词本身就超出容器宽度时，会只显示省略号），不换行空格（`&nbsp;`）连接的短语会被当作一个整体。中文等没有空格分词边界的语言使用默认模式即可，中间省略（`middle`）会忽略此选项。

提示：（通常使用 React）如果你想保留纯文本中的换行符，你需要执行以下操作：

```js
//...
{
  text.split('\n').map((line, i, arr) => {
    const line = <span key={i}>{line}</span>

    if (i === arr.length - 1) {
      return line
    } else {
      return [line, <br key={i + 'br'} />]
    }
  })
}
//...
```

## 类型声明

这是组件的 Props 类型。

```ts
import type React from 'react'

type DetailedHTMLProps = React.DetailedHTMLProps<
  React.HTMLAttributes<HTMLSpanElement>,
  HTMLSpanElement
>

export interface TruncateProps extends DetailedHTMLProps {
  /**
   * 待截断的原始文本内容，支持富文本
   */
  children: React.ReactNode

  /**
   * 省略部分的符号
   *
   * @default '…'
   */
  ellipsis?: React.ReactNode

  /**
   * 限制当内容溢出时将被截断的行数
   *
   * 1. 如果不是安全整数，则默认为 `0`
   * 2. 如果小于 `0` ，则默认为 `0`
   * 3. 如果值为 `0` ，则表示不被截断
   *
   * 选项冲突注意事项： 当启用`middle`选项时，该选项将始终为 `1`
   *
   * @since V0.4.0 添加安全整数和正整数检查
   * @default 1
   */
  lines?: number

  /**
   * 如果为 `true` ，省略号之前的空格将被删除 例如： `words …` 将成为 `words…` 而不是
   *
   * @default false
   */
  trimWhitespace?: boolean

  /**
   * 控制最后一行截断时的切分方式
   *
   * - `'character'`：按字符截断，尽量多保留内容
   * - `'word'`：按完整单词截断（以空白字符分词）；首个单词就放不下时只显示省略号
   *
   * 选项冲突注意事项：当启用 `middle` 选项时，该选项会被忽略
   *
   * @since V0.7.0
   * @default 'character'
   */
  truncateAt?: 'character' | 'word'

  /**
   * 指定外部元素的宽度，
   *
   * 如果指定，则内容的计算将基于此数字。
   *
   * 不指定的情况下将根据组件的 `parentElement.getBoundingClientRect().width` 获取
   */
  width?: number

  /**
   * 用于分词的分隔符
   *
   * 默认以空格作为分词约定（如英文），并自动遵循中文等 CJK 语言的原生换行规则；
   * 仅当业务需要自定义分词规则时才需要传入此选项。
   *
   * @since V0.2.0
   * @since V0.7.0 默认自动遵循 CJK 原生换行，无需再为中文传空字符串
   * @default ' '
   */
  separator?: string

  /**
   * 启用在中间位置截断
   *
   * 选项冲突注意事项： 当启用此选项时，`lines` 选项将始终为 `1`
   *
   * @since V0.3.0
   * @default false
   */
  middle?: boolean

  /**
   * 尽可能在折叠态保留已渲染的内联标记结构
   *
   * @since V0.6.0
   * @default false
   */
  preserveMarkup?: boolean

  /**
   * 从文本末尾开始保留的字符数
   *
   * 始终通过 `Math.floor` 向下取整，并且不论正负数，都始终处理为相对于结尾的位置。
   *
   * 如果结束位置超出了文本长度时，截断位置会被处理在末尾。
   *
   * 选项生效注意事项： 该选项仅在 `middle` 选项启用时才会生效
   *
   * @since V0.3.0
   * @default 5
   */
  end?: number

  /**
   * 触发截断行为时的回调函数
   *
   * @param didTruncate - 是否发生截断
   */
  onTruncate?: (didTruncate: boolean) => void
}
```
