import type { DocsContentConfig, DocsSidebarConfigNode } from '@blackwork/docs'

const sidebar: DocsSidebarConfigNode[] = [
  {
    type: 'group',
    label: { en: 'Guides', zh: '指南' },
    items: [
      { type: 'item', href: '/guides/getting-started' },
      { type: 'item', href: '/guides/how-it-works' },
      { type: 'item', href: '/guides/faq' },
      { type: 'item', href: '/guides/about' },
    ],
  },
  {
    type: 'group',
    label: { en: 'Reference', zh: '参考' },
    items: [
      { type: 'item', href: '/reference/middle-truncate' },
      { type: 'item', href: '/reference/show-more' },
      { type: 'item', href: '/reference/truncate' },
      { type: 'item', href: '/reference/truncate-group' },
    ],
  },
  {
    type: 'group',
    label: { en: 'Release Notes', zh: '发行说明' },
    items: [
      {
        type: 'item',
        href: 'https://github.com/remanufacturing/react-truncate/blob/main/CHANGELOG.md',
        label: { en: 'Changelog', zh: '更新日志' },
      },
    ],
  },
]

export const docsContentConfig = {
  root: 'src/contents',
  defaultLocale: 'en',
  enableDefaultLocaleRedirect: false,
  locales: {
    en: { code: 'en', lang: 'en', label: 'English' },
    zh: { code: 'zh', lang: 'zh', label: '简体中文' },
  },
  sections: {
    guides: { layout: 'docs', sidebar },
    reference: { layout: 'docs', sidebar },
  },
} satisfies DocsContentConfig
