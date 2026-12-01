import { expect, test } from '@playwright/test'

for (const lang of ['en', 'zh']) {
  test(`demo controls align and the collapse action follows the text in ${lang}`, async ({
    page,
  }) => {
    const base = `${lang === 'zh' ? '/zh' : ''}/reference`
    for (const width of [1728, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      for (const component of [
        'middle-truncate',
        'show-more',
        'truncate-group',
      ]) {
        await page.goto(`${base}/${component}/`)
        const demo = page.getByTestId(`docs-${component}-demo-${lang}`)
        const sliders = demo.locator('[data-slot="slider"]')
        const first = (await sliders.first().boundingBox())!
        expect(first.width).toBeLessThanOrEqual(128)
        for (const slider of await sliders.all()) {
          await expect(slider.getByRole('slider')).toHaveAccessibleName(/.+/)
          const box = (await slider.boundingBox())!
          expect(box.x).toBe(first.x)
          expect(box.width).toBe(first.width)
          expect(
            await slider.evaluate(
              (node) => node.nextElementSibling!.getBoundingClientRect().left,
            ),
          ).toBeCloseTo(first.x + first.width + 12, 0)
        }
        for (const toggle of await demo.getByRole('switch').all()) {
          expect(await toggle.boundingBox()).toMatchObject({
            x: first.x,
            width: 36,
            height: 20,
          })
        }
        if (component !== 'show-more') continue
        const example = page.getByTestId(`docs-custom-show-more-${lang}`)
        await example.getByRole('button').click()
        const collapse = example.getByRole('button', {
          name: lang === 'zh' ? '收起' : 'Show Less',
        })
        expect(
          await collapse.evaluate((button) => {
            const range = document.createRange()
            range.selectNodeContents(button.previousSibling!)
            const text = range.getBoundingClientRect()
            const icon = button.getBoundingClientRect()
            return (
              icon.width === 24 &&
              icon.height === 24 &&
              icon.top < text.bottom &&
              icon.bottom > text.top
            )
          }),
        ).toBe(true)
        await collapse.click()
      }
    }
  })
}
