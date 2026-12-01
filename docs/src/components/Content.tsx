import { readFile } from 'node:fs/promises'
import {
  type DocsConfig,
  buildHeaderNavigation,
  buildLocaleLinks,
  createDocsSource,
} from '@blackwork/docs'
import {
  DefaultDocsHeader,
  DefaultDocsLink,
  createHomeData,
} from '@blackwork/docs/theme'
import { compile } from '@blackwork/machine/server'
import { Button, Card, CardContent, CardHeader, CardTitle } from 'blackwork/rsc'
import { ArrowRight, FilePlus, Menu, Pencil } from 'lucide-react'
import React, { type PropsWithChildren } from 'react'
import { DocsHeaderSearchAction } from '@/search/docs-search'
import { getAboutContent } from './about-content'
import type { Languages } from '@/i18n'

export async function About({ lang }: { lang: Languages }) {
  const content = await getAboutContent(lang)
  return content.jsxElement
}

export async function HomePage({
  config,
  locale,
}: {
  config: DocsConfig
  locale: string
}) {
  const docsSource = createDocsSource({ config, rootDir: '.' })
  const entry = docsSource.getEntry(locale, [])!
  const localeLinks = buildLocaleLinks({ config, entry, source: docsSource })
  const navigation = buildHeaderNavigation({
    config,
    locale,
    source: docsSource,
    currentHref: entry.href,
  })
  const home = createHomeData({ config, locale, source: docsSource })
  const label = (value: string | Record<string, string> | undefined) =>
    typeof value === 'string' ? value : (value?.[locale] ?? value?.en ?? '')
  const source = await readFile(
    `src/contents/${locale === 'zh' ? 'zh' : 'en'}/index.mdx`,
    'utf8',
  )
  const content = await compile(source, {
    format: 'mdx',
    includeHtml: false,
    components: { CardGrid, FeatureCard },
  })
  return (
    <>
      <DefaultDocsHeader
        homeHref={entry.href}
        siteTitle="React Truncate"
        localeLinks={localeLinks}
        navigation={navigation}
        socialLinks={[
          {
            type: 'github',
            link: 'https://github.com/remanufacturing/react-truncate',
          },
        ]}
        labels={{
          changeLanguage: label(config.theme?.labels?.changeLanguage),
          toggleTheme: label(config.theme?.labels?.toggleTheme),
          openSiteNavigation: label(config.theme?.labels?.openSiteNavigation),
          primaryNavigation: label(config.theme?.labels?.primaryNavigation),
        }}
        headerActions={
          <DocsHeaderSearchAction
            localeLinks={localeLinks}
            homeHref={entry.href}
            navigation={navigation}
            siteTitle="React Truncate"
          />
        }
      />
      <main
        data-docs-region="home-shell"
        data-pagefind-body
        className="home-page mx-auto w-full max-w-[70.5rem] px-4 pb-32 pt-6 sm:px-6"
      >
        <span hidden data-pagefind-filter={`locale:${locale}`} />
        <section
          data-docs-region="home-hero"
          className="grid items-center gap-4 pb-6 text-center md:grid-cols-[7fr_4fr] md:gap-[3%] md:py-[7.25rem] md:text-left"
        >
          <img
            src="/logo.svg"
            alt="React Truncate"
            className="mx-auto aspect-square w-full max-w-[15.625rem] md:order-2 md:max-w-none"
          />
          <div className="flex flex-col gap-6 md:order-1">
            <h1 className="text-balance text-3xl font-semibold leading-tight md:text-[4rem]">
              {home.title}
            </h1>
            <p className="text-muted-foreground text-pretty text-base leading-7 md:text-xl md:leading-9">
              {home.description}
            </p>
            <Button
              asChild
              size="lg"
              className="home-start self-center rounded-full text-base md:self-start"
            >
              <DefaultDocsLink href={home.primaryAction.href}>
                {home.primaryAction.label}
                <ArrowRight className="ml-2 size-4" aria-hidden="true" />
              </DefaultDocsLink>
            </Button>
          </div>
        </section>
        <section className="prose dark:prose-invert max-w-none [&>h2]:my-4 [&>h2]:text-3xl [&>h2]:leading-tight md:[&>h2]:text-4xl">
          {content.jsxElement}
        </section>
      </main>
    </>
  )
}

export function CardGrid({ children }: PropsWithChildren) {
  return (
    <div className="not-prose grid gap-4 md:grid-cols-2 md:gap-6 md:pb-20 md:[&>*:nth-child(even)]:translate-y-20">
      {children}
    </div>
  )
}

export function FeatureCard({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  return (
    <Card className="home-feature flex flex-col gap-4 rounded-none p-4 shadow-none md:p-10">
      <CardHeader className="p-0">
        <CardTitle className="flex items-center gap-4 text-xl md:text-2xl">
          <FeatureIcon title={title} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="[&_code]:bg-muted text-pretty p-0 text-base leading-7 [&_code]:px-1 [&_code]:text-sm [&_p]:m-0">
        {children}
      </CardContent>
    </Card>
  )
}

function FeatureIcon({ title }: { title: string }) {
  const Icon =
    title === 'ShowMore' ? Menu : title === 'MiddleTruncate' ? FilePlus : Pencil
  return (
    <Icon
      className="border-border bg-muted size-8 shrink-0 rounded border p-1.5"
      aria-hidden="true"
    />
  )
}
