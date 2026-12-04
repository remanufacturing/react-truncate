import { readFile } from 'node:fs/promises'
import {
  createDocsSource,
  generateMetadata as generateDocsMetadata,
  generateStaticParams as generateDocsStaticParams,
  resolveDocsRoute,
} from '@blackwork/docs'
import { mergeDocsComponents } from '@blackwork/docs/runtime'
import { DefaultDocsShell } from '@blackwork/docs/theme'
import { compile } from '@blackwork/machine/server'
import { notFound, redirect } from 'next/navigation'
import React from 'react'
import { HomePage } from '@/components/Content'
import { getAboutContent } from '@/components/about-content'
import { docsConfig } from '../../../docs.config'
import { siteConfig } from '../../../site.config'

export const dynamicParams = false

export async function generateStaticParams() {
  const params = await generateDocsStaticParams({
    config: docsConfig,
    rootDir: '.',
  })
  return params.map((item) => ({ slug: item.slug ?? [] }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug?: string[] }>
}): Promise<import('next').Metadata> {
  const metadata = await generateDocsMetadata({
    config: docsConfig,
    params,
    rootDir: '.',
  })
  const title =
    metadata.title === `${siteConfig.title} | ${siteConfig.title}`
      ? siteConfig.title
      : metadata.title
  const image = `${siteConfig.url}/og-image.jpg`
  return {
    ...metadata,
    title,
    alternates: {
      ...metadata.alternates,
      types: {
        'text/markdown': `${String(metadata.alternates?.canonical).replace(/\/?$/, '/')}index.md`,
      },
    },
    icons: { icon: '/favicon.ico' },
    openGraph: {
      title,
      description: metadata.description,
      url: metadata.alternates?.canonical,
      images: [image],
      type: 'website',
    },
    twitter: {
      title,
      description: metadata.description,
      card: 'summary_large_image',
      images: [image],
    },
  }
}

export default async function DocsRoutePage({
  params,
}: {
  params: Promise<{ slug?: string[] }>
}) {
  const { slug = [] } = await params
  if (slug.length === 0 || (slug.length === 1 && slug[0] === 'zh')) {
    return <HomePage config={docsConfig} locale={slug[0] ?? 'en'} />
  }
  const source = createDocsSource({ config: docsConfig, rootDir: '.' })
  const resolution = resolveDocsRoute({ source, params: { slug } })
  if (resolution.kind === 'notFound') notFound()
  if (resolution.kind === 'redirect') redirect(resolution.href)
  const { entry } = resolution
  const compiled = await compile(await readFile(entry.sourcePath, 'utf8'), {
    format: entry.format === 'mdx' ? 'mdx' : 'markdown',
    includeHtml: false,
    components: mergeDocsComponents(docsConfig.mdx.components),
  })
  const contentHeadings =
    entry.slugSegments.join('/') === 'guides/about'
      ? (await getAboutContent(entry.locale === 'zh' ? 'zh' : 'en')).headings
      : compiled.headings
  const headings =
    entry.frontmatter.tableOfContents === false
      ? []
      : [
          {
            depth: 2,
            id: '_top',
            value: entry.locale === 'zh' ? '概述' : 'Overview',
          },
          ...contentHeadings,
        ]
  return (
    <div id="_top">
      <DefaultDocsShell
        config={docsConfig}
        source={source}
        entry={{ ...entry, description: '' }}
        headings={headings}
      >
        {compiled.jsxElement}
      </DefaultDocsShell>
    </div>
  )
}
