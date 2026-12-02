import assert from 'node:assert/strict'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'
import { gzipSync } from 'node:zlib'
import React from 'react'
import * as ReactDOM from 'react-dom'
import { renderToString } from 'react-dom/server'
import { rolldown } from 'rolldown'
import ts from 'typescript'

const root = new URL('../../', import.meta.url)
const artifacts = new URL('smoke/.artifacts/package-verification/', root)
const packageName = '@re-dev/react-truncate'
const components = ['TruncateGroup', 'Truncate', 'MiddleTruncate', 'ShowMore']
const require = createRequire(import.meta.url)
const pkg = JSON.parse(await readFile(new URL('package.json', root), 'utf8'))
const sizes = (code) => ({
  raw: Buffer.byteLength(code),
  gzip: gzipSync(code).byteLength,
})

await mkdir(artifacts, { recursive: true })
assert.equal(pkg.sideEffects, false)
assert.deepEqual((await readdir(new URL('dist/', root))).sort(), [
  'index.cjs',
  'index.d.cts',
  'index.d.ts',
  'index.js',
  'index.mjs',
])

const distribution = []
for (const file of await readdir(new URL('dist/', root))) {
  const code = await readFile(new URL(`dist/${file}`, root), 'utf8')
  distribution.push({ file, ...sizes(code) })
  if (/\.(?:mjs|cjs|js)$/.test(file)) {
    assert.ok(code.startsWith('/**'), `${file}: missing banner`)
    for (const field of ['name', 'version', 'author', 'homepage', 'license']) {
      assert.ok(code.includes(pkg[field]), `${file}: missing ${field}`)
    }
    assert.ok(!code.includes('data-testid'), `${file}: leaked test attribute`)
  }
}

const esmCode = await readFile(new URL('dist/index.mjs', root), 'utf8')
const esmAst = ts.createSourceFile('index.mjs', esmCode, ts.ScriptTarget.Latest)
assert.equal(esmAst.statements[0].expression.text, 'use client')
const iifeCode = await readFile(new URL('dist/index.js', root), 'utf8')
assert.ok(iifeCode.includes('window.React'))
assert.ok(iifeCode.includes('window.ReactDOM'))
const browser = { window: { React, ReactDOM } }
runInNewContext(iifeCode, browser)

for (const [format, exports] of Object.entries({
  esm: await import(packageName),
  cjs: require(packageName),
  iife: browser.ReactTruncate,
})) {
  assert.deepEqual(Object.keys(exports).sort(), [...components].sort())
  assert.equal(exports.MiddleTruncate.displayName, 'MiddleTruncate')
  assert.equal(exports.ShowMore.displayName, 'ShowMore')
  for (const component of components) {
    const html = renderToString(
      React.createElement(exports[component], null, 'Package verification'),
    )
    assert.ok(html.length > 0, `${format}: ${component} failed to render`)
    assert.ok(!html.includes('data-testid'))
  }
}

const compilerOptions = {
  target: ts.ScriptTarget.ES2020,
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  strict: true,
  noEmit: true,
  skipLibCheck: false,
  types: [],
}
for (const extension of ['mts', 'cts']) {
  const fixture = new URL(`consumer.${extension}`, artifacts)
  await writeFile(
    fixture,
    `import { ${components.join(', ')}, type TruncateProps, type TruncateGroupProps, type MiddleTruncateProps, type ShowMoreProps } from '${packageName}'
import { createElement } from 'react'
const props = [{ children: 'text' }, { children: 'text' }, { children: 'text' }, { children: 'text' }] satisfies [TruncateProps, TruncateGroupProps, MiddleTruncateProps, ShowMoreProps]
createElement(Truncate, props[0])
createElement(TruncateGroup, props[1])
createElement(MiddleTruncate, props[2])
createElement(ShowMore, props[3])
`,
  )
  const program = ts.createProgram([fileURLToPath(fixture)], compilerOptions)
  const diagnostics = ts.getPreEmitDiagnostics(program)
  assert.equal(
    diagnostics.length,
    0,
    ts.formatDiagnosticsWithColorAndContext(diagnostics, {
      getCanonicalFileName: (file) => file,
      getCurrentDirectory: () => fileURLToPath(root),
      getNewLine: () => '\n',
    }),
  )
  const declaration = extension === 'cts' ? 'index.d.cts' : 'index.d.ts'
  assert.ok(
    program
      .getSourceFiles()
      .some((source) => source.fileName.endsWith(`/dist/${declaration}`)),
    `${extension}: incorrect declaration resolution`,
  )
}

const consumers = []
for (const name of [...components, 'All']) {
  const imported = name === 'All' ? components : [name]
  const retained = new Set(imported)
  if (retained.has('MiddleTruncate') || retained.has('ShowMore'))
    retained.add('Truncate')
  const entry = new URL(`${name}.entry.mjs`, artifacts)
  await writeFile(
    entry,
    `import { ${imported.join(', ')} } from '${packageName}';\nexport { ${imported.join(', ')} };\n`,
  )
  const bundle = await rolldown({
    input: fileURLToPath(entry),
    external: ['react', 'react-dom'],
    checks: { moduleLevelDirective: false },
  })
  try {
    const { output } = await bundle.write({
      format: 'esm',
      file: fileURLToPath(new URL(`${name}.mjs`, artifacts)),
      minify: false,
    })
    const code = output[0].code
    const ast = ts.createSourceFile(`${name}.mjs`, code, ts.ScriptTarget.Latest)
    const declarations = new Set()
    for (const statement of ast.statements) {
      if (ts.isVariableStatement(statement)) {
        for (const declaration of statement.declarationList.declarations) {
          if (ts.isIdentifier(declaration.name))
            declarations.add(declaration.name.text)
        }
      }
    }
    for (const component of components) {
      assert.equal(
        declarations.has(component),
        retained.has(component),
        `${name}: unexpected retention of ${component}`,
      )
    }
    for (const helper of [
      'getPlainTextTruncation',
      'getMarkupTruncation',
      'createTextMeasurer',
    ]) {
      assert.equal(
        declarations.has(helper),
        retained.has('Truncate'),
        `${name}: unexpected retention of ${helper}`,
      )
    }
    assert.equal(declarations.has('ToggleButton'), retained.has('ShowMore'))
    assert.equal(declarations.has('resultFor'), retained.has('TruncateGroup'))
    const exports = await import(
      pathToFileURL(fileURLToPath(new URL(`${name}.mjs`, artifacts))).href
    )
    assert.deepEqual(Object.keys(exports).sort(), [...imported].sort())
    consumers.push({
      name,
      ...sizes(code),
      retained: [...retained].join(', '),
      removed:
        components.filter((component) => !retained.has(component)).join(', ') ||
        '—',
    })
  } finally {
    await bundle.close()
  }
}

console.log('Distribution sizes (bytes)')
console.table(distribution)
console.log(
  'Rolldown consumer sizes (unminified bytes; React / ReactDOM external)',
)
console.table(consumers)
await writeFile(
  new URL('report.json', artifacts),
  `${JSON.stringify({ distribution, consumers }, null, 2)}\n`,
)
console.log(
  'ESM / CJS / IIFE runtime, displayName, test-id removal, NodeNext declarations and tree-shaking passed.',
)
