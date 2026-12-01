import { expect, test } from '@playwright/test'

test('clamps natively and reports resize and expansion', async ({ page }) => {
  await page.goto('/')
  const example = page.getByTestId('css-example')
  const text = example.locator('div').first()
  await expect(page.getByTestId('css-state')).toHaveText('true')
  expect(
    await text.evaluate((node) => node.getBoundingClientRect().height),
  ).toBe(72)
  await expect(text.locator('br')).toHaveCount(0)
  const full = await text.textContent()
  await page.getByRole('button', { name: '展开 CSS 文本' }).click()
  await expect(page.getByTestId('css-state')).toHaveText('false')
  expect(
    await text.evaluate((node) => node.getBoundingClientRect().height),
  ).toBeGreaterThan(72)
  await page.getByRole('button', { name: '收起 CSS 文本' }).click()
  await example.evaluate((node) => {
    node.style.width = '6000px'
  })
  await expect(page.getByTestId('css-state')).toHaveText('false')
  await expect(text).toHaveText(full!)
  await example.evaluate((node) => {
    node.style.width = '160px'
  })
  await expect(page.getByTestId('css-state')).toHaveText('true')
  expect(
    await text.evaluate((node) => node.getBoundingClientRect().height),
  ).toBe(72)
})

test('works when Canvas is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('/')
  await expect(page.getByTestId('css-state')).toHaveText('true')
})
