// The committed icons are exactly what scripts/make-icons.mjs draws (Q14), so the mark can be redrawn from code alone.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ICONS, png } from './make-icons.mjs'

const dir = join(dirname(fileURLToPath(import.meta.url)), '../apps/web/public/icons')

test('every committed icon matches the generator, byte for byte', () => {
  for (const [name, size] of Object.entries(ICONS)) assert.ok(readFileSync(join(dir, name)).equals(png(size)), `${name} is stale: run node scripts/make-icons.mjs`)
})

test('icons are square PNGs at their sizes', () => {
  for (const [name, size] of Object.entries(ICONS)) {
    const bytes = readFileSync(join(dir, name))
    assert.equal(bytes.subarray(1, 4).toString('ascii'), 'PNG')
    assert.equal(bytes.readUInt32BE(16), size)
    assert.equal(bytes.readUInt32BE(20), size)
  }
})
