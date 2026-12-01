'use client'

import {
  type SearchClientResultItem,
  createSearchClient,
} from '@blackwork/search/browser'
import {
  Button,
  QuickSearchDialog,
  QuickSearchTrigger,
  useQuickSearchState,
} from 'blackwork'
import { Search } from 'lucide-react'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import type { DocsThemeHeaderActionsProps } from '@blackwork/docs/theme'

export function DocsHeaderSearchAction({
  localeLinks,
}: DocsThemeHeaderActionsProps) {
  const locale = localeLinks?.find((item) => item.current)?.locale ?? 'en'
  const chinese = locale === 'zh'
  const label = chinese ? '搜索文档' : 'Search docs'
  const { open, setOpen } = useQuickSearchState()
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<SearchClientResultItem[]>([])
  const [status, setStatus] = useState('')

  useEffect(() => {
    if (!open) {
      setQuery('')
      setItems([])
      return
    }
    const term = query.trim()
    if (term.length < 2) {
      setItems([])
      setStatus(
        chinese
          ? '至少输入 2 个字符后开始搜索。'
          : 'Type at least 2 characters to search the docs.',
      )
      return
    }
    let cancelled = false
    const client = createSearchClient()
    setItems([])
    setStatus(chinese ? '正在搜索文档…' : 'Searching docs…')
    const timer = setTimeout(() => {
      client
        .search(term, { filters: { locale } })
        .then((result) => {
          if (cancelled) return
          setItems(result.items)
          setStatus(
            chinese
              ? '当前语言下没有匹配结果。'
              : 'No matching pages found in this locale.',
          )
        })
        .catch(() => {
          if (!cancelled)
            setStatus(
              chinese
                ? '搜索索引暂不可用，请先构建网站。'
                : 'Search index unavailable. Build the static site first.',
            )
        })
    }, 150)
    return () => {
      cancelled = true
      clearTimeout(timer)
      client.destroy()
    }
  }, [query, open, locale, chinese])

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        aria-label={label}
        title={label}
        onClick={() => setOpen(true)}
      >
        <Search className="size-4" aria-hidden="true" />
      </Button>
      <QuickSearchTrigger
        className="hidden md:flex md:w-48"
        label={label}
        shortLabel={label}
        onClick={() => setOpen(true)}
      />
      <QuickSearchDialog open={open} onOpenChange={setOpen} ariaLabel={label}>
        <div className="p-4">
          <input
            aria-label={label}
            placeholder={label}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="border-input bg-background focus-visible:outline-ring h-10 w-full rounded-md border px-3 text-sm"
          />
          <div className="max-h-96 overflow-y-auto py-4" aria-live="polite">
            {items.length ? (
              <ul className="space-y-2">
                {items.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={item.url}
                      onClick={() => setOpen(false)}
                      className="hover:bg-accent focus-visible:outline-ring block rounded-md p-3"
                    >
                      <span className="block font-medium">
                        {item.title ?? item.url}
                      </span>
                      <span className="text-muted-foreground text-sm">
                        {item.url}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">{status}</p>
            )}
          </div>
        </div>
      </QuickSearchDialog>
    </>
  )
}
