import { expect, test } from '@playwright/test'

for (const lang of ['zh', 'en']) {
  for (const preserveMarkup of [false, true]) {
    test(`ShowMore stays at three lines during a pointer drag (${lang}, preserveMarkup=${preserveMarkup})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1728, height: 996 })
      await page.goto(`${lang === 'zh' ? '/zh' : ''}/reference/show-more/`)
      const demo = page.getByTestId(`docs-show-more-demo-${lang}`)
      const container = demo.getByTestId(
        `docs-show-more-demo-${lang}-container`,
      )
      const slider = demo.getByTestId(`docs-show-more-demo-${lang}-width`)
      if (preserveMarkup)
        await demo
          .getByTestId(`docs-show-more-demo-${lang}-preserve-markup`)
          .click()
      await expect(
        demo.getByRole('link', { name: 'Expand', exact: true }),
      ).toBeVisible()
      await slider.scrollIntoViewIfNeeded()
      const track = (await slider.boundingBox())!
      const thumb = (await slider
        .locator('[data-slot="slider-thumb"]')
        .boundingBox())!
      const centerY = thumb.y + thumb.height / 2
      const samples = await container.evaluateHandle((node) => {
        const heights: number[] = []
        let frame = 0
        const sample = () => {
          heights.push(node.firstElementChild!.getBoundingClientRect().height)
          frame = requestAnimationFrame(sample)
        }
        sample()
        return () => {
          cancelAnimationFrame(frame)
          return heights
        }
      })
      await page.mouse.move(thumb.x + thumb.width / 2, centerY)
      await page.mouse.down()
      for (const fraction of [0, 1, 0]) {
        await page.mouse.move(track.x + fraction * track.width, centerY, {
          steps: 50,
        })
        await expect(slider.getByRole('slider')).toHaveValue(
          fraction ? '100' : '50',
        )
      }
      await page.mouse.up()
      const heights = await samples.evaluate((stop) => stop())
      expect([...new Set(heights)]).toEqual([72])
    })
  }
}
