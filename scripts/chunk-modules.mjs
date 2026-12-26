// A Vite plugin: writes which source modules each chunk renders to dist/.vite/chunks.json (never deployed or precached), so
// check-size.mjs can refuse a module that should load on demand in the initial JS. Add it to the web app's Vite config.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

/** @returns {import('vite').Plugin} */
export function chunkModules() {
  let root = ''
  return {
    name: 'chunk-modules',
    apply: 'build',
    configResolved(config) { root = config.root },
    writeBundle(options, bundle) {
      const chunks = {}
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') continue
        chunks[output.fileName] = Object.entries(output.modules)
          .filter(([id, module]) => module.renderedLength > 0 && !id.startsWith('\0'))
          .map(([id]) => relative(root, id.split('?')[0]).split(sep).join('/'))
      }
      const dir = join(options.dir ?? join(root, 'dist'), '.vite')
      mkdirSync(dir, { recursive: true })
      writeFileSync(join(dir, 'chunks.json'), `${JSON.stringify(chunks, null, 1)}\n`)
    },
  }
}
