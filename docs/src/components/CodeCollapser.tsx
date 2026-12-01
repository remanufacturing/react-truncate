'use client'

import {
  Button,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from 'blackwork'
import { ChevronRight } from 'lucide-react'
import React, { useMemo, useState } from 'react'
import { type Languages, getTranslation } from '@/i18n'

export const CodeCollapser: React.FC<{
  open?: boolean
  lang: Languages
  children: React.ReactNode
}> = ({ lang, open: defaultOpen = false, children }) => {
  const [open, setOpen] = useState(defaultOpen)

  const summary = useMemo(() => {
    const action = getTranslation(
      lang,
      open ? 'collapser.collapse' : 'collapser.expand',
    )
    const separator = getTranslation(lang, 'separator')
    const name = getTranslation(lang, 'collapser.name')
    return `${action}${separator}${name}`
  }, [lang, open])

  return (
    <Collapsible
      data-testid="demo-code"
      className="border-border my-6 w-full border-l-2 pl-2"
      open={open}
      onOpenChange={setOpen}
    >
      <CollapsibleTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1 px-1 text-base"
        >
          <ChevronRight
            aria-hidden="true"
            className={open ? 'size-4 rotate-90' : 'size-4'}
          />
          {summary}
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  )
}
