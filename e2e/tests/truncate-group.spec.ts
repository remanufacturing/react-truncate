import { expect, test } from '@playwright/test'

test('keeps whole interactive children and reports the hidden count after resizing', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  const box = page.getByTestId('group-box')
  const result = page.getByTestId('group-result')
  await expect(result).not.toHaveText('')
  const counts = (await result.innerText()).split('/').map(Number)
  expect(counts[0] + counts[1]).toBe(12)
  expect(counts[1]).toBeGreaterThan(0)
  await expect(
    box.getByRole('button', { name: `还有 ${counts[1]} 项` }),
  ).toBeVisible()
  await box.getByRole('button', { name: '标签项目 1', exact: true }).click()
  await expect(page.getByTestId('group-clicks')).toHaveText('1')
  await box.evaluate((node) => {
    node.style.width = '160px'
  })
  await expect
    .poll(async () => Number((await result.innerText()).split('/')[0]))
    .toBeLessThan(counts[0])
  await box.evaluate((node) => {
    node.style.width = '2400px'
  })
  await expect(result).toHaveText('12/0')
  await expect(box.getByRole('button')).toHaveCount(12)
  await box.evaluate((node) => {
    node.style.width = '320px'
    ;(node.firstElementChild as HTMLElement).style.gap = '80px'
  })
  await expect
    .poll(async () => Number((await result.innerText()).split('/')[0]))
    .toBeLessThan(counts[0])
  await box.getByRole('button', { name: '标签项目 1', exact: true }).click()
  await expect(page.getByTestId('group-clicks')).toHaveText('2')
  expect(errors).toEqual([])
})

test('handles empty, oversized and unlimited groups', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('group-empty')).toHaveText('')
  await expect(page.getByTestId('group-disabled')).toContainText('Third item')
  const oversized = page.getByTestId('group-oversized')
  await expect(oversized).not.toContainText('Oversized item')
  await expect(oversized).toContainText('More items hidden')
  expect(
    await oversized.evaluate((node) => node.scrollWidth <= node.clientWidth),
  ).toBe(true)
})
