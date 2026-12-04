# ShowMore

Usage of the `ShowMore` component.

Source: https://truncate.js.org/reference/show-more/

A "Show More" component, when the content exceeds the set number of display lines, an expand button will appear to view more content.

## Basic Usage

Use it like a normal component, just pass the long text as the `children` prop.

`ShowMore` inherits the opt-in `preserveMarkup` prop from `Truncate`. Enable it when the collapsed state needs to keep rendered inline markup such as links or inline styles.

[Interactive example](https://truncate.js.org/reference/show-more/)

This is pseudo code. For example code, see [BasicShowMore.tsx](https://github.com/remanufacturing/react-truncate/blob/main/docs/src/components/examples/show-more/BasicShowMore.tsx) .

```tsx
import React from 'react'
import { ShowMore } from '@re-dev/react-truncate'

const MyComponent: React.FC = () => {
  return <ShowMore lines={3}>{longText}</ShowMore>
}
```

## Advanced Usage

You can pass different props to achieve the display mode for different business scenarios.

> Note: This package does not provide UI components that are not related to the core functions. You can refer to the sample code and implement it yourself with the UI framework components you are using, such as: [Shadcn UI](https://github.com/shadcn-ui/ui) , [Material UI](https://github.com/mui/material-ui) , etc.

### Custom buttons

If use custom React elements for the `more` / `less` props, you can bind the Ref value to the `<ShowMore />` component, and receive the `toggleLines` method through ref.

[Interactive example](https://truncate.js.org/reference/show-more/)

This is pseudo code. For example code, see [CustomButtonShowMore.tsx](https://github.com/remanufacturing/react-truncate/blob/main/docs/src/components/examples/show-more/CustomButtonShowMore.tsx) .

```tsx
import React, { useRef } from 'react'
import {
  ShowMore,
  type ShowMoreRef,
  type ShowMoreToggleLinesFn,
} from '@re-dev/react-truncate'

const MyComponent: React.FC = () => {
  // The Toggle method will be passed back through `useImperativeHandle`
  const ref = useRef<ShowMoreRef>(null)

  // Custom buttons can be expanded and collapsed through this method
  const toggleLines: ShowMoreToggleLinesFn = (e) => {
    ref.current?.toggleLines(e)
  }

  return (
    <ShowMore
      ref={ref}
      lines={3}
      more={<MyMoreButton onClick={toggleLines} />}
      less={<MyLessButton onClick={toggleLines} />}
    >
      {longText}
    </ShowMore>
  )
}
```

### With Dialog

In addition to replacing the UI of the button, you can also change its purpose. For example, the `more` button can be replaced with the ability to click to invoke a pop-up window or redirect to another page.

[Interactive example](https://truncate.js.org/reference/show-more/)

This is pseudo code. For example code, see [DialogShowMore.tsx](https://github.com/remanufacturing/react-truncate/blob/main/docs/src/components/examples/show-more/DialogShowMore.tsx) .

```tsx
const MyComponent: React.FC = () => {
  return (
    <ShowMore
      ref={ref}
      lines={3}
      // Do not expand the text in its original position,
      // but display it by opening the dialog box
      more={<MyMoreButton onClick={openMyDialog} />}
    >
      {longText}
    </ShowMore>
  )
}
```

### With Tooltip

This is an excellent use of [#16](https://github.com/remanufacturing/react-truncate/discussions/16)! For cases where the original text is not very long, you can use components such as Tooltip to allow users to easily view the full content without having to manually click the expand button to view the full text.

Hover the mouse over the text to view the full text.

[Interactive example](https://truncate.js.org/reference/show-more/)

This is pseudo code. For example code, see [TooltipShowMore.tsx](https://github.com/remanufacturing/react-truncate/blob/main/docs/src/components/examples/show-more/TooltipShowMore.tsx) 。

```tsx
const MyComponent: React.FC = () => {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <ShowMore lines={3} more={null}>
            {longText}
          </ShowMore>
        </TooltipTrigger>

        <TooltipContent>{longText}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
```

## Type Declarations

This is the Props type of the component, inherits most of the Props from the [Truncate](https://truncate.js.org/reference/truncate/) component.

Please note: Props removed from `TruncateProps` by `Omit` are ignored and will not be passed to the `<Truncate />` component.

```ts
import type React from 'react'
import { type TruncateProps } from '../Truncate'

export interface ShowMoreProps
  extends Omit<
    TruncateProps,
    'width' | 'middle' | 'end' | 'ellipsis' | 'onToggle'
  > {
  /**
   * Expansion state when initialized
   *
   * @default false
   *
   * @since v0.5.0
   */
  defaultExpanded?: boolean

  /**
   * Controlled property
   *
   * The expanded state is controlled by the parent component
   *
   * @default undefined
   *
   * @since v0.5.0
   */
  expanded?: boolean

  /**
   * The label to display in the anchor element to show more
   *
   * If a valid React element is passed in,
   * the built-in anchor element will not be rendered,
   * and the React element will be rendered directly.
   * (checked by `React.isValidElement` ).
   *
   * @since v0.4.0 supported React element
   */
  more?: React.ReactNode

  /**
   * The label to display in the anchor element to show less
   *
   * If a valid React element is passed in,
   * the built-in anchor element will not be rendered,
   * and the React element will be rendered directly.
   * (checked by `React.isValidElement` ).
   *
   * @since v0.4.0 supported React element
   */
  less?: React.ReactNode

  /**
   * Class name(s) to add to the anchor elements,
   * only valid for built-in anchor element,
   */
  anchorClass?: string

  /**
   * This callback function will be triggered
   * when the component toggles the expanded/collapsed state.
   *
   * @param expanded - Current expand status
   *
   * @since v0.4.0
   */
  onToggle?: (expanded: boolean) => void
}
```

This component supports React's reference forwarding.

```ts
/**
 * If use custom React elements, You can use the `toggleLines`
 * method to toggle between expand and collapse.
 * This is the type of this method.
 *
 * @since v0.4.0
 */
export type ShowMoreToggleLinesFn = (
  e: React.MouseEvent<HTMLSpanElement, MouseEvent>,
) => void

/**
 * If use custom React elements for the `more` / `less` props,
 * you can bind the Ref value to the `<ShowMore />` component
 * and receive the `toggleLines` method through ref.
 *
 * @since v0.4.0
 */
export type ShowMoreRef = {
  toggleLines: ShowMoreToggleLinesFn
}
```

## Live demo

Here is a basic example that could theoretically be suitable for any project. Adjust the controls to compare plain text, rich text, custom buttons, and preserveMarkup in different situations.

[Interactive example](https://truncate.js.org/reference/show-more/)
