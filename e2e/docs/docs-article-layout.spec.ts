import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'

const requireDocs = createRequire(
  new URL('../../docs/package.json', import.meta.url),
)
const aboutContent = requireDocs('@re-dev/about') as { en: string; zh: string }

for (const locale of [
  { prefix: '', overview: 'Overview' },
  { prefix: '/zh', overview: '概述' },
]) {
  test(`article preserves the original content presentation ${locale.prefix || 'en'}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(`${locale.prefix}/guides/getting-started/`)
    const header = page.locator('[data-docs-region="article-header"]')
    const body = page.locator('[data-docs-region="article-body"]')
    await expect(header.locator('p')).toHaveCount(0)
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute(
      'content',
      '',
    )
    await expect(
      page.getByRole('link', { name: locale.overview, exact: true }).first(),
    ).toHaveAttribute('href', '#_top')
    await expect(header.locator('h1')).toHaveCSS('font-size', '30px')
    await expect(body.locator('h2').first()).toHaveCSS('font-size', '24px')
    await expect(page.locator('[data-docs-region="sidebar"]')).toHaveCSS(
      'width',
      '288px',
    )
    await expect(page.locator('[data-docs-region="docs-shell"]')).toHaveCSS(
      'column-gap',
      '80px',
    )
    const intro = await body.locator(':scope > p').first().boundingBox()
    const badges = await page.getByTestId('package-badges').boundingBox()
    expect(badges!.y - intro!.y - intro!.height).toBeCloseTo(16, 0)
    expect(badges!.height).toBe(20)
    await expect(page.getByTestId('package-badges').locator('img')).toHaveCount(
      4,
    )
    for (const image of await page
      .getByTestId('package-badges')
      .locator('img')
      .all()) {
      await expect(image).toHaveCSS('margin-top', '0px')
      await expect(image).toHaveCSS('margin-bottom', '0px')
    }
    const code = body.locator('p code').first()
    expect(
      await code.evaluate((node) => getComputedStyle(node, '::before').content),
    ).toBe('none')
    expect(
      await code.evaluate((node) => getComputedStyle(node, '::after').content),
    ).toBe('none')
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width)
      await expect(header.locator('p')).toHaveCount(0)
    }
  })

  test(`FAQ and About use standard headings and a working TOC ${locale.prefix || 'en'}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 })
    await page.goto(`${locale.prefix}/guides/faq/`)
    await expect(page.locator('article h2').first()).toHaveCSS(
      'font-size',
      '24px',
    )
    const faqBounds = await page.locator('article').boundingBox()
    await page.goto(`${locale.prefix}/guides/about/`)
    const article = page.locator('article')
    await expect(article.locator('h2')).toHaveCount(2)
    expect((await article.boundingBox())!.width).toBe(faqBounds!.width)
    const original = aboutContent[locale.prefix ? 'zh' : 'en']
    const content = await article.evaluate((node, html) => {
      const originalDocument = new DOMParser().parseFromString(
        html,
        'text/html',
      )
      const normalize = (value: string | null) =>
        value?.replace(/\s+/g, ' ').trim()
      return {
        actual: [...node.querySelectorAll('p, h2, li')].map((element) =>
          normalize(element.textContent),
        ),
        expected: [...originalDocument.querySelectorAll('p, h2, li')].map(
          (element) => normalize(element.textContent),
        ),
      }
    }, original)
    expect(content.actual).toEqual(content.expected)
    const headings = await article
      .locator('h2')
      .evaluateAll((nodes) =>
        nodes.map((node) => ({ id: node.id, text: node.textContent! })),
      )
    for (const heading of headings) {
      expect(heading.id).not.toBe('')
      const link = page
        .getByRole('link', { name: heading.text, exact: true })
        .last()
      await expect(link).toBeVisible()
      await link.click()
      await expect
        .poll(() => decodeURIComponent(new URL(page.url()).hash))
        .toBe(`#${heading.id}`)
    }
    await page.reload()
    await expect(page.locator(`h2[id="${headings[1].id}"]`)).toBeInViewport()
    await page.setViewportSize({ width: 390, height: 844 })
    await page
      .getByRole('button', {
        name: locale.prefix ? '打开本页目录' : 'Open table of contents',
      })
      .click()
    const dialog = page.getByRole('dialog')
    await expect(
      dialog.getByRole('link', { name: headings[0].text, exact: true }),
    ).toBeVisible()
    await dialog
      .getByRole('link', { name: headings[0].text, exact: true })
      .click()
    await expect(dialog).toBeHidden()
    await expect
      .poll(() => decodeURIComponent(new URL(page.url()).hash))
      .toBe(`#${headings[0].id}`)
  })
}
