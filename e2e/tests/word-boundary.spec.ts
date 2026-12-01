import { expect, test } from '@playwright/test'

test('preserves whole words with plain text and markup, and still expands', async ({
  page,
}) => {
  await page.goto('/')
  for (const prefix of ['word-', 'word-markup-']) {
    const visible = page
      .getByTestId(`${prefix}word`)
      .locator('[data-testid="truncate-root"] > span')
      .first()
    await expect(visible).toContainText('…')
    const last = (await visible.innerText())
      .split('\n')
      .pop()!
      .split('…')[0]
      .trim()
    expect(last.length).toBeGreaterThan(0)
    const full =
      prefix === 'word-'
        ? 'This sentence keeps going so the component must clamp it safely. This extra copy ensures the browser truncates it in a narrow box.'
        : 'This sentence keeps going so the component must clamp it safely and preserve complete words.'
    expect(full.split(/\s+/)).toContain(last.split(/\s+/).pop())
  }
  await expect(
    page.getByTestId('word-markup-word').locator('strong'),
  ).toHaveCount(1)
  const plain = page.getByTestId('word-word')
  await plain.getByRole('link', { name: 'Expand' }).click()
  await expect(plain.getByRole('link', { name: 'Collapse' })).toBeVisible()
})
