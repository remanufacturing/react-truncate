import { expect, test } from '@playwright/test'

const locales = [
  {
    prefix: '',
    lang: 'en',
    search: 'Search docs',
    language: 'Change language',
    theme: 'Toggle theme',
    navigation: 'Open section navigation',
    toc: 'Open table of contents',
  },
  {
    prefix: '/zh',
    lang: 'zh',
    search: '搜索文档',
    language: '切换语言',
    theme: '切换主题',
    navigation: '打开章节导航',
    toc: '打开本页目录',
  },
]
const routes = [
  '/',
  '/guides/getting-started/',
  '/guides/how-it-works/',
  '/guides/faq/',
  '/guides/about/',
  '/reference/middle-truncate/',
  '/reference/show-more/',
  '/reference/truncate/',
  '/reference/truncate-group/',
]

for (const locale of locales) {
  test(`all existing URLs, metadata and internal links work in ${locale.lang}`, async ({
    page,
    request,
  }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    for (const route of routes) {
      const href = `${locale.prefix}${route}`
      const response = await page.goto(href)
      expect(response?.status()).toBe(200)
      await expect(page.locator('h1')).toHaveCount(1)
      await expect(page.locator('html')).toHaveAttribute('lang', locale.lang)
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `https://truncate.js.org${href}`,
      )
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        'content',
        'https://truncate.js.org/og-image.jpg',
      )
      const links = await page
        .locator('a[href^="/"]')
        .evaluateAll((nodes) => [
          ...new Set(
            nodes.map((node) => node.getAttribute('href')!.split('#')[0]),
          ),
        ])
      for (const link of links) {
        expect((await request.get(link)).status(), `${href} → ${link}`).toBe(
          200,
        )
      }
      const anchors = await page
        .locator('a[href^="#"]')
        .evaluateAll((nodes) =>
          nodes
            .map((node) => node.getAttribute('href')!.slice(1))
            .filter(Boolean),
        )
      for (const anchor of anchors) {
        expect(
          await page.evaluate(
            (id) => !!document.getElementById(decodeURIComponent(id)),
            anchor,
          ),
          `${href}#${anchor}`,
        ).toBe(true)
      }
    }
    expect(errors).toEqual([])
  })

  test(`search returns current-language pages in ${locale.lang}`, async ({
    page,
  }) => {
    await page.goto(`${locale.prefix}/`)
    await page.getByRole('button', { name: new RegExp(locale.search) }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('textbox', { name: locale.search }).fill('ShowMore')
    const result = dialog.locator(
      `a[href="${locale.prefix}/reference/show-more/"]`,
    )
    await expect(result).toBeVisible()
    const links = await dialog
      .getByRole('link')
      .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')))
    expect(
      links.every((href) =>
        locale.lang === 'zh'
          ? href?.startsWith('/zh/')
          : !href?.startsWith('/zh/'),
      ),
    ).toBe(true)
    await result.click()
    await expect(page).toHaveURL(`${locale.prefix}/reference/show-more/`)
    await expect(dialog).toBeHidden()
  })

  test(`installation tabs and code disclosure work in ${locale.lang}`, async ({
    page,
  }) => {
    await page.goto(`${locale.prefix}/guides/getting-started/`)
    const tab = page.getByRole('tab', { name: 'npm', exact: true }).first()
    await tab.click()
    await expect(page.getByRole('tabpanel').first()).toContainText(
      'npm i @re-dev/react-truncate',
    )
    await tab.press('ArrowRight')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('tabpanel').first()).toContainText(
      'yarn add @re-dev/react-truncate',
    )
    await page.goto(`${locale.prefix}/reference/show-more/`)
    const disclosure = page.getByTestId('demo-code').first()
    await disclosure
      .getByRole('button', {
        name: locale.lang === 'en' ? 'Expand Code' : '展开代码',
      })
      .click()
    await expect(disclosure.locator('pre')).toBeVisible()
    await expect(disclosure.locator('pre')).toContainText(
      'return <ShowMore lines={3}>{longText}</ShowMore>',
    )
  })

  test(`language switch preserves the current document in ${locale.lang}`, async ({
    page,
  }) => {
    await page.goto(`${locale.prefix}/reference/middle-truncate/`)
    await page.getByRole('button', { name: locale.language }).click()
    await page
      .getByRole('menuitem', {
        name: locale.lang === 'en' ? '简体中文' : 'English',
      })
      .click()
    await expect(page).toHaveURL(
      `${locale.lang === 'en' ? '/zh' : ''}/reference/middle-truncate/`,
    )
  })

  test(`mobile navigation, search and themes work in ${locale.lang}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`${locale.prefix}/reference/show-more/`)
    await page.getByRole('button', { name: locale.search, exact: true }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: locale.navigation }).click()
    const navigation = page.getByRole('dialog')
    await navigation
      .getByRole('link', { name: 'MiddleTruncate', exact: true })
      .click()
    await expect(page).toHaveURL(`${locale.prefix}/reference/middle-truncate/`)
    await expect(navigation).toBeHidden()
    await page.getByRole('button', { name: locale.toc }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    const before = await page.locator('html').getAttribute('class')
    await page.getByRole('button', { name: locale.theme }).click()
    await expect(page.locator('html')).not.toHaveAttribute('class', before!)
    const after = await page.locator('html').getAttribute('class')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('class', after!)
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 844 })
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width)
      await expect(
        page.getByRole('button', { name: new RegExp(locale.search) }),
      ).toBeInViewport()
    }
  })
}

test('unknown paths return 404', async ({ request }) => {
  expect((await request.get('/missing-page/')).status()).toBe(404)
})
