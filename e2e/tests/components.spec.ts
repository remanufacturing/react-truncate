import { expect, test } from '@playwright/test'

test('renders truncate scenario in browser', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByTestId('e2e-ready')).toHaveText('true')

  const truncateExample = page.getByTestId('truncate-example')
  await expect(truncateExample).toContainText('…')

  const text = await truncateExample.innerText()

  expect(text).toContain('…')
  expect(text).not.toContain(
    'This sentence keeps going so the component must clamp it safely.',
  )
})

test('show-more expands and collapses', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByTestId('show-more-state')).toHaveText('collapsed')
  const collapsedText = await page.getByTestId('show-more-example').innerText()
  const showMoreExample = page.getByTestId('show-more-example')

  await showMoreExample.getByRole('link', { name: 'Expand' }).click()

  await expect(page.getByTestId('show-more-state')).toHaveText('expanded')
  await expect(
    showMoreExample.getByRole('link', { name: 'Collapse' }),
  ).toBeVisible()

  const expandedText = await showMoreExample.innerText()
  expect(expandedText.length).toBeGreaterThan(collapsedText.length)

  await showMoreExample.getByRole('link', { name: 'Collapse' }).click()
  await expect(page.getByTestId('show-more-state')).toHaveText('collapsed')
})

test('zh show-more expands and collapses', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByTestId('zh-show-more-state')).toHaveText('collapsed')
  const showMoreExample = page.getByTestId('zh-show-more-example')
  const collapsedText = await showMoreExample.innerText()

  await showMoreExample.getByRole('link', { name: '展开' }).click()

  await expect(page.getByTestId('zh-show-more-state')).toHaveText('expanded')
  await expect(
    showMoreExample.getByRole('link', { name: '收起' }),
  ).toBeVisible()

  const expandedText = await showMoreExample.innerText()
  expect(expandedText.length).toBeGreaterThan(collapsedText.length)
})

test('middle-truncate preserves suffix', async ({ page }) => {
  await page.goto('/')

  const middleExample = page.getByTestId('middle-example')
  await expect(middleExample).toContainText('.pdf')

  const text = await middleExample.innerText()

  expect(text).toContain('…')
  expect(text.endsWith('.pdf')).toBeTruthy()
})

test('zh middle-truncate preserves suffix', async ({ page }) => {
  await page.goto('/')

  const middleExample = page.getByTestId('zh-middle-example')
  await expect(middleExample).toContainText('.pdf')

  const text = await middleExample.innerText()

  expect(text).toContain('…')
  expect(text.endsWith('.pdf')).toBeTruthy()
})

test('truncate recalculates after resize controls change width', async ({
  page,
}) => {
  await page.goto('/')

  const resizeExample = page.getByTestId('resize-example')
  await expect(resizeExample).toContainText('…')

  const wideText = await resizeExample.innerText()

  await page.getByRole('button', { name: 'Set narrow' }).click()
  await expect(page.getByTestId('resize-width')).toHaveText('120')

  const narrowText = await resizeExample.innerText()
  expect(narrowText).not.toBe(wideText)
  expect(narrowText).toContain('…')

  await page.getByRole('button', { name: 'Set wide' }).click()
  await expect(page.getByTestId('resize-width')).toHaveText('240')
})

test('zh show-more preserveMarkup should not add an extra collapsed line', async ({
  page,
}) => {
  await page.goto('/')

  const plain = page.getByTestId('zh-show-more-plain')
  const markup = page.getByTestId('zh-show-more-markup')

  const plainHeight = await plain.evaluate(
    (node) => node.getBoundingClientRect().height,
  )
  const markupHeight = await markup.evaluate(
    (node) => node.getBoundingClientRect().height,
  )

  expect(markupHeight).toBe(plainHeight)
})

test('style-aware preserveMarkup should not add an extra collapsed line', async ({
  page,
}) => {
  await page.goto('/')

  const plain = page.locator(
    '[data-testid="style-aware-plain"] [data-testid="show-more-root"]',
  )
  const markup = page.locator(
    '[data-testid="style-aware-markup"] [data-testid="show-more-root"]',
  )

  const plainHeight = await plain.evaluate(
    (node) => node.getBoundingClientRect().height,
  )
  const markupHeight = await markup.evaluate(
    (node) => node.getBoundingClientRect().height,
  )

  expect(markupHeight).toBe(plainHeight)
})

