import { expect, test } from '@playwright/test'

const origin = 'https://truncate.js.org'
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

test('discovery endpoints expose plain text and canonical bilingual URLs', async ({
  request,
  page,
}) => {
  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  expect(robots.headers()['content-type']).toContain('text/plain')
  expect(await robots.text()).toBe(
    `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
  )

  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.status()).toBe(200)
  const xml = await sitemap.text()
  const locations = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(
    (match) => match[1],
  )
  expect(locations.sort()).toEqual(
    routes
      .flatMap((route) => [`${origin}${route}`, `${origin}/zh${route}`])
      .sort(),
  )
  await page.goto('/sitemap.xml')
  expect(await page.locator('parsererror').count()).toBe(0)
  expect(await page.locator('url').count()).toBe(18)
  for (const route of routes) {
    expect(xml).toContain(`hreflang="en" href="${origin}${route}"`)
    expect(xml).toContain(`hreflang="zh" href="${origin}/zh${route}"`)
  }

  const index = await request.get('/llms.txt')
  expect(index.status()).toBe(200)
  expect(index.headers()['content-type']).toContain('text/plain')
  const content = await index.text()
  expect(content).toContain('npm install @re-dev/react-truncate')
  expect(content).toContain('TruncateGroup')
  const links = [
    ...content.matchAll(/\]\((https:\/\/truncate\.js\.org[^)]+)\)/g),
  ].map((match) => match[1])
  expect(links).toHaveLength(19)
  for (const link of links) {
    const response = await request.get(new URL(link).pathname)
    expect(response.status(), link).toBe(200)
    expect(await response.text()).not.toContain('<!DOCTYPE html>')
  }
})

for (const prefix of ['', '/zh']) {
  test(`Markdown preserves documentation and metadata agrees for ${prefix || 'en'}`, async ({
    request,
    page,
  }) => {
    const full = await request.get('/llms-full.txt')
    expect(full.status()).toBe(200)
    const fullText = await full.text()
    for (const route of routes) {
      const href = `${prefix}${route}`
      const markdown = await request.get(`${href}index.md`)
      expect(markdown.status()).toBe(200)
      const content = await markdown.text()
      expect(content).toContain(`Source: ${origin}${href}`)
      expect(fullText).toContain(content)
      expect(content).not.toMatch(
        /<(?:Tabs|TabItem|CodeCollapser|About|FeatureCard)\b/,
      )
      expect(content.replace(/```[^\n]*\n[\s\S]*?```/g, '')).not.toContain(
        'className=',
      )

      await page.goto(href)
      await expect(
        page.locator('link[rel="alternate"][type="text/markdown"]'),
      ).toHaveAttribute('href', `${origin}${href}index.md`)
      await expect(
        page.locator('link[rel="alternate"][hreflang="en"]'),
      ).toHaveAttribute('href', `${origin}${route}`)
      await expect(
        page.locator('link[rel="alternate"][hreflang="zh"]'),
      ).toHaveAttribute('href', `${origin}/zh${route}`)
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
        'content',
        `${origin}${href}`,
      )
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        /\S+/,
      )
      await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
        'content',
        await page.title(),
      )
      if (route === '/') await expect(page).toHaveTitle('React Truncate')
      if (route === '/guides/getting-started/') {
        expect(content).toContain('pnpm add @re-dev/react-truncate')
        expect(content).toContain('npm i @re-dev/react-truncate')
        expect(content).toContain('yarn add @re-dev/react-truncate')
        expect(content).toContain('```bash')
        expect(content).toContain('Pablo Sichert')
      }
      if (route === '/reference/show-more/') {
        expect(content).toContain(
          'return <ShowMore lines={3}>{longText}</ShowMore>',
        )
        expect(content).toContain('export interface ShowMoreProps')
      }
      if (route === '/reference/truncate-group/') {
        expect(content).toContain('export interface TruncateGroupProps')
        expect(content).toContain('v0.7.0')
      }
      if (route === '/guides/about/') {
        expect(content).toContain('Remanufacturing')
        expect(content.length).toBeGreaterThan(500)
      }
    }
  })
}
