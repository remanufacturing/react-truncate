// Ordinary whitespace separates words. Non-breaking spaces keep a phrase whole.
const separator = /[ \t\r\n]/
export const wordBoundary = (text: string, length: number) => {
  const end = Math.min(Math.max(0, length), text.length)
  if (end === text.length || separator.test(text[end] || '')) {
    return text.slice(0, end).replace(/[ \t\r\n]+$/, '').length
  }
  for (let index = end - 1; index >= 0; index--) {
    if (separator.test(text[index])) {
      return text.slice(0, index).replace(/[ \t\r\n]+$/, '').length
    }
  }
  return 0
}
