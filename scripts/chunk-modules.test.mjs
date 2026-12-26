import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { lazyInInitial } from './check-size.mjs'
import { chunkModules } from './chunk-modules.mjs'

test('it writes the map check-size reads: what each chunk renders, and nothing a chunk only mentions', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'chunk-modules-'))
  t.after(() => rm(root, { recursive: true, force: true })) // Only this freshly created fixture directory.
  const plugin = chunkModules()
  plugin.configResolved({ root })
  plugin.writeBundle({ dir: join(root, 'dist') }, {
    'assets/main.js': {
      type: 'chunk', fileName: 'assets/main.js',
      modules: {
        [join(root, 'src/main.tsx')]: { renderedLength: 10 },
        [join(root, 'src/scene/engine.ts?worker')]: { renderedLength: 5 },
        [join(root, 'src/types.ts')]: { renderedLength: 0 },
        '\0virtual:pwa': { renderedLength: 4 },
      },
    },
    'assets/main.css': { type: 'asset', fileName: 'assets/main.css' },
  })
  const chunks = JSON.parse(await readFile(join(root, 'dist/.vite/chunks.json'), 'utf8'))
  assert.deepEqual(chunks, { 'assets/main.js': ['src/main.tsx', 'src/scene/engine.ts'] })
  assert.deepEqual(lazyInInitial(chunks, ['assets/main.js'], ['src/scene/engine.ts']), ['src/scene/engine.ts (assets/main.js)'])
})
