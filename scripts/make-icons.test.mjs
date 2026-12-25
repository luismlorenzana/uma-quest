import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import sharp from 'sharp'
import { ICONS, LEGACY_ICONS } from './make-icons.mjs'

const dir = new URL('../apps/web/public/icons/', import.meta.url)
const icon = (name) => readFile(new URL(name, dir))

test('the authored icons are opaque 8-bit RGB PNGs at their declared sizes', async () => {
  for (const [name, size] of Object.entries(ICONS)) {
    const { format, width, height, channels, depth, hasAlpha } = await sharp(await icon(name)).metadata()
    assert.deepEqual(
      { format, width, height, channels, depth, hasAlpha },
      { format: 'png', width: size, height: size, channels: 3, depth: 'uchar', hasAlpha: false },
      name,
    )
  }
})

test('the legacy icon URLs serve the current branding', async () => {
  for (const [name, legacy] of Object.entries(LEGACY_ICONS)) {
    assert.deepEqual(await icon(legacy), await icon(name), legacy)
  }
})

test('the manifest uses a separate 512 px maskable export', async () => {
  const config = await readFile(new URL('../apps/web/vite.config.ts', import.meta.url), 'utf8')
  assert.ok(config.includes("src: '/icons/uma-quest-v1-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable'"))
  assert.notDeepEqual(await icon('uma-quest-v1-512.png'), await icon('uma-quest-v1-maskable-512.png'))
})
