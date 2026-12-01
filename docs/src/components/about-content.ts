import { compile } from '@blackwork/machine/server'
import { en, zh } from '@re-dev/about'
import { cache } from 'react'
import type { Languages } from '@/i18n'

export const getAboutContent = cache((lang: Languages) => {
  const html = lang === 'zh' ? zh : en
  const source = html.replace(/<h2>([^<]+)<\/h2>/g, '\n\n## $1\n\n')
  return compile(source, { format: 'mdx', includeHtml: false })
})
