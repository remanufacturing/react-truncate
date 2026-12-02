import { createBaseConfig } from '@bassist/build-config/tsdown'
import { type Rolldown, defineConfig } from 'tsdown'
import ts from 'typescript'
import pkg from './package.json' with { type: 'json' }

const baseConfig = createBaseConfig({
  pkg,
  globalName: 'ReactTruncate',
})

const removeTestIds: Rolldown.Plugin = {
  name: 'remove-test-ids',
  transform: {
    filter: { id: /\.tsx$/ },
    handler(code, id) {
      const source = ts.createSourceFile(
        id,
        code,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      )
      const ranges: [number, number][] = []
      const visit = (node: ts.Node) => {
        if (
          ts.isJsxAttribute(node) &&
          node.name.getText(source) === 'data-testid'
        ) {
          ranges.push([node.getFullStart(), node.getEnd()])
        }
        ts.forEachChild(node, visit)
      }
      visit(source)
      for (const [start, end] of ranges.reverse()) {
        code = code.slice(0, start) + code.slice(end)
      }
      return { code, map: null }
    },
  },
}

export default defineConfig({
  ...baseConfig,
  platform: 'neutral',
  deps: { neverBundle: ['react', 'react-dom'] },
  plugins: [removeTestIds],
  inputOptions: { transform: { jsx: { runtime: 'classic' } } },
  checks: { moduleLevelDirective: false, configurationFieldConflict: false },
  format: {
    esm: { minify: false, dts: true },
    cjs: { minify: true, dts: true },
    iife: {
      minify: true,
      dts: false,
      globalName: 'ReactTruncate',
      outputOptions: {
        entryFileNames: 'index.js',
        globals: { react: 'window.React', 'react-dom': 'window.ReactDOM' },
      },
    },
  },
  outExtensions: ({ format }) => ({
    js: format === 'es' ? '.mjs' : format === 'cjs' ? '.cjs' : '.js',
    dts: format === 'cjs' ? '.d.cts' : '.d.ts',
  }),
})
