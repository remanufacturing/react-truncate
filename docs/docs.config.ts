import { defineDocsConfig } from '@blackwork/docs'
import { docsContentConfig } from './content.config'
import { AppliesTo, RelatedIssues } from './src/components/AppliesTo'
import { CodeCollapser } from './src/components/CodeCollapser'
import { About, CardGrid, FeatureCard } from './src/components/Content'
import { TabItem, Tabs } from './src/components/ContentTabs'
import { Developer } from './src/components/Developer'
import { Contributors, StatisticalData } from './src/components/StatisticalData'
import { TruncateGroupDemo } from './src/components/examples/TruncateGroupDemo'
import { ControllableMiddleTruncate } from './src/components/examples/middle-truncate'
import {
  BasicShowMore,
  ControllableShowMore,
  CustomButtonShowMore,
  DialogShowMore,
  TooltipShowMore,
} from './src/components/examples/show-more'
import { DocsHeaderSearchAction } from './src/search/docs-search'

export const docsConfig = defineDocsConfig({
  content: docsContentConfig,
  site: {
    title: 'React Truncate',
    url: 'https://truncate.js.org',
    description:
      'Provides `Truncate`, `MiddleTruncate` and `ShowMore` React components for truncating multi-line spans and adding an ellipsis.',
  },
  home: {
    title: 'React Truncate',
    badge: false,
    eyebrow: false,
    highlights: false,
    description: {
      en: 'Provides `Truncate`, `MiddleTruncate` and `ShowMore` React components for truncating multi-line spans and adding an ellipsis.',
      zh: '提供 `Truncate`、`MiddleTruncate` 和 `ShowMore` React 组件，用于截断多行跨度并添加省略号。',
    },
    primaryAction: {
      href: '/guides/getting-started',
      label: { en: 'Getting Started', zh: '开始' },
    },
  },
  theme: {
    labels: {
      changeLanguage: { en: 'Change language', zh: '切换语言' },
      documentationPages: { en: 'Documentation pages', zh: '文档页面' },
      documentPager: { en: 'Document pager', zh: '文档翻页' },
      next: { en: 'Next', zh: '下一页' },
      previous: { en: 'Previous', zh: '上一页' },
      openSectionNavigation: {
        en: 'Open section navigation',
        zh: '打开章节导航',
      },
      openSiteNavigation: { en: 'Open site navigation', zh: '打开网站导航' },
      primaryNavigation: { en: 'Primary navigation', zh: '主导航' },
      scrollToTop: { en: 'Scroll to top', zh: '回到顶部' },
      sections: { en: 'Sections', zh: '章节' },
      toggleTheme: { en: 'Toggle theme', zh: '切换主题' },
    },
    toc: {
      title: { en: 'On This Page', zh: '本页内容' },
      openLabel: { en: 'Open table of contents', zh: '打开本页目录' },
      expandLabel: { en: 'Expand table of contents', zh: '展开本页目录' },
      collapseLabel: { en: 'Collapse table of contents', zh: '收起本页目录' },
    },
    nav: [
      { href: '/guides/getting-started', label: { en: 'Guides', zh: '指南' } },
      { href: '/reference/truncate', label: { en: 'Reference', zh: '参考' } },
    ],
    socialLinks: [
      {
        type: 'github',
        link: 'https://github.com/remanufacturing/react-truncate',
        label: 'GitHub',
      },
    ],
  },
  mdx: {
    components: {
      About,
      CardGrid,
      FeatureCard,
      Tabs,
      TabItem,
      CodeCollapser,
      Developer,
      StatisticalData,
      Contributors,
      AppliesTo,
      RelatedIssues,
      ControllableMiddleTruncate,
      BasicShowMore,
      ControllableShowMore,
      CustomButtonShowMore,
      DialogShowMore,
      TooltipShowMore,
      TruncateGroupDemo,
    },
  },
  slots: { headerActions: DocsHeaderSearchAction },
})
