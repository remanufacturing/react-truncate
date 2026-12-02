export const ENGLISH_LONG_TEXT = [
  'Truncation should stay predictable when a sentence keeps growing and the available width keeps shrinking.',
  'A production card often mixes product names, short labels, and long explanatory copy in the same paragraph.',
  'Repeated measurements must remain stable across resize frames so the visible result does not flicker.',
  'The benchmark renders the same English text for every card so each sample starts from identical input.',
].join(' ')

export const CHINESE_LONG_TEXT =
  '这是一段用于性能基线测试的中英文混排长文本，内容模拟真实卡片中较长的业务描述。' +
  '组件需要在不同容器宽度下稳定裁剪，并在连续调整窗口大小时保持可见行数不跳变。' +
  '为了覆盖中文原生换行和英文空格分词两种情况，这里同时包含 English words、数字 2026 以及常见标点。'

export const MIXED_LONG_TEXT = `${ENGLISH_LONG_TEXT} ${CHINESE_LONG_TEXT}`

export const GROUP_TAGS = [
  'React',
  'TypeScript',
  'Playwright',
  'Chromium',
  'Performance',
  'Baseline',
  'Canvas',
  'Layout',
  'Typography',
  'Resize',
  '中文标签',
  '性能基线',
]

export const getMixedText = (index: number) =>
  `${MIXED_LONG_TEXT} Card ${String(index + 1).padStart(3, '0')}`

export const getEnglishText = (index: number) =>
  `${ENGLISH_LONG_TEXT} Card ${String(index + 1).padStart(3, '0')}`

export const getGroupTags = (index: number) =>
  GROUP_TAGS.map((tag) => `${tag}·${index + 1}`)
