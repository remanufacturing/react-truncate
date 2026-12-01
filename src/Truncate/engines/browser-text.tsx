import React from 'react'
import { innerText, renderLine } from '../shared/utils'
import { getMarkupTruncation } from './markup'
import type { PlainTextTruncationResult } from './plain-text'

interface BrowserTextOptions {
  ellipsis: React.ReactNode
  ellipsisNode: HTMLSpanElement | null
  fallback: PlainTextTruncationResult
  lines: number
  node: HTMLSpanElement | null
  rootNode: HTMLSpanElement
  separator: string
  trimWhitespace: boolean
  width: number
  truncateAt?: 'character' | 'word'
}

export const getBrowserTextTruncation = ({
  fallback,
  node,
  rootNode,
  separator,
  ...options
}: BrowserTextOptions) => {
  const wordBreak = window.getComputedStyle(rootNode).wordBreak
  const text = innerText(node, separator)

  // https://github.com/remanufacturing/react-truncate/issues/37
  // CSS break-all must be measured before inserting any hard line breaks.
  if (
    wordBreak !== 'break-all' &&
    (separator !== ' ' ||
      wordBreak === 'keep-all' ||
      !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(
        text,
      ))
  )
    return null

  // Measure flattened text so inline markup remains opt-in. Retain explicit brs.
  const plainNode = document.createElement('span')
  const textLines = text.split('\n')
  textLines.forEach((line, index) => {
    if (index > 0) plainNode.appendChild(document.createElement('br'))
    plainNode.appendChild(document.createTextNode(line))
  })

  const result = getMarkupTruncation({
    ...options,
    fallbackDidTruncate: fallback.didTruncate,
    fallbackVisibleTextLines: fallback.visibleTextLines,
    node: plainNode,
    rootNode,
    separator,
  })

  const content = result.didTruncate ? result.result : textLines.map(renderLine)

  return {
    didTruncate: result.didTruncate,
    result: options.width ? (
      <span
        style={{
          display: 'inline-block',
          width: options.width,
          verticalAlign: 'top',
        }}
      >
        {content}
      </span>
    ) : (
      content
    ),
  }
}