// Compare actual glyph positions with a normal browser paragraph. This catches
// premature hard breaks even when the component's overall height looks correct.
const readLines = (node: Element) => {
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
  const lines = new Map<number, string>()
  let textNode = walker.nextNode()
  while (textNode) {
    for (
      let offset = 0;
      offset < (textNode.textContent || '').length;
      offset++
    ) {
      const range = document.createRange()
      range.setStart(textNode, offset)
      range.setEnd(textNode, offset + 1)
      const rect = range.getBoundingClientRect()
      if (rect.height > 0) {
        const top = Math.round(rect.top)
        lines.set(top, (lines.get(top) || '') + textNode.textContent![offset])
      }
    }
    textNode = walker.nextNode()
  }
  return [...lines.values()].map((line) => line.trim())
}

for (const scenario of [
  'break-all',
  'break-all-words',
  'mixed',
  'chinese-default',
]) {
  test(`${scenario} follows native wrapping through resize and toggling`, async ({
    page,
  }) => {
    await page.goto('/')
    const actual = page.getByTestId(`${scenario}-actual`)
    const rendered = actual
      .locator('[data-testid="truncate-root"] > span')
      .first()
    const native = page.getByTestId(`${scenario}-native`)

    for (const size of ['Set wide', 'Set narrow']) {
      await page.getByRole('button', { name: size }).click()
      await expect(actual.getByRole('link', { name: 'Expand' })).toBeVisible()
      const nativeLines = await native.evaluate(readLines)
      await expect
        .poll(async () => {
          const lines = await rendered.evaluate(readLines)
          return { count: lines.length, prefix: lines.slice(0, 2) }
        })
        .toEqual({ count: 3, prefix: nativeLines.slice(0, 2) })
    }

    const collapsed = await rendered.textContent()
    await actual.getByRole('link', { name: 'Expand' }).click()
    await expect(rendered).toHaveText((await native.textContent())!)
    await actual.getByRole('link', { name: 'Collapse' }).click()
    await expect(rendered).toHaveText(collapsed!)
  })
}

test('native text wrapping honors explicit width', async ({ page }) => {
  await page.goto('/')
  const rendered = page
    .locator(
      '[data-testid="native-explicit-width"] [data-testid="truncate-root"] > span',
    )
    .first()
  await expect(rendered).toContainText('…')
  const reference = await page
    .getByTestId('native-explicit-reference')
    .evaluate(readLines)
  const actual = await rendered.evaluate(readLines)
  expect(actual).toHaveLength(3)
  expect(actual.slice(0, 2)).toEqual(reference.slice(0, 2))
})

test('short break-all text retains explicit breaks without retaining markup', async ({
  page,
}) => {
  await page.goto('/')
  const actual = page.getByTestId('native-short')
  const rendered = actual
    .locator('[data-testid="truncate-root"] > span')
    .first()
  await expect(rendered).toHaveText('HelloWorld')
  await expect(actual.getByRole('link', { name: 'Expand' })).toHaveCount(0)
  await expect(rendered.locator('strong')).toHaveCount(0)
  expect(await rendered.evaluate(readLines)).toEqual(['Hello', 'World'])
})

test('observes container width and hidden-to-visible changes without window resize', async ({
  page,
}) => {
  await page.goto('/')
  const container = page.getByTestId('container-only-resize')
  const content = container
    .locator('[data-testid="truncate-root"] > span')
    .first()
  await expect(container.getByRole('link', { name: 'Expand' })).toBeVisible()
  const wideText = await content.innerText()
  await container.evaluate((node) => {
    node.style.width = '160px'
  })
  await expect.poll(() => content.innerText()).not.toBe(wideText)
  await expect
    .poll(() =>
      container.evaluate((node) => node.getBoundingClientRect().height),
    )
    .toBe(72)

  await container.evaluate((node) => {
    node.style.display = 'none'
    node.style.width = '360px'
  })
  await expect(container).toBeHidden()
  await container.evaluate((node) => {
    node.style.display = 'block'
  })
  await expect.poll(() => content.innerText()).toBe(wideText)
  await container.getByRole('link', { name: 'Expand' }).click()
  await container.evaluate((node) => {
    node.style.width = '160px'
  })
  await expect(container.getByRole('link', { name: 'Collapse' })).toBeVisible()
})
