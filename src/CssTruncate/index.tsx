import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react'

export interface CssTruncateProps extends React.HTMLAttributes<HTMLDivElement> {
  children: string
  lines?: number
  onTruncate?: (didTruncate: boolean) => void
}
const useBrowserLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * Native line clamping for plain text, without measuring or slicing characters.
 */
export const CssTruncate: React.FC<CssTruncateProps> = ({
  children,
  lines = 3,
  onTruncate,
  style,
  ...props
}) => {
  const root = useRef<HTMLDivElement>(null)
  const last = useRef<boolean | undefined>(undefined)
  const callback = useRef(onTruncate)
  callback.current = onTruncate
  const observesTruncation = typeof onTruncate === 'function'
  const limit = Number.isSafeInteger(lines) && lines > 0 ? lines : 0
  const measure = useCallback(() => {
    const element = root.current
    if (!callback.current || !element || !element.getClientRects().length)
      return
    const clamped =
      !!limit &&
      (element.scrollHeight > element.clientHeight + 0.5 ||
        element.scrollWidth > element.clientWidth + 0.5)
    if (last.current !== clamped) {
      last.current = clamped
      callback.current?.(clamped)
    }
  }, [limit])

  useBrowserLayoutEffect(() => {
    measure()
  }, [children, measure, props.className, style, observesTruncation])

  useEffect(() => {
    if (!observesTruncation) {
      last.current = undefined
      return
    }
    let active = true
    let frame = 0
    const schedule = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        if (active) measure()
      })
    }
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(schedule)
    if (root.current) observer?.observe(root.current)
    window.addEventListener('resize', schedule)
    const fonts = document.fonts
    fonts?.ready.then(() => {
      if (active) schedule()
    })
    fonts?.addEventListener('loadingdone', schedule)
    return () => {
      active = false
      observer?.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', schedule)
      fonts?.removeEventListener('loadingdone', schedule)
    }
  }, [measure, observesTruncation])

  return (
    <div
      {...props}
      ref={root}
      style={{
        ...style,
        ...(limit
          ? ({
              display: '-webkit-box',
              WebkitBoxOrient: 'vertical',
              WebkitLineClamp: limit,
              overflow: 'hidden',
              overflowWrap: 'anywhere',
            } as React.CSSProperties)
          : {}),
      }}
    >
      {children}
    </div>
  )
}
