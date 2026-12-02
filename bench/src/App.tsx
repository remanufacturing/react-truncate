import React, { useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { type Root, createRoot } from 'react-dom/client'
import { Truncate, TruncateGroup } from '@re-dev/react-truncate'
import { getEnglishText, getGroupTags, getMixedText } from './data'

type Scenario =
  | 'native'
  | 'plain'
  | 'plainEnglish'
  | 'plainNoSeparator'
  | 'markup'
  | 'group'

interface BenchResult {
  samples: number[]
  nodes: number
  textLength: number
  cjkCount: number
  ellipsisCount: number
  measureCalls: number
  inlineElements: number
}

interface BenchApi {
  ready: true
  reset: () => Promise<void>
  mount: (options: {
    scenario: Scenario
    count: number
  }) => Promise<BenchResult>
  prepare: (options: { scenario: Scenario; count: number }) => Promise<void>
  resize: (options: { count: number; steps?: number }) => Promise<BenchResult>
}

interface BenchWindow extends Window {
  __CANVAS_MEASURE_CALLS__: number
}

declare global {
  interface Window {
    __BENCH__: BenchApi
  }
}

let activeRoot: Root | null = null
let activeHost: HTMLDivElement | null = null

const nextFrame = () =>
  new Promise<number>((resolve) => requestAnimationFrame(resolve))

const waitForLayout = async () => {
  await nextFrame()
  await nextFrame()
}

const waitForStableLayout = (host: HTMLElement) =>
  new Promise<void>((resolve) => {
    const observer = new MutationObserver(() => {
      stableFrames = 0
    })
    let stableFrames = 0
    const deadline = performance.now() + 2000

    observer.observe(host, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    })

    const check = () => {
      if (performance.now() >= deadline) {
        observer.disconnect()
        resolve()
        return
      }
      stableFrames += 1
      if (stableFrames >= 3) {
        observer.disconnect()
        resolve()
        return
      }
      requestAnimationFrame(check)
    }

    requestAnimationFrame(check)
  })

const reset = async () => {
  if (activeRoot) {
    activeRoot.unmount()
    activeRoot = null
  }
  activeHost?.replaceChildren()
  activeHost = null
  await waitForLayout()
}

const renderNative = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <div className="bench-item" data-bench-item key={index}>
      <p className="bench-native-clamp">{getMixedText(index)}</p>
    </div>
  ))

const renderPlain = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <div className="bench-item" data-bench-item key={index}>
      <Truncate lines={3}>{getMixedText(index)}</Truncate>
    </div>
  ))

const renderPlainEnglish = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <div className="bench-item" data-bench-item key={index}>
      <Truncate lines={3}>{getEnglishText(index)}</Truncate>
    </div>
  ))

const renderPlainNoSeparator = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <div className="bench-item" data-bench-item key={index}>
      <Truncate lines={3} separator="">
        {getMixedText(index)}
      </Truncate>
    </div>
  ))

const renderMarkup = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <div className="bench-item" data-bench-item key={index}>
      <Truncate lines={3} preserveMarkup>
        <strong className="bench-strong">Stable measurement</strong>{' '}
        <em className="bench-em">mixed inline styles</em>{' '}
        <a className="bench-link" href="https://truncate.js.org">
          Documentation
        </a>{' '}
        <code className="bench-code">preserveMarkup</code>{' '}
        <span>{getMixedText(index)} </span>
        <span>随后继续补充中文说明，确保内容明显超过三行。</span>
      </Truncate>
    </div>
  ))

const renderGroup = (count: number) =>
  Array.from({ length: count }, (_, index) => (
    <div className="bench-item" data-bench-item key={index}>
      <TruncateGroup lines={1}>
        {getGroupTags(index).map((tag) => (
          <span className="bench-tag" key={tag}>
            {tag}
          </span>
        ))}
      </TruncateGroup>
    </div>
  ))

const renderScenario = (scenario: Scenario, count: number) => {
  if (scenario === 'native') return renderNative(count)
  if (scenario === 'plain') return renderPlain(count)
  if (scenario === 'plainEnglish') return renderPlainEnglish(count)
  if (scenario === 'plainNoSeparator') return renderPlainNoSeparator(count)
  if (scenario === 'markup') return renderMarkup(count)
  return renderGroup(count)
}

const collectMeta = (host: HTMLElement, samples: number[]) => {
  const benchWindow = window as BenchWindow
  return {
    samples,
    nodes: host.querySelectorAll('*').length,
    textLength: host.textContent?.length ?? 0,
    cjkCount: (
      host.textContent?.match(
        /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu,
      ) ?? []
    ).length,
    ellipsisCount: Array.from(
      host.querySelectorAll<HTMLElement>('[data-bench-item]'),
    ).filter((item) => /…|\+\d+/.test(item.textContent ?? '')).length,
    measureCalls: benchWindow.__CANVAS_MEASURE_CALLS__,
    inlineElements: host.querySelectorAll(
      '.bench-link, .bench-strong, .bench-em, .bench-code',
    ).length,
  }
}

export const App = () => {
  const containerRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    window.__BENCH__ = {
      ready: true,
      reset,
      prepare: async ({ scenario, count }) => {
        await document.fonts.ready
        const host = document.createElement('div')
        host.className = 'bench-body'
        host.style.width = '640px'
        container.replaceChildren(host)
        activeHost = host

        const root = createRoot(host)
        activeRoot = root
        const benchWindow = window as BenchWindow
        benchWindow.__CANVAS_MEASURE_CALLS__ = 0
        flushSync(() => root.render(<>{renderScenario(scenario, count)}</>))
        await waitForStableLayout(host)
      },
      mount: async ({ scenario, count }) => {
        await document.fonts.ready
        const host = document.createElement('div')
        host.className = 'bench-body'
        host.style.width = '640px'
        container.replaceChildren(host)
        activeHost = host

        const root = createRoot(host)
        activeRoot = root
        const benchWindow = window as BenchWindow
        benchWindow.__CANVAS_MEASURE_CALLS__ = 0
        const started = performance.now()
        flushSync(() => root.render(<>{renderScenario(scenario, count)}</>))
        await waitForStableLayout(host)
        const end = await nextFrame()
        return collectMeta(host, [end - started])
      },
      resize: async ({ steps = 50 }) => {
        const host = activeHost
        if (!host) throw new Error('Call prepare before resize')

        const frameSamples: number[] = []
        for (let step = 0; step < steps; step += 1) {
          const width = 640 - (320 * (step + 1)) / steps
          const frameStart = performance.now()
          host.style.width = `${width}px`
          await waitForLayout()
          frameSamples.push(performance.now() - frameStart)
        }
        return collectMeta(host, frameSamples)
      },
    }

    return () => {
      delete (window as Partial<typeof window>).__BENCH__
    }
  }, [])

  return <div ref={containerRef} />
}
