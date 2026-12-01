const pixels = (value: string) => Number.parseFloat(value) || 0

export const getContentWidth = (element: HTMLElement) => {
  const style = window.getComputedStyle(element)
  return Math.max(
    0,
    Math.floor(
      element.getBoundingClientRect().width -
        pixels(style.paddingLeft) -
        pixels(style.paddingRight) -
        pixels(style.borderLeftWidth) -
        pixels(style.borderRightWidth),
    ),
  )
}

export const createTextMeasurer = (
  root: HTMLElement,
  canvas: CanvasRenderingContext2D | null | undefined,
) => {
  const style = window.getComputedStyle(root)
  const font = [
    style.fontWeight,
    style.fontStyle,
    style.fontSize,
    style.fontFamily,
  ].join(' ')
  // Canvas does not apply CSS text transforms or all typographic properties.
  const useCanvas =
    canvas &&
    (!style.textTransform || style.textTransform === 'none') &&
    (!style.wordSpacing ||
      style.wordSpacing === 'normal' ||
      pixels(style.wordSpacing) === 0) &&
    (!style.fontVariant || style.fontVariant === 'normal')
  if (useCanvas) {
    canvas.font = font
    canvas.letterSpacing = style.letterSpacing
    return {
      measure: (text: string) => canvas.measureText(text).width,
      dispose: () => {},
    }
  }

  const node = root.ownerDocument.createElement('span')
  node.setAttribute('aria-hidden', 'true')
  Object.assign(node.style, {
    position: 'absolute',
    visibility: 'hidden',
    pointerEvents: 'none',
    display: 'inline-block',
    whiteSpace: 'pre',
    width: 'max-content',
    margin: '0',
    padding: '0',
    border: '0',
    top: '0',
    left: '0',
    font,
    fontVariant: style.fontVariant,
    letterSpacing: style.letterSpacing,
    wordSpacing: style.wordSpacing,
    textTransform: style.textTransform,
    fontKerning: style.fontKerning,
    direction: style.direction,
  })
  root.ownerDocument.body.appendChild(node)
  return {
    measure: (text: string) => {
      node.textContent = text
      return node.getBoundingClientRect().width
    },
    dispose: () => node.remove(),
  }
}
