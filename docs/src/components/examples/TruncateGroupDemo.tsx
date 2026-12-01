'use client'

import { TruncateGroup, type TruncateGroupResult } from '@re-dev/react-truncate'
import { Badge } from 'blackwork'
import React, { useMemo, useState } from 'react'
import { EW } from './Widgets'
import type { Languages } from '@/i18n'

const labels = {
  en: [
    'React',
    'TypeScript',
    'UI',
    'Accessibility',
    'Documentation',
    'Testing',
    'Design systems',
    'Routing',
    'Internationalization',
    'Performance',
    'Themes',
    'Components',
  ],
  zh: [
    'React',
    'TypeScript',
    '界面',
    '无障碍访问',
    '开发文档',
    '测试',
    '设计系统',
    '路由',
    '国际化',
    '性能优化',
    '主题',
    '组件',
  ],
}

export function TruncateGroupDemo({ lang }: { lang: Languages }) {
  const [width, setWidth] = useState(100)
  const [custom, setCustom] = useState(false)
  const testId = `docs-truncate-group-demo-${lang}`
  const items = useMemo(
    () =>
      labels[lang].map((label) => (
        <Badge
          key={label}
          variant="outline"
          className="bg-background text-sm font-normal"
        >
          {label}
        </Badge>
      )),
    [lang],
  )
  const ellipsis = useMemo(
    () =>
      custom
        ? ({ hiddenCount }: TruncateGroupResult) => (
            <span className="text-muted-foreground px-1">
              {lang === 'zh'
                ? `还有 ${hiddenCount} 项`
                : `${hiddenCount} more items`}
            </span>
          )
        : undefined,
    [custom, lang],
  )

  return (
    <div className="not-prose" data-testid={testId}>
      <EW.Range
        lang={lang}
        labelKey="example.width"
        min={35}
        max={100}
        value={width}
        onChange={setWidth}
        data-testid={`${testId}-width`}
      />
      <EW.Switch
        lang={lang}
        labelKey="example.customIndicator"
        checked={custom}
        onChange={setCustom}
      />
      <EW.Container
        style={{ width: `${width}%` }}
        data-testid={`${testId}-container`}
      >
        <TruncateGroup
          className="text-sm leading-7"
          ellipsis={ellipsis}
          data-testid={`${testId}-content`}
        >
          {items}
        </TruncateGroup>
      </EW.Container>
    </div>
  )
}
