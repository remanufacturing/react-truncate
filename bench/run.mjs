import { execSync, spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '..')
const PORT = 4179
const WARMUP_ROUNDS = 2
const SAMPLE_ROUNDS = 10
const VIEWPORT = { width: 1440, height: 900 }
const RESIZE_STEPS = 50

const scenarios = [
  {
    id: 'native',
    label: '`-webkit-line-clamp`',
    profile: 'mixed (CJK)',
    branch: 'native CSS',
  },
  {
    id: 'plain',
    label: '`<Truncate lines={3} />`',
    profile: 'mixed (CJK)',
    branch: 'browser-text (CJK DOM)',
  },
  {
    id: 'plainEnglish',
    label: '`<Truncate lines={3} />` (pure English)',
    profile: 'pure English',
    branch: 'plain text (Canvas)',
  },
  {
    id: 'plainNoSeparator',
    label: '`<Truncate lines={3} separator="" />` (mixed)',
    profile: 'mixed (CJK), separator=""',
    branch: 'plain text (Canvas)',
  },
  {
    id: 'markup',
    label: '`<Truncate lines={3} preserveMarkup />`',
    profile: 'mixed + inline markup',
    branch: 'markup (DOM height search)',
  },
  {
    id: 'group',
    label: '`<TruncateGroup lines={1} />` (12 tags)',
    profile: '12 tags',
    branch: 'group (DOM reflow)',
  },
]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const waitForServer = async (url) => {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // Retry until Vite is ready.
    }
    await sleep(250)
  }
  throw new Error(`Vite server did not start at ${url}`)
}

const percentile = (values, p) => {
  const sorted = [...values].sort((a, b) => a - b)
  if (!sorted.length) return 0
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  )
  return sorted[index]
}

const readMetrics = async (cdp) => {
  const { metrics } = await cdp.send('Performance.getMetrics')
  const read = (name) =>
    metrics.find((metric) => metric.name === name)?.value ?? 0
  return {
    layout: read('LayoutCount'),
    style: read('RecalcStyleCount'),
    task: read('TaskDuration'),
  }
}

const format = (value) => value.toFixed(2)

