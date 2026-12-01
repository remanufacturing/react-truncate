import { expect, test } from '@playwright/test'

for (const prefix of ['', '/zh']) {
  test(`homepage keeps the original responsive composition ${prefix || 'en'}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(`${prefix}/`)
    const hero = page.locator('[data-docs-region="home-hero"]')
    const heading = await hero.locator('h1').boundingBox()
    const logo = await hero.locator('img').boundingBox()
    expect(heading!.x).toBeLessThan(logo!.x)
    expect(heading!.y).toBeGreaterThan(logo!.y)
    expect(heading!.y).toBeLessThan(logo!.y + logo!.height)
    await expect(hero.getByRole('link')).toHaveCount(1)
    await expect(hero.getByRole('link')).toHaveAttribute(
      'href',
      `${prefix}/guides/getting-started/`,
    )
    const cards = page.locator('.home-feature')
    await expect(cards).toHaveCount(3)
    const first = await cards.nth(0).boundingBox()
    const second = await cards.nth(1).boundingBox()
    const third = await cards.nth(2).boundingBox()
    expect(second!.x).toBeGreaterThan(first!.x)
    expect(second!.y - first!.y).toBeCloseTo(80, 0)
    expect(third!.x).toEqual(first!.x)
    await page.setViewportSize({ width: 390, height: 844 })
    const mobileHeading = await hero.locator('h1').boundingBox()
    const mobileLogo = await hero.locator('img').boundingBox()
    expect(mobileLogo!.y + mobileLogo!.height).toBeLessThan(mobileHeading!.y)
    const mobileCards = await cards.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().x),
    )
    expect(new Set(mobileCards).size).toBe(1)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390)
  })
}
