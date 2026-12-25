import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join, relative, resolve, sep } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const buildId = (process.env.VITE_APP_BUILD_ID ?? process.env.GITHUB_SHA ?? 'local').slice(0, 12)

/** Writes which source modules each chunk renders to dist/.vite/chunks.json (never deployed or precached), so the size
 * check can refuse a lazy module in the initial JS (scripts/check-size.mjs, copied from uma-rpg). */
function chunkModules(): Plugin {
  let root = ''
  return {
    name: 'quest-chunk-modules',
    apply: 'build',
    configResolved(config) { root = config.root },
    writeBundle(options, bundle) {
      const chunks: Record<string, string[]> = {}
      for (const output of Object.values(bundle)) {
        if (output.type !== 'chunk') continue
        chunks[output.fileName] = Object.entries(output.modules).filter(([id, m]) => m.renderedLength > 0 && !id.startsWith('\0'))
          .map(([id]) => relative(root, id.split('?')[0]!).split(sep).join('/'))
      }
      const dir = join(options.dir ?? join(root, 'dist'), '.vite')
      mkdirSync(dir, { recursive: true })
      writeFileSync(join(dir, 'chunks.json'), `${JSON.stringify(chunks, null, 1)}\n`)
    },
  }
}

/** Writes every JS chunk's gzip size to dist/build-sizes.json, by file name, so a measured play records the sizes of the
 * chunks it loaded (R17, Q4). Served beside the app, not precached. */
function buildSizes(): Plugin {
  return {
    name: 'quest-build-sizes',
    apply: 'build',
    writeBundle(options, bundle) {
      const sizes: Record<string, number> = {}
      for (const output of Object.values(bundle)) {
        if (output.type === 'chunk') sizes[output.fileName.split('/').pop()!] = gzipSync(output.code).byteLength
      }
      writeFileSync(join(options.dir ?? 'dist', 'build-sizes.json'), `${JSON.stringify(sizes)}\n`)
    },
  }
}

export default defineConfig(({ mode }) => {
  const privateRelease = mode === 'development' && existsSync(resolve(process.cwd(),
    process.env.UMA_PLATFORM_GAME_RELEASES ?? '../../../uma-platform/content/authoring/game-releases', 'uma-quest/elarion/canon/index.json'))
  // A production build without the Firebase web config would run signed out and every API call would get a 401
  // (uma-rpg D42). Fail the build instead: apps/web/.env.production is committed.
  if (mode === 'production') {
    const env = loadEnv(mode, process.cwd(), 'VITE_')
    const missing = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID'].filter((k) => !env[k])
    if (missing.length > 0) throw new Error(`Production build is missing ${missing.join(', ')} (apps/web/.env.production)`)
  }
  return {
    define: { __APP_BUILD_ID__: JSON.stringify(buildId) },
    plugins: [
      react(),
      tailwindcss(),
      chunkModules(),
      buildSizes(),
      VitePWA({
        // The kit's "Update ready · Restart" prompt instead of a silent reload (watchAppUpdates in main.tsx).
        registerType: 'prompt',
        injectRegister: null,
        includeAssets: ['icons/uma-quest-v1-64.png', 'icons/uma-quest-v1-touch-180.png'],
        includeManifestIcons: false,
        manifest: {
          name: 'Uma Quest',
          short_name: 'Uma Quest',
          description: 'Personal HD-2D travelers RPG',
          display: 'standalone',
          // iOS can't lock a web app's orientation; the turned stage (Q4, NG6) draws landscape either way.
          orientation: 'any',
          start_url: '/',
          background_color: '#0f1620',
          theme_color: '#0f1620',
          icons: [
            { src: '/icons/uma-quest-v1-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/uma-quest-v1-512.png', sizes: '512x512', type: 'image/png' },
            { src: '/icons/uma-quest-v1-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          // The large install icons load on demand.
          globIgnores: ['**/node_modules/**/*', 'icons/*512.png'],
          // three.js arrives as a lazy chunk in Q4: precache it too, so the game opens offline after install.
          // Art pages over 3 MB (the forest kit's 5.4 MB atlas, Q37) stay out of the install and are cached on first use
          // instead (`quest-art` below), so an install stays light; offline before then, the field keeps its stand-in.
          maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
          manifestTransforms: [async (entries) => ({ manifest: entries.filter((e) => e.size <= 3 * 1024 * 1024), warnings: [] })],
          navigateFallback: '/index.html',
          // /__/ is Firebase Hosting's reserved space (the sign-in handler): never answer it with the app shell.
          navigateFallbackDenylist: [/^\/api\//, /^\/__\//],
          runtimeCaching: [
            {
              // Master data files are named by hash: cache forever on the device once downloaded.
              urlPattern: ({ url }) => url.pathname.startsWith('/api/master/files/') || url.pathname.startsWith('/api/master/manifests/'),
              handler: 'CacheFirst',
              options: { cacheName: 'quest-master-files', expiration: { maxEntries: 4000 } },
            },
            {
              // Large art pages left out of the install: hashed and immutable, so cache them for good once fetched.
              urlPattern: ({ url }) => url.pathname.startsWith('/assets/') && url.pathname.endsWith('.png'),
              handler: 'CacheFirst',
              options: { cacheName: 'quest-art', expiration: { maxEntries: 40 } },
            },
            {
              // The channel pointer changes with each release: prefer the network, fall back to the last one offline.
              urlPattern: ({ url }) => url.pathname.startsWith('/api/master/channels/'),
              handler: 'NetworkFirst',
              options: { cacheName: 'quest-master-channel', networkTimeoutSeconds: 4 },
            },
          ],
        },
      }),
    ],
    resolve: {
      // uma-kit's peers resolve to this app's copies.
      dedupe: ['react', 'react-dom', 'react-router', 'motion'],
    },
    build: { target: 'es2022', manifest: true },
    server: { port: 5184, strictPort: true, host: privateRelease ? '127.0.0.1' : true, proxy: { '/api': process.env.API_PROXY_TARGET ?? 'http://127.0.0.1:8091' } },
    preview: { port: 5184 },
    // uma-kit goes through Vite in tests, so it shares this app's react-router instance (and its context).
    test: { environment: 'node', server: { deps: { inline: ['@luismlorenzana/uma-kit', '@luismlorenzana/uma-engine', '@luismlorenzana/uma-life'] } } },
  }
})
