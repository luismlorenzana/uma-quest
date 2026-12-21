import { readFile, realpath } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { createRequire } from 'node:module'
import { parseArgs } from 'node:util'
import publisher from '../../apps/api/dist/elarion/publisher.js'
import domain from '../../packages/domain/dist/cjs/elarion.js'

const { Storage } = createRequire(new URL('../../apps/api/package.json', import.meta.url))('@google-cloud/storage')
const { cloudElarionStorage, parseHostedStage, parseSelectionChange, parseSelectionProof, promoteHostedRelease,
  readHostedSelection, rollbackHostedRelease, stageHostedRelease } = publisher
const { ELARION_CANON_POINTER, parseCampaignPointer } = domain

async function json(path) {
  if (!path) throw new Error('A JSON proof file is required')
  return JSON.parse(await readFile(path, 'utf8'))
}

async function run() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: {
    canon: { type: 'boolean' }, bucket: { type: 'string' }, directory: { type: 'string' }, expect: { type: 'string' },
    retain: { type: 'string', multiple: true }, receipt: { type: 'string' },
    'story-approval': { type: 'string' }, 'art-approval': { type: 'string' },
  } })
  const [action] = positionals
  if (positionals.length !== 1 || !['inspect', 'stage', 'promote', 'rollback'].includes(action)) {
    throw new Error('Use inspect, stage, promote, or rollback')
  }
  const bucket = values.bucket ?? process.env.CONTENT_BUCKET ?? 'uma-quest-content'
  const store = cloudElarionStorage(new Storage().bucket(bucket), values.canon ? ELARION_CANON_POINTER : undefined)
  if (action === 'inspect') return readHostedSelection(store)
  if (action === 'stage') {
    if (!values.directory) throw new Error('Stage needs --directory from stories:stage-elarion')
    const directory = await realpath(values.directory)
    const read = async path => {
      try {
        const file = await realpath(resolve(directory, path))
        const tail = relative(directory, file)
        if (tail === '..' || tail.startsWith('..' + sep) || isAbsolute(tail)) throw new Error('Object is outside the stage directory')
        return await readFile(file)
      } catch (error) {
        if (error?.code === 'ENOENT') return null
        throw error
      }
    }
    const pointer = await read('candidate-selection.json')
    if (!pointer) throw new Error('Stage directory is missing candidate-selection.json')
    const candidate = parseCampaignPointer(JSON.parse(pointer.toString('utf8')))
    const expected = parseSelectionProof(await json(values.expect))
    const retained = await Promise.all((values.retain ?? []).map(async path => parseCampaignPointer(await json(path))))
    const stage = await stageHostedRelease(store, read, candidate, expected, retained)
    return { bucket, stage }
  }
  const receipt = await json(values.receipt)
  if (receipt?.bucket !== bucket) throw new Error('Elarion receipt belongs to another bucket')
  const change = action === 'promote'
    ? await promoteHostedRelease(store, parseHostedStage(receipt.stage), {
      story: values['story-approval'] && await json(values['story-approval']),
      art: values['art-approval'] && await json(values['art-approval']),
    })
    : await rollbackHostedRelease(store, parseSelectionChange(receipt.change),
      values.expect ? parseSelectionProof(await json(values.expect)) : undefined)
  return { bucket, change }
}

run().then(receipt => console.log(JSON.stringify(receipt, null, 2)), error => {
  console.error('Elarion publisher failed. ' + (error instanceof Error ? error.message : String(error)))
  process.exitCode = 1
})
