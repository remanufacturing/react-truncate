import { expect, test } from '@playwright/test'

const visible = (page, id: string) =>
  page
    .locator(
      `[data-testid="measure-${id}"] [data-testid="truncate-root"] > span`,
    )
    .first()
const lineCount = (node: Element) => {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
  const tops = new Set<number>()
  let text: Node | null
  while ((text = walker.nextNode())) {
    for (let index = 0; index < (text.textContent || '').length; index++) {
      const range = document.createRange()
      range.setStart(text, index)
      range.setEnd(text, index + 1)
      const rect = range.getBoundingClientRect()
      if (rect.height) tops.add(Math.round(rect.top))
    }
  }
  return tops.size
}

test('matches CSS transforms, content-box width and explicit width', async ({
  page,
}) => {
  await page.goto('/')
  for (const id of ['normal', 'uppercase', 'padding', 'explicit']) {
    await expect(visible(page, id)).toContainText('…')
    expect(await visible(page, id).evaluate(lineCount)).toBe(2)
  }
  expect(await visible(page, 'middle').evaluate(lineCount)).toBe(1)
  await expect(visible(page, 'middle')).toContainText('.pdf')
})

test('refreshes after a font loads without changing container width', async ({
  page,
}) => {
  await page.goto('/')
  const text = visible(page, 'font')
  await expect(text).toContainText('…')
  const before = await text.textContent()
  const width = await page
    .getByTestId('measure-font')
    .evaluate((node) => node.getBoundingClientRect().width)
  await page.getByRole('button', { name: '加载较宽字体' }).click()
  await expect.poll(() => text.textContent()).not.toBe(before)
  expect(await text.evaluate(lineCount)).toBe(2)
  expect(
    await page
      .getByTestId('measure-font')
      .evaluate((node) => node.getBoundingClientRect().width),
  ).toBe(width)
  const afterFirstLoad = await text.textContent()
  await page.evaluate(async () => {
    for (const font of document.fonts)
      if (font.family === 'LateAudit') document.fonts.delete(font)
    const font = new FontFace(
      'LateAudit',
      'local("Arial"), local("Liberation Sans")',
      { sizeAdjust: '190%' },
    )
    document.fonts.add(font)
    await document.fonts.load('16px LateAudit')
  })
  await expect.poll(() => text.textContent()).not.toBe(afterFirstLoad)
  await expect.poll(() => text.evaluate(lineCount)).toBe(2)
})

for (const mode of ['null', 'throw']) {
  test(`falls back to DOM measurement when canvas returns ${mode}`, async ({
    page,
  }) => {
    await page.addInitScript((mode) => {
      HTMLCanvasElement.prototype.getContext = () => {
        if (mode === 'throw') throw new Error('Canvas blocked')
        return null
      }
    }, mode)
    await page.goto('/')
    for (const id of ['normal', 'uppercase', 'padding', 'explicit']) {
      await expect(visible(page, id)).toContainText('…')
      expect(await visible(page, id).evaluate(lineCount)).toBe(2)
    }
    expect(await visible(page, 'middle').evaluate(lineCount)).toBe(1)
  })
}
