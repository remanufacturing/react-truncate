import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { flushSync } from 'react-dom'
import { getBrowserTextTruncation } from './engines/browser-text'
import { getMarkupTruncation } from './engines/markup'
import { getPlainTextTruncation } from './engines/plain-text'
import { createTextMeasurer, getContentWidth } from './shared/measurement'
import { renderLine } from './shared/utils'
import { type TruncateProps } from './types'

// Layout work must finish before paint; useEffect keeps server rendering safe.
const useBrowserLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

export const Truncate: React.FC<TruncateProps> = ({
  children,
  ellipsis = '…',
  lines: initialLines = 1,
  trimWhitespace = false,
  truncateAt = 'character',
  width = 0,
  separator = ' ',
  middle: middleTruncate = false,
  end: initialEnd = 5,
  preserveMarkup = false,
  onTruncate,
  ...spanProps
}) => {
  const [canvasContext, setCanvasContext] =
    useState<CanvasRenderingContext2D | null>()
  const [renderTextRef, setRenderTextRef] = useState<
    (string | React.JSX.Element)[] | React.ReactNode
  >()
  const [fontRevision, setFontRevision] = useState(0)
  const [targetWidth, setTargetWidth] = useState<number>(0)
  const animationFrame = useRef(0)
  const widthFrame = useRef(0)

  const targetRef = useRef<HTMLSpanElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)
  const ellipsisRef = useRef<HTMLSpanElement>(null)

  useBrowserLayoutEffect(() => {
    if (textRef && textRef.current && textRef.current.parentNode) {
      textRef.current.parentNode.removeChild(textRef.current)
    }
  }, [targetWidth])

  const calcTWidth = useCallback((): number | undefined => {
    if (!targetRef.current?.parentElement) {
      return
    }

    const newTargetWidth =
      width || getContentWidth(targetRef.current.parentElement)

    if (!newTargetWidth) {
      // ResizeObserver will retry when a hidden container becomes measurable.
      if (typeof ResizeObserver === 'undefined') {
        window.cancelAnimationFrame(widthFrame.current)
        widthFrame.current = window.requestAnimationFrame(() => calcTWidth())
      }
      return
    }

    const style = window.getComputedStyle(targetRef.current)

    const font = [
      style.fontWeight,
      style.fontStyle,
      style.fontSize,
      style.fontFamily,
    ].join(' ')

    if (canvasContext) {
      canvasContext.font = font
      canvasContext.letterSpacing = style.letterSpacing
    }

    setTargetWidth(newTargetWidth)
  }, [canvasContext, width])

  useBrowserLayoutEffect(() => {
    const canvas = document.createElement('canvas')
    try {
      setCanvasContext(canvas.getContext('2d'))
    } catch {
      setCanvasContext(null)
    }
  }, [])

  useBrowserLayoutEffect(() => {
    calcTWidth()
    const parent = targetRef.current?.parentElement
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            // Deliver both measurement and truncation in this pre-paint cycle.
            // Deferring React's update would show old lines at the new width.
            flushSync(() => calcTWidth())
          })
    if (parent) observer?.observe(parent)
    window.addEventListener('resize', calcTWidth)

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', calcTWidth)
      window.cancelAnimationFrame(widthFrame.current)
    }
  }, [calcTWidth])

  useEffect(
    () => () => {
      window.cancelAnimationFrame(animationFrame.current)
    },
    [],
  )

  const truncate = useCallback(
    (didTruncate: boolean) => {
      if (typeof onTruncate === 'function') {
        window.cancelAnimationFrame(animationFrame.current)
        animationFrame.current = window.requestAnimationFrame(() => {
          onTruncate(didTruncate)
        })
      }
    },
    [onTruncate],
  )

  useEffect(() => {
    const fonts = document.fonts
    if (!fonts) return
    let active = true
    const refresh = () => {
      if (active) setFontRevision((revision) => revision + 1)
    }
    fonts.ready.then(refresh)
    fonts.addEventListener('loadingdone', refresh)
    return () => {
      active = false
      fonts.removeEventListener('loadingdone', refresh)
    }
  }, [])

  const defaultLines = useMemo(() => {
    if (!Number.isSafeInteger(initialLines) || initialLines < 0) return 0
    return initialLines
  }, [initialLines])

  const lines = useMemo(
    () => (middleTruncate ? 1 : defaultLines),
    [defaultLines, middleTruncate],
  )

  const end = useMemo(() => {
    const absVal = Math.abs(initialEnd)
    const val = Number.isFinite(absVal) ? Math.floor(absVal) : 0
    return val > 0 ? -val : val
  }, [initialEnd])

  useBrowserLayoutEffect(() => {
    const mounted = !!(targetRef.current && targetWidth)

    if (typeof window === 'undefined' || !mounted) {
      return
    }

    if (lines <= 0) {
      setRenderTextRef(children)
      truncate(false)
      return
    }

    const parent = targetRef.current?.parentElement
    if (!parent) return
    const layoutWidth = width || getContentWidth(parent)
    if (!layoutWidth) return

    const measurer = createTextMeasurer(targetRef.current!, canvasContext)
    try {
      const plainTextResult = getPlainTextTruncation({
        ellipsis,
        ellipsisRef: ellipsisRef.current,
        end,
        lines,
        measureWidth: measurer.measure,
        middleTruncate,
        separator,
        targetWidth: layoutWidth,
        textRef: textRef.current,
        trimWhitespace,
        truncateAt,
      })

      if (preserveMarkup && !middleTruncate) {
        const markupResult = getMarkupTruncation({
          fallbackDidTruncate: plainTextResult.didTruncate,
          fallbackVisibleTextLines: plainTextResult.visibleTextLines,
          ellipsis,
          ellipsisNode: ellipsisRef.current,
          lines,
          node: textRef.current,
          rootNode: targetRef.current,
          separator,
          trimWhitespace,
          width: layoutWidth,
          truncateAt,
        })

        setRenderTextRef(
          markupResult.didTruncate ? markupResult.result : children,
        )
        truncate(markupResult.didTruncate)
        return
      }

      if (!middleTruncate && targetRef.current) {
        const browserResult = getBrowserTextTruncation({
          ellipsis,
          ellipsisNode: ellipsisRef.current,
          fallback: plainTextResult,
          lines,
          node: textRef.current,
          rootNode: targetRef.current,
          separator,
          trimWhitespace,
          width,
          truncateAt,
        })

        if (browserResult) {
          setRenderTextRef(browserResult.result)
          truncate(browserResult.didTruncate)
          return
        }
      }

      setRenderTextRef(plainTextResult.resultLines.map(renderLine))
      truncate(plainTextResult.didTruncate)
    } finally {
      measurer.dispose()
    }
  }, [
    children,
    ellipsis,
    end,
    lines,
    canvasContext,
    fontRevision,
    spanProps.className,
    spanProps.style,
    middleTruncate,
    preserveMarkup,
    separator,
    targetWidth,
    trimWhitespace,
    truncateAt,
    truncate,
    width,
  ])

  return (
    <span {...spanProps} ref={targetRef} data-testid="truncate-root">
      <span
        style={
          width > 0
            ? { display: 'inline-block', width, verticalAlign: 'top' }
            : undefined
        }
      >
        {renderTextRef}
      </span>
      <span ref={textRef}>{children}</span>
      <span
        ref={ellipsisRef}
        style={{ position: 'fixed', visibility: 'hidden', top: 0, left: 0 }}
        data-testid="truncate-ellipsis"
      >
        {ellipsis}
      </span>
    </span>
  )
}
