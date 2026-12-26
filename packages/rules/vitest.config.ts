import { defineConfig } from 'vitest/config'

// These play thousands of fights, and CI's runner takes up to four times as long over them as a laptop.
export default defineConfig({ test: { testTimeout: 30_000 } })
