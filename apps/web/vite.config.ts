import { gamePwa } from '@luismlorenzana/uma-kit/pwa'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
// @ts-expect-error -- plain JavaScript, shared with the size check
import { chunkModules } from '../../scripts/chunk-modules.mjs'

export default defineConfig({
  plugins: [react(), VitePWA(gamePwa({ name: 'Uma Quest', short: 'Uma Quest', description: 'Five kingdoms, one crown, no plan.', night: '#20140f' })), chunkModules()],
  // The size check reads the manifest to find the first load (scripts/check-size.mjs).
  build: { target: 'es2022', manifest: true },
  server: { host: '127.0.0.1', port: 5184, strictPort: true, proxy: { '/api': 'http://127.0.0.1:8091' } },
  test: {
    environment: 'jsdom', testTimeout: 30_000,
    // The Uma packages load as this app's own code does. Left to Node, they'd get another build of react-router than the app.
    server: { deps: { inline: [/@luismlorenzana\//] } },
  },
})
