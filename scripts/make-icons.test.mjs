import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import sharp from 'sharp'
import { ICONS, ICONS_DIR } from './make-icons.mjs'

const icon = (name) => readFile(new URL(name, ICONS_DIR))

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

test('the maskable icon is its own export, with room for the mask', async () => {
  assert.notDeepEqual(await icon('uma-quest-v1-512.png'), await icon('uma-quest-v1-maskable-512.png'))
})
