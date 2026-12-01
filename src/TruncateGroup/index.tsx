import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { flushSync } from 'react-dom'

/**
 * Measurement result passed to `ellipsis` render functions and `onTruncate`
 *
 * @since V0.7.0
 */
export interface TruncateGroupResult {
  /**
   * Number of direct children currently rendered
   */
  visibleCount: number

  /**
   * Number of direct children hidden due to overflow
   */
  hiddenCount: number

  /**
   * Total number of direct children
   */
  totalCount: number

  /**
   * Whether any direct children were hidden
   */
  truncated: boolean
}

/**
 * Props for the `<TruncateGroup />` component
 *
 * @since V0.7.0
 */
export interface TruncateGroupProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /**
   * Direct child elements to lay out as indivisible items (e.g. tags, avatars,
   * buttons)
   */
  children: React.ReactNode

  /**
   * Maximum number of item rows to display before truncating
   *
   * Zero or invalid values disable truncation.
   *
   * @default 1
   */
  lines?: number

  /**
   * Overflow indicator shown after the visible items when truncated
   *
   * Accepts a React node or a render function receiving the current counts.
   *
   * @default '+${hiddenCount}'
   */
  ellipsis?:
    | React.ReactNode
    | ((result: TruncateGroupResult) => React.ReactNode)

  /**
   * Callback fired after measurement settles and whenever the visible count
   * changes
   *
   * @param result - Current visible and hidden item counts
   */
  onTruncate?: (result: TruncateGroupResult) => void
}
const useBrowserLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect
const resultFor = (
  visibleCount: number,
  totalCount: number,
): TruncateGroupResult => ({
  visibleCount,
  totalCount,
  hiddenCount: totalCount - visibleCount,
  truncated: visibleCount < totalCount,
})

/**
 * Displays as many complete direct children as fit within `lines` rows, and
 * renders an overflow indicator for the remaining items. Each direct child is
 * kept indivisible and retains its original React event handlers.
 *
 * @since V0.7.0
 */
export const TruncateGroup: React.FC<TruncateGroupProps> = ({
  children,
  lines = 1,
  ellipsis,
  onTruncate,
  style,
  ...props
}) => {
  const items = useMemo(() => React.Children.toArray(children), [children])
  const limit = Number.isSafeInteger(lines) && lines > 0 ? lines : 0
  const root = useRef<HTMLDivElement>(null)
  const [revision, setRevision] = useState(0)
  const [count, setCount] = useState(items.length)
  const [result, setResult] = useState<TruncateGroupResult | null>(null)
  const callback = useRef(onTruncate)
  callback.current = onTruncate
  const search = useRef({
    expected: items.length,
    low: 0,
    high: 0,
    best: 0,
    phase: 'full',
  })
  const visibleCount = Math.min(count, items.length)
  const info = resultFor(visibleCount, items.length)

  useBrowserLayoutEffect(() => {
    search.current = {
      expected: items.length,
      low: 0,
      high: items.length - 1,
      best: 0,
      phase: 'full',
    }
    setCount(items.length)
  }, [items, limit, ellipsis, revision, style, props.className])

  useBrowserLayoutEffect(() => {
    const node = root.current
    const state = search.current
    if (
      !node ||
      !node.clientWidth ||
      count !== state.expected ||
      state.phase === 'done'
    )
      return
    const box = node.getBoundingClientRect()
    const rects = Array.from(node.children).map((child) =>
      child.getBoundingClientRect(),
    )
    const rows = new Set(rects.map((rect) => Math.round(rect.top)))
    const fits =
      !limit ||
      (rows.size <= limit &&
        rects.every(
          (rect) =>
            rect.left >= box.left - 0.5 && rect.right <= box.right + 0.5,
        ))
    const finish = () => {
      state.phase = 'done'
      setResult((previous) =>
        previous?.visibleCount === count && previous.totalCount === items.length
          ? previous
          : resultFor(count, items.length),
      )
    }
    if (!limit || (state.phase === 'full' && fits) || state.phase === 'final') {
      finish()
      return
    }
    if (state.phase === 'full') {
      state.phase = 'search'
    } else if (fits) {
      state.best = count
      state.low = count + 1
    } else {
      state.high = count - 1
    }
    if (state.low > state.high) {
      state.phase = 'final'
      state.expected = state.best
      if (count === state.best) finish()
      else setCount(state.best)
    } else {
      state.expected = Math.floor((state.low + state.high) / 2)
      setCount(state.expected)
    }
  })

  useEffect(() => {
    if (result) callback.current?.(result)
  }, [result])
  useEffect(() => {
    let active = true
    let lastWidth = root.current?.clientWidth
    const resize = () => {
      const width = root.current?.clientWidth
      if (active && width !== lastWidth) {
        lastWidth = width
        flushSync(() => setRevision((value) => value + 1))
      }
    }
    const refreshFonts = () => {
      if (active) setRevision((value) => value + 1)
    }
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize)
    if (root.current) observer?.observe(root.current)
    window.addEventListener('resize', resize)
    document.fonts?.ready.then(refreshFonts)
    document.fonts?.addEventListener('loadingdone', refreshFonts)
    return () => {
      active = false
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      document.fonts?.removeEventListener('loadingdone', refreshFonts)
    }
  }, [])

  const marker =
    typeof ellipsis === 'function'
      ? ellipsis(info)
      : (ellipsis ?? `+${info.hiddenCount}`)
  return (
    <div
      {...props}
      ref={root}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        gap: 4,
        ...style,
      }}
    >
      {items.slice(0, visibleCount).map((item, index) => (
        <span
          key={React.isValidElement(item) ? (item.key ?? index) : index}
          style={{
            display: 'inline-block',
            verticalAlign: 'top',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {item}
        </span>
      ))}
      {info.truncated && (
        <span
          style={{
            display: 'inline-block',
            verticalAlign: 'top',
            whiteSpace: 'nowrap',
            maxWidth: '100%',
            flexShrink: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {marker}
        </span>
      )}
    </div>
  )
}
