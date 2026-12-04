import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createDocsSource } from '@blackwork/docs'
import { parseFrontmatter } from '@blackwork/machine/server'
import { en, zh } from '@re-dev/about'
import rehypeParse from 'rehype-parse'
import rehypeRemark from 'rehype-remark'
import remarkGfm from 'remark-gfm'
import remarkMdx from 'remark-mdx'
import remarkParse from 'remark-parse'
import remarkStringify from 'remark-stringify'
import { unified } from 'unified'
import pkg from '../../package.json'
import { docsContentConfig } from '../content.config'
import { siteConfig } from '../site.config'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = resolve(rootDir, 'dist')
const source = createDocsSource({
  rootDir,
  config: { content: docsContentConfig, site: siteConfig },
})
const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMdx)
const writer = unified().use(remarkGfm).use(remarkStringify)
const htmlParser = unified()
  .use(rehypeParse, { fragment: true })
  .use(rehypeRemark)
const absolute = (href: string) => new URL(href, siteConfig.url).href
const markdownPath = (href: string) => `${href}index.md`
const xml = (value: string) =>
  value.replace(
    /[<>&"']/g,
    (character) =>
      ({
        '<': '&lt;',
        '>': '&gt;',
        '&': '&amp;',
        '"': '&quot;',
        "'": '&apos;',
      })[character]!,
  )

type MarkdownNode = {
  type: string
  name?: string
  value?: string
  url?: string
  depth?: number
  children?: MarkdownNode[]
  attributes?: { name?: string; value?: unknown }[]
}

function text(value: string): MarkdownNode {
  return { type: 'text', value }
}

function paragraph(value: string): MarkdownNode {
  return { type: 'paragraph', children: [text(value)] }
}

function clean(
  nodes: MarkdownNode[],
  href: string,
  locale: string,
): MarkdownNode[] {
  return nodes.flatMap((node): MarkdownNode[] => {
    if (
      node.type === 'mdxJsxFlowElement' ||
      node.type === 'mdxJsxTextElement'
    ) {
      const attribute = (name: string) => {
        const value = node.attributes?.find((item) => item.name === name)?.value
        return typeof value === 'string' ? value : ''
      }
      if (node.name === 'About') {
        const tree = htmlParser.runSync(
          htmlParser.parse(locale === 'zh' ? zh : en),
        )
        return clean(tree.children as MarkdownNode[], href, locale)
      }
      const children = clean(node.children ?? [], href, locale)
      if (node.name === 'TabItem' || node.name === 'FeatureCard') {
        return [
          {
            type: 'heading',
            depth: 3,
            children: [text(attribute('label') || attribute('title'))],
          },
          ...children,
        ]
      }
      if (node.name === 'Developer') {
        return [
          {
            type: 'paragraph',
            children: [
              {
                type: 'link',
                url: attribute('homepage'),
                children: [text(attribute('name'))],
              },
            ],
          },
        ]
      }
      if (node.name === 'StatisticalData') return []
      if (node.name === 'Contributors') {
        return [paragraph(`${pkg.repository.url}/graphs/contributors`)]
      }
      if (['Tabs', 'CardGrid', 'CodeCollapser'].includes(node.name ?? ''))
        return children
      if (
        [
          'ControllableMiddleTruncate',
          'BasicShowMore',
          'ControllableShowMore',
          'CustomButtonShowMore',
          'DialogShowMore',
          'TooltipShowMore',
          'TruncateGroupDemo',
        ].includes(node.name ?? '')
      ) {
        return [
          {
            type: 'paragraph',
            children: [
              {
                type: 'link',
                url: absolute(href),
                children: [
                  text(locale === 'zh' ? '交互示例' : 'Interactive example'),
                ],
              },
            ],
          },
        ]
      }
      throw new Error(
        `Unsupported MDX component ${node.name} in ${href}; add an explicit Markdown conversion.`,
      )
    }
    if (node.type.startsWith('mdx')) {
      throw new Error(
        `Unsupported ${node.type} in ${href}; add an explicit Markdown conversion.`,
      )
    }
    if (node.url) node.url = new URL(node.url, absolute(href)).href
    if (node.children) node.children = clean(node.children, href, locale)
    return [node]
  })
}

async function write(relativePath: string, content: string) {
  const destination = resolve(outDir, relativePath.replace(/^\//, ''))
  await mkdir(dirname(destination), { recursive: true })
  await writeFile(destination, content)
}

const entries = source
  .getLocaleCodes()
  .flatMap((locale) => source.getEntries(locale))
  .map((entry) => ({ ...entry, href: `${entry.href.replace(/\/$/, '')}/` }))
const documents: ((typeof entries)[number] & { markdown: string })[] = []
for (const entry of entries) {
  const { body: sourceBody } = parseFrontmatter(
    await readFile(entry.sourcePath, 'utf8'),
  )
  const tree = parser.parse(sourceBody)
  const body = writer.stringify({
    ...tree,
    children: clean(tree.children as MarkdownNode[], entry.href, entry.locale),
  } as Parameters<typeof writer.stringify>[0])
  const markdown = `# ${entry.title}\n\n${entry.description}\n\nSource: ${absolute(entry.href)}\n\n${body}`
  await write(markdownPath(entry.href), markdown)
  documents.push({ ...entry, markdown })
}

const introduction = `# ${siteConfig.title}\n\n> ${siteConfig.description}\n\nPackage: \`${pkg.name}\` (documentation version: ${pkg.version}).\nInstall: \`npm install ${pkg.name}\`.\nThis maintained fork of \`react-truncate\` uses the \`${pkg.name}\` package name. Use its documented imports and version-specific APIs.\n\nReact peer dependency: \`${pkg.peerDependencies.react}\`; React DOM: \`${pkg.peerDependencies['react-dom']}\`.\n\nComponents: Truncate (multi-line text), MiddleTruncate (middle ellipsis), ShowMore (expand/collapse), TruncateGroup (whole items such as tags and avatars).\n\nDocumentation below includes API types, defaults, examples, limitations, and version notes. Interactive demos are linked to their HTML pages.\n`
const sections = source.getLocaleCodes().map((locale) => {
  const label =
    docsContentConfig.locales[locale as keyof typeof docsContentConfig.locales]
      .label
  return `## ${label}\n\n${documents
    .filter((entry) => entry.locale === locale)
    .map(
      (entry) =>
        `- [${entry.title}](${absolute(markdownPath(entry.href))}): ${entry.description}`,
    )
    .join('\n')}`
})
await write(
  'llms.txt',
  `${introduction}\n${sections.join('\n\n')}\n\n## Optional\n\n- [Full documentation](${absolute('/llms-full.txt')}): All English and Chinese pages in one file.\n- [Changelog](${pkg.repository.url}/blob/main/CHANGELOG.md): Release history.\n- [Repository](${pkg.repository.url}): Source code and issues.\n`,
)
await write(
  'llms-full.txt',
  `${introduction}\n${documents.map((entry) => `---\n\nLanguage: ${entry.locale}\n\n${entry.markdown}`).join('\n')}`,
)
await write(
  'robots.txt',
  `User-agent: *\nAllow: /\n\nSitemap: ${absolute('/sitemap.xml')}\n`,
)
const urls = entries.map((entry) => {
  const translations = source.getLocaleCodes().flatMap((locale) => {
    const translated = source.getEntry(locale, entry.slugSegments)
    return translated
      ? [
          `    <xhtml:link rel="alternate" hreflang="${xml(locale)}" href="${xml(absolute(`${translated.href.replace(/\/$/, '')}/`))}" />`,
        ]
      : []
  })
  return `  <url>\n    <loc>${xml(absolute(entry.href))}</loc>\n${translations.join('\n')}\n  </url>`
})
await write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
)
console.log(`Generated discovery files and ${documents.length} Markdown pages.`)
