import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { processExportedDocs } from '@blackwork/docs'
import { indexSite } from '@blackwork/search'

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
await processExportedDocs({ outDir: 'dist', rootDir })
const result = await indexSite({ site: resolve(rootDir, 'dist') })
if (result.indexingErrors.length || result.writeErrors.length) {
  throw new Error([...result.indexingErrors, ...result.writeErrors].join('\n'))
}
console.log(`Indexed ${result.pageCount} documentation pages.`)
