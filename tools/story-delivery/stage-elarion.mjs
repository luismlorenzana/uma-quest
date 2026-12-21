import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import domain from '../../packages/domain/dist/cjs/elarion.js'

const { compileCampaignPresentationRelease, compileCampaignRelease, ELARION_CANON_POINTER, ELARION_POINTER,
  parseCampaignPointer, parseCampaignSelection, presentationReview, readAuthoredCampaign, TWO_BANKS_V1, verifyCampaignStage } = domain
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

function checkSource(source, expected) {
  if (expected && expected !== source.sha256) throw new Error('Campaign source SHA-256 changed')
}

async function compileCandidate(values, adoptFrom) {
  if (values['story-stage']) {
    const root = realpathSync(values['story-stage'])
    const story = await readAuthoredCampaign(readPointer(resolve(root, 'candidate-selection.json')), readPack(root))
    const source = measure(verified(story.story.campaign, readLocal(root, story.story.campaign)))
    checkSource(source, values['source-sha256'])
    const bound = compileCampaignPresentationRelease(values.release, story, readJson(values.presentation), measure, adoptFrom)
    const storyArtifacts = story.files.map(file => ({ file, body: verified(file, readLocal(root, file)) }))
    return { ...bound, artifacts: [...storyArtifacts, ...bound.artifacts], source, presentation: bound.presentationFile }
  }

  const raw = values.campaign ? readFileSync(values.campaign) : Buffer.from(JSON.stringify(TWO_BANKS_V1))
  const source = measure(raw)
  checkSource(source, values['source-sha256'])
  const input = JSON.parse(raw.toString('utf8'))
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
  return { ...compileCampaignRelease(values.release, input, measure, adoptFrom), source, input, presentation }
}

async function run() {
  const { values } = parseArgs({ options: {
    canon: { type: 'boolean' },
    release: { type: 'string' },
    campaign: { type: 'string' },
    'story-stage': { type: 'string' },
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
  const modes = [values.campaign, values.fixture, values['story-stage']].filter(Boolean)
  if (!values.release || !values.out || !values.current || !values.expect || modes.length !== 1) {
    throw new Error('Use --release, --out, --current, --expect, and one of --campaign, --fixture, or --story-stage')
  }
  if (values.mapping && !values['adopt-from']) throw new Error('--mapping needs --adopt-from')
  if (values['story-stage'] && (!values.canon || !values.presentation)) {
    throw new Error('--story-stage needs --canon and an independent --presentation JSON file')
  }
  if (values.canon && values.presentation && !values['story-stage']) {
    throw new Error('Canon Art must be attached with --story-stage')
  }
  if (values.presentation && !values.campaign && !values['story-stage']) {
    throw new Error('--presentation needs --campaign or --story-stage')
  }

  const current = realpathSync(values.current)
  const expectedPrevious = values.expect === 'none' ? null : parseCampaignSelection(readJson(values.expect))
  const retained = (values.retain ?? []).map(readPointer)
  const adoptFrom = values['adopt-from']
    ? { ref: readPointer(values['adopt-from']), mapping: values.mapping ?? 'identity-v1' } : undefined
  const bindings = values.bindings ? measure(readFileSync(values.bindings)) : null
  const selector = values.canon ? ELARION_CANON_POINTER : ELARION_POINTER
  const compiled = await compileCandidate(values, adoptFrom)
  const { source, input, presentation } = compiled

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
