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
