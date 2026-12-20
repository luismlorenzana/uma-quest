import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import sharp from 'sharp'
import { questNeutralCrop } from './quest-neutral.mjs'

test('builds an exact reproducible crop from an approved Spring source pin', async () => {
  const pixels = Buffer.from(Array.from({ length: 27 * 39 * 3 }, (_, i) => i % 251))
  const master = await sharp(pixels, { raw: { width: 27, height: 39, channels: 3 } }).png().toBuffer()
  const sha256 = createHash('sha256').update(master).digest('hex')
  const source = { actorId: 'invented-guide', outfit: 'spring', width: 27, height: 39, bytes: master.byteLength, sha256,
    path: 'uma-quest/human/base-art/images/invented-guide-spring.' + sha256.slice(0, 16) + '.png' }
  const crop = await questNeutralCrop(source, master)
  assert.deepEqual(await questNeutralCrop(source, master), crop)
  assert.deepEqual(crop.receipt.crop, { left: 8, top: 1, width: 10, height: 10 })
  assert.equal(crop.receipt.source.sha256, sha256)
  const missing = Buffer.from(master)
  missing[10] ^= 1
  await assert.rejects(questNeutralCrop(source, missing), /exact approved Spring/)
  await assert.rejects(questNeutralCrop({ ...source, width: 29 }, master), /dimensions/)
  await assert.rejects(questNeutralCrop({ ...source, outfit: 'winter' }, master), /exact approved Spring/)
  const album = { ...source, path: 'roster/franchise-cast/invented-guide/v015/candidate/spring.png', manifestSha256: 'a'.repeat(64),
    approval: { actorId: source.actorId, outfit: 'spring', status: 'approved', by: 'owner', sha256 } }
  assert.deepEqual((await questNeutralCrop(album, master)).output, crop.output)
  await assert.rejects(questNeutralCrop({ ...album, approval: { ...album.approval, actorId: 'other' } }, master), /exact approved Spring/)
})
