import { expect, test } from '@playwright/test'

for (const lang of ['en', 'zh']) {
  test(`TruncateGroup switches indicators in one preview in ${lang}`, async ({
    page,
  }) => {
    await page.goto(`${lang === 'zh' ? '/zh' : ''}/reference/truncate-group/`)
    const demo = page.getByTestId(`docs-truncate-group-demo-${lang}`)
    const group = demo.getByTestId(`docs-truncate-group-demo-${lang}-content`)
    const slider = demo.getByRole('slider')
    const toggle = demo.getByRole('switch')
    await expect(page.locator('article').getByRole('slider')).toHaveCount(1)
    await expect(group.getByRole('button')).toHaveCount(0)
    await expect(demo.getByRole('status')).toHaveCount(0)
    const items = group.locator(':scope > span')
    const verifyCount = async (custom: boolean) => {
      const pattern = custom
        ? lang === 'zh'
          ? /^还有 (\d+) 项$/
          : /^(\d+) more items$/
        : /^\+(\d+)$/
      let visible = 0
      await expect
        .poll(async () => {
          const snapshot = await group.evaluate((node) => {
            const bounds = node.getBoundingClientRect()
            const children = [...node.children]
            const rects = children.map((child) => child.getBoundingClientRect())
            const lastText = (
              children[children.length - 1]?.textContent ?? ''
            ).trim()
            const singleRow =
              new Set(rects.map((rect) => Math.round(rect.top))).size === 1 &&
              rects.every((rect) => rect.right <= bounds.right + 0.5)
            return {
              count: children.length,
              lastText,
              singleRow,
            }
          })
          const match = snapshot.lastText.match(pattern)
          if (!match) return false
          visible = snapshot.count - 1
          return snapshot.singleRow && Number(match[1]) === 12 - visible
        })
        .toBe(true)
      return visible
    }
    await expect(toggle).not.toBeChecked()
    const initialCount = await verifyCount(false)
    await slider.press('Home')
    await expect.poll(() => items.count()).toBeLessThan(initialCount + 1)
    await verifyCount(false)
    await toggle.press('Space')
    await expect(slider).toHaveValue('35')
    await verifyCount(true)
    await slider.press('End')
    await verifyCount(true)
    await toggle.click()
    expect(await verifyCount(false)).toBe(initialCount)
    await page.setViewportSize({ width: 390, height: 844 })
    await expect.poll(() => items.count()).toBeLessThan(initialCount + 1)
    await verifyCount(false)
  })
}
