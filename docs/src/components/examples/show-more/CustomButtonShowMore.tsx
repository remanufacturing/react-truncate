import {
  ShowMore,
  type ShowMoreRef,
  type ShowMoreToggleLinesFn,
} from '@re-dev/react-truncate'
import { ChevronDown, ChevronUp } from 'lucide-react'
import React, { useMemo, useRef, useState } from 'react'
import { EW } from '@/components/examples/Widgets'
import { Button } from '@/components/ui'
import { type Languages, useLang } from '@/i18n'
import { ShorterChineseStringText, ShorterStringText } from '../Data'

const IconButton: React.FC<{
  type: 'more' | 'less'
  isZh: boolean
  onClick: ShowMoreToggleLinesFn
}> = ({ type, isZh, onClick }) => {
  const Icon = useMemo(() => {
    if (type === 'less') {
      return ChevronUp
    }
    return ChevronDown
  }, [type])

  const prefix = useMemo(() => {
    return type === 'more' ? <span>…</span> : null
  }, [type])

  const label = useMemo(() => {
    if (isZh) {
      return type === 'more' ? '展开' : '收起'
    }

    return type === 'more' ? 'Show More' : 'Show Less'
  }, [isZh, type])

  return (
    <>
      {prefix}

      <Button
        className="ml-2 size-6 align-middle"
        variant="outline"
        size="icon"
        onClick={onClick}
        aria-label={label}
        title={label}
      >
        <Icon className="size-3.5" />
      </Button>
    </>
  )
}

export const CustomButtonShowMore: React.FC<{
  lang: Languages
}> = ({ lang }) => {
  const { isZh } = useLang(lang)

  const ref = useRef<ShowMoreRef>(null)
  const [expanded, setExpanded] = useState(false)
  const Text = isZh ? ShorterChineseStringText : ShorterStringText

  const toggleLines: ShowMoreToggleLinesFn = (e) => {
    ref.current?.toggleLines(e)
  }

  return (
    <EW.Container data-testid={`docs-custom-show-more-${lang}`}>
      <ShowMore
        ref={ref}
        lines={3}
        separator={isZh ? '' : ' '}
        more={<IconButton type="more" isZh={isZh} onClick={toggleLines} />}
        expanded={expanded}
        onToggle={setExpanded}
        less={<></>}
      >
        <Text
          action={
            expanded && (
              <IconButton type="less" isZh={isZh} onClick={toggleLines} />
            )
          }
        />
      </ShowMore>
    </EW.Container>
  )
}