const main = async () => {
  execSync('pnpm build:lib', { cwd: repoRoot, stdio: 'inherit' })

  const distFiles = ['index.mjs', 'index.cjs', 'index.js']
  const packageJson = JSON.parse(
    await readFile(path.join(repoRoot, 'package.json'), 'utf8'),
  )
  const bundle = await Promise.all(
    distFiles.map(async (file) => {
      const content = await readFile(path.join(repoRoot, 'dist', file))
      return {
        file: `dist/${file}`,
        raw: content.byteLength,
        gzip: gzipSync(content).byteLength,
      }
    }),
  )

  const server = spawn(
    'pnpm',
    [
      'exec',
      'vite',
      '--config',
      'bench/vite.config.ts',
      '--host',
      '127.0.0.1',
      '--port',
      String(PORT),
      '--strictPort',
    ],
    { cwd: repoRoot, detached: true, stdio: 'ignore' },
  )
  server.unref()

  try {
    await waitForServer(`http://127.0.0.1:${PORT}/`)
    const browser = await chromium.launch({ headless: true })
    const context = await browser.newContext({ viewport: VIEWPORT })
    const page = await context.newPage()
    await page.goto(`http://127.0.0.1:${PORT}/`)
    await page.waitForFunction(() => window.__BENCH__?.ready === true)

    const cdp = await context.newCDPSession(page)
    await cdp.send('Performance.enable')

    const mountResults = []
    const layoutResults = []
    const resizeResults = []
    const diagnostics = []

    for (const scenario of scenarios) {
      for (const count of [1, 100]) {
        const rounds = []
        let meta = {
          nodes: 0,
          textLength: 0,
          cjkCount: 0,
          ellipsisCount: 0,
          measureCalls: 0,
          inlineElements: 0,
        }
        for (let round = 0; round < WARMUP_ROUNDS + SAMPLE_ROUNDS; round += 1) {
          await page.evaluate(() => window.__BENCH__.reset())
          const before = await readMetrics(cdp)
          const result = await page.evaluate(
            ({ scenario, count }) =>
              window.__BENCH__.mount({ scenario, count }),
            { scenario: scenario.id, count },
          )
          const after = await readMetrics(cdp)
          meta = {
            nodes: result.nodes,
            textLength: result.textLength,
            cjkCount: result.cjkCount,
            ellipsisCount: result.ellipsisCount,
            measureCalls: result.measureCalls,
            inlineElements: result.inlineElements,
          }
          if (round >= WARMUP_ROUNDS) {
            rounds.push({
              duration: result.samples[0],
              layout: after.layout - before.layout,
              style: after.style - before.style,
              task: (after.task - before.task) * 1000,
            })
          }
        }
        const durations = rounds.map((round) => round.duration)
        mountResults.push({
          scenario,
          count,
          nodes: meta.nodes,
          textLength: meta.textLength,
          ellipsisCount: meta.ellipsisCount,
          measureCalls: meta.measureCalls,
          p50: percentile(durations, 50),
          p95: percentile(durations, 95),
          taskP50: percentile(
            rounds.map((round) => round.task),
            50,
          ),
          taskP95: percentile(
            rounds.map((round) => round.task),
            95,
          ),
        })
        diagnostics.push({
          scenario: scenario.label,
          profile: scenario.profile,
          branch: scenario.branch,
          items: count,
          textLength: meta.textLength,
          cjkCount: meta.cjkCount,
          truncationHits: meta.ellipsisCount,
          measureCalls: meta.measureCalls,
          inlineElements: meta.inlineElements,
        })
        if (count === 100) {
          layoutResults.push({
            scenario,
            layout:
              rounds.reduce((sum, round) => sum + round.layout, 0) /
              rounds.length,
            style:
              rounds.reduce((sum, round) => sum + round.style, 0) /
              rounds.length,
            measureCalls: meta.measureCalls,
          })
        }
      }

      for (const count of [1, 20]) {
        const rounds = []
        const cpuRounds = []
        for (let round = 0; round < WARMUP_ROUNDS + SAMPLE_ROUNDS; round += 1) {
          await page.evaluate(() => window.__BENCH__.reset())
          await page.evaluate(
            ({ scenario, count }) =>
              window.__BENCH__.prepare({ scenario, count }),
            { scenario: scenario.id, count },
          )
          const before = await readMetrics(cdp)
          const result = await page.evaluate(
            ({ steps }) => window.__BENCH__.resize({ steps }),
            { steps: RESIZE_STEPS },
          )
          const after = await readMetrics(cdp)
          if (round >= WARMUP_ROUNDS) {
            rounds.push(result.samples)
            cpuRounds.push(((after.task - before.task) * 1000) / RESIZE_STEPS)
          }
        }
        const allSteps = rounds.flat()
        resizeResults.push({
          scenario,
          count,
          steps: allSteps.length,
          wallP50: percentile(allSteps, 50),
          avg:
            allSteps.reduce((sum, value) => sum + value, 0) / allSteps.length,
          p95: percentile(allSteps, 95),
          cpuP50: percentile(cpuRounds, 50),
          cpuP95: percentile(cpuRounds, 95),
        })
      }
    }

    const cpu = os.cpus()[0]?.model ?? 'unknown'
    const chromiumVersion = browser.version()

    console.log('\n## Environment\n')
    console.log(`- OS: ${os.type()} ${os.release()} (${os.arch()})`)
    console.log(`- CPU: ${cpu} (${os.cpus().length} logical cores)`)
    console.log(`- Node: ${process.version}`)
    console.log(
      `- Chromium: ${chromiumVersion} (Playwright Chromium, headless)`,
    )
    console.log(`- Viewport: ${VIEWPORT.width} x ${VIEWPORT.height}`)
    console.log(
      `- Sampling: ${WARMUP_ROUNDS} warm-up rounds + ${SAMPLE_ROUNDS} recorded rounds`,
    )
    console.log(`- Resize steps: ${RESIZE_STEPS} per round (640px to 320px)`)

    console.log('\n## Diagnostic coverage\n')
    console.log(
      '| Scenario | Input profile | Render branch | Items | DOM text chars | DOM text CJK chars | Truncated cards | measureText calls | Visible inline elements |',
    )
    console.log('| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |')
    for (const row of diagnostics) {
      console.log(
        `| ${row.scenario} | ${row.profile} | ${row.branch} | ${row.items} | ${row.textLength} | ${row.cjkCount} | ${row.truncationHits} | ${row.measureCalls} | ${row.inlineElements} |`,
      )
    }

    console.log('\n## First mount (wall clock, ms)\n')
    console.log(
      '| Scenario | Items | P50 | P95 | CPU task P50 | CPU task P95 |',
    )
    console.log('| --- | ---: | ---: | ---: | ---: | ---: |')
    for (const result of mountResults) {
      console.log(
        `| ${result.scenario.label} | ${result.count} | ${format(result.p50)} | ${format(result.p95)} | ${format(result.taskP50)} | ${format(result.taskP95)} |`,
      )
    }

    console.log('\n## Resize (ms per step, wall clock)\n')
    console.log(
      '| Scenario | Items | Pooled steps | Wall P50 | Wall P95 | CPU P50 | CPU P95 |',
    )
    console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: |')
    for (const result of resizeResults) {
      console.log(
        `| ${result.scenario.label} | ${result.count} | ${result.steps} | ${format(result.wallP50)} | ${format(result.p95)} | ${format(result.cpuP50)} | ${format(result.cpuP95)} |`,
      )
    }

    console.log('\n## Layout / style recalculation at 100 items\n')
    console.log(
      '| Scenario | LayoutCount | RecalcStyleCount | measureText calls |',
    )
    console.log('| --- | ---: | ---: | ---: |')
    for (const result of layoutResults) {
      console.log(
        `| ${result.scenario.label} | ${format(result.layout)} | ${format(result.style)} | ${result.measureCalls} |`,
      )
    }

    console.log('\n## Bundle size\n')
    console.log('| File | Raw | Gzip |')
    console.log('| --- | ---: | ---: |')
    for (const entry of bundle) {
      console.log(
        `| ${entry.file} | ${(entry.raw / 1024).toFixed(2)} KiB | ${(entry.gzip / 1024).toFixed(2)} KiB |`,
      )
    }
    console.log(
      `\n- Runtime dependencies: ${Object.keys(packageJson.dependencies ?? {}).length === 0 ? 'none (empty)' : Object.keys(packageJson.dependencies).join(', ')}`,
    )
    console.log(
      `- Peer dependencies: ${Object.keys(packageJson.peerDependencies ?? {}).join(', ')}`,
    )

    await browser.close()
  } finally {
    try {
      process.kill(-server.pid, 'SIGTERM')
    } catch {
      try {
        process.kill(server.pid, 'SIGTERM')
      } catch {
        // The server may already have exited.
      }
    }
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
