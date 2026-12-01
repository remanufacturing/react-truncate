import type React from 'react'

type DetailedHTMLProps = React.DetailedHTMLProps<
  React.HTMLAttributes<HTMLSpanElement>,
  HTMLSpanElement
>

export interface TruncateProps extends DetailedHTMLProps {
  /**
   * The raw text content to be truncated, rich text supported
   */
  children: React.ReactNode

  /**
   * Symbols for ellipsis parts
   *
   * @default '…'
   */
  ellipsis?: React.ReactNode

  /**
   * Specifies how many lines of text should be preserved until it gets
   * truncated.
   *
   * 1. If not an safe integer, it will default to `0`
   * 2. If less than `0` , it will default to `0`
   * 3. If the value is `0` , it means not truncated
   *
   * Option conflict considerations: When the `middle` option is enabled, this
   * option will always be `1`
   *
   * @since V0.4.0 add safe and positive integer check
   * @default 1
   */
  lines?: number

  /**
   * If `true` , whitespace will be removed from before the ellipsis e.g. `words
   * …` will become `words…` instead
   *
   * @default false
   */
  trimWhitespace?: boolean

  /**
   * Controls how truncation cuts the last visible line
   *
   * - `'character'`: Truncate at character boundaries to keep as much text as
   *   possible
   * - `'word'`: Keep complete whitespace-delimited words on the last line. If the
   *   first word itself cannot fit, only the ellipsis is shown.
   *
   * Option conflict considerations: Ignored when the `middle` option is enabled
   *
   * @since V0.7.0
   * @default 'character'
   */
  truncateAt?: 'character' | 'word'

  /**
   * Specify the width of the outer element,
   *
   * If specified, the calculation of the content will be based on this number.
   *
   * If not specified, it will be obtained based on the component's
   * `parentElement.getBoundingClientRect().width`
   */
  width?: number

  /**
   * The separator for word segmentation
   *
   * By default, text uses whitespace as a word separator (e.g. English) and
   * automatically follows native CJK wrapping. You only need to pass a custom
   * separator if you have specific segmentation rules.
   *
   * @since V0.2.0
   * @since V0.7.0 automatically follows native CJK wrapping by default
   * @default ' '
   */
  separator?: string

  /**
   * Whether to truncate in the middle
   *
   * Option conflict considerations: When this option is enabled, the `lines`
   * option will always be `1`
   *
   * @since V0.3.0
   * @default false
   */
  middle?: boolean

  /**
   * Preserve rendered inline markup in collapsed output when possible
   *
   * This option is opt-in because it performs more work than the default
   * plain-text truncation path.
   *
   * @since V0.6.0
   * @default false
   */
  preserveMarkup?: boolean

  /**
   * Number of characters to keep from the end of the text
   *
   * Always rounded down via `Math.floor`, and always treated as a position
   * relative to the end, regardless of positive or negative.
   *
   * But if the end position exceeds the text length, the truncation position
   * will be processed at the end.
   *
   * Option take effect considerations: This option will only take effect, when
   * the `middle` option is enabled
   *
   * @since V0.3.0
   * @default 5
   */
  end?: number

  /**
   * Callback function when truncation behavior is triggered
   *
   * @param didTruncate - Whether truncation occurs
   */
  onTruncate?: (didTruncate: boolean) => void
}
