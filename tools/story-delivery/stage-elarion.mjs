import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import domain from '../../packages/domain/dist/cjs/elarion.js'

const { compileCampaignRelease, ELARION_CANON_POINTER, ELARION_POINTER, parseCampaignPointer, parseCampaignSelection, presentationReview, TWO_BANKS_V1, verifyCampaignStage } = domain
const measure = value => {
  const bytes = Buffer.from(value)
  return { bytes: bytes.byteLength, sha256: createHash('sha256').update(bytes).digest('hex') }
}

const readJson = path => JSON.parse(readFileSync(path, 'utf8'))
const readPointer = path => parseCampaignPointer(readJson(path))

function observedPointer(root, selector) {
  try {
    return readJson(resolve(root, selector))
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
    return undefined
  }
}

function inside(root, path) {
  const tail = relative(root, path)
  if (tail === '..' || tail.startsWith('..' + sep) || isAbsolute(tail)) throw new Error('File is outside the stage root')
}

function writeSame(root, path, body) {
  const dest = resolve(root, path)
  inside(root, dest)
  mkdirSync(dirname(dest), { recursive: true })
  inside(root, realpathSync(dirname(dest)))
  try {
    writeFileSync(dest, body, { flag: 'wx' })
  } catch (error) {
    if (error?.code !== 'EEXIST') throw error
    inside(root, realpathSync(dest))
    if (!readFileSync(dest).equals(Buffer.from(body))) throw new Error('Existing stage object differs: ' + path)
  }
}

function verified(file, body) {
  const actual = measure(body)
  if (actual.bytes !== file.bytes || actual.sha256 !== file.sha256) throw new Error('Elarion readback mismatch: ' + file.path)
  return Buffer.from(body)
}

const verifiedJson = (file, body) => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(verified(file, body)))

const readLocal = (root, file) => {
  const path = realpathSync(resolve(root, file.path))
  inside(root, path)
  return readFileSync(path)
}

const readPack = root => async file => verifiedJson(file, readLocal(root, file))
const verifyMedia = root => async file => { verified(file, readLocal(root, file)) }

async function run() {
  const { values } = parseArgs({ options: {
    canon: { type: 'boolean' },
    release: { type: 'string' },
    campaign: { type: 'string' },
    fixture: { type: 'boolean' },
    bindings: { type: 'string' },
    'art-root': { type: 'string' },
    presentation: { type: 'string' },
    'source-sha256': { type: 'string' },
    out: { type: 'string' },
    current: { type: 'string' },
    expect: { type: 'string' },
    retain: { type: 'string', multiple: true },
    'adopt-from': { type: 'string' },
    mapping: { type: 'string' },
  } })
  if (!values.release || !values.out || !values.current || !values.expect || !!values.campaign === !!values.fixture) {
    throw new Error('Use --release, --out, --current, --expect, and one of --campaign or --fixture')
  }
  if (values.mapping && !values['adopt-from']) throw new Error('--mapping needs --adopt-from')
  if (values.presentation && !values.campaign) throw new Error('--presentation needs --campaign')

  const current = realpathSync(values.current)
  const expectedPrevious = values.expect === 'none' ? null : parseCampaignSelection(readJson(values.expect))
  const retained = (values.retain ?? []).map(readPointer)
  const adoptFrom = values['adopt-from']
    ? { ref: readPointer(values['adopt-from']), mapping: values.mapping ?? 'identity-v1' } : undefined
  const raw = values.campaign ? readFileSync(values.campaign) : Buffer.from(JSON.stringify(TWO_BANKS_V1))
  const source = measure(raw)
  if (values['source-sha256'] && source.sha256 !== values['source-sha256']) throw new Error('Campaign source SHA-256 changed')
  const bindings = values.bindings ? measure(readFileSync(values.bindings)) : null
  const input = JSON.parse(raw.toString('utf8'))
  const selector = values.canon ? ELARION_CANON_POINTER : ELARION_POINTER
  if (!!input?.canon !== !!values.canon) throw new Error('Campaign belongs to another selector')
  let presentation
  if (values.presentation) {
    const bytes = readFileSync(values.presentation)
    const overlay = JSON.parse(bytes.toString('utf8'))
    if (overlay?.schema !== 1 || overlay.release !== values.release || overlay.sourceSha256 !== source.sha256
      || !overlay.presentation || typeof overlay.presentation !== 'object' || Array.isArray(overlay.presentation)
      || Object.keys(overlay).length !== 4) {
      throw new Error('Presentation overlay does not match the campaign source and release')
    }
    if (Object.hasOwn(input, 'presentation')) throw new Error('Campaign source already declares presentation')
    input.presentation = overlay.presentation
    presentation = measure(bytes)
  }
  const compiled = compileCampaignRelease(values.release, input, measure, adoptFrom)

  if (compiled.media.length && !values['art-root']) throw new Error('Elarion art needs --art-root')
  const artRoot = values['art-root'] ? realpathSync(values['art-root']) : null
  const verify = (readCandidate, verifyCandidateMedia) => verifyCampaignStage({
    candidate: compiled.pointer.selected,
    observedPointer: observedPointer(current, selector),
    expectedPrevious, retained, readCandidate, readRetained: readPack(current), verifyCandidateMedia,
    verifyRetainedMedia: verifyMedia(current),
  })
  const byPath = new Map(compiled.artifacts.map(item => [item.file.path, item.body]))
  await verify(async file => verifiedJson(file, byPath.get(file.path)), artRoot ? verifyMedia(artRoot) : undefined)

  mkdirSync(values.out, { recursive: true })
  const out = realpathSync(values.out)
  if (relative(current, out) === '') throw new Error('Use a stage directory separate from the current content root')
  for (const file of compiled.media) writeSame(out, file.path, verified(file, readLocal(artRoot, file)))
  for (const { file, body } of compiled.artifacts) writeSame(out, file.path, body)
  const readback = await verify(readPack(out), verifyMedia(out))
  const receipt = { schema: 1, lane: values.fixture ? 'fixture' : 'private-candidate', source, bindings, ...(presentation && { presentation }), ...readback }
  writeSame(out, 'presentation-review.json', JSON.stringify(presentationReview(input), null, 2) + '\n')
  writeSame(out, 'readback.json', JSON.stringify(receipt, null, 2) + '\n')
  writeSame(out, 'candidate-selection.json', JSON.stringify(compiled.pointer, null, 2) + '\n')
  console.log(JSON.stringify(receipt, null, 2))
}

run().catch(error => {
  console.error('Elarion stage failed. ' + (error instanceof Error ? error.message : String(error)))
  process.exitCode = 1
})
