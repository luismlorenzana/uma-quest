import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import sharp from 'sharp'
import { FRAME, PICTURE } from './title-picture.mjs'

test('the title picture is in the frame a full-screen picture is laid out in, and light enough for a phone', async () => {
  const bytes = await readFile(PICTURE), { format, width, height } = await sharp(bytes).metadata()
  assert.deepEqual({ format, width, height }, { format: 'webp', ...FRAME })
  assert.ok(bytes.byteLength < 150_000, `${bytes.byteLength} bytes`)
})
