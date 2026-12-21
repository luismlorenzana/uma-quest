import { createHash } from 'node:crypto'
import type { Bucket } from '@google-cloud/storage'
import type { PackFile } from '@quest/domain'
import { isRetiredQuestArt } from '@quest/domain/quest-art'
import {
  artFiles, campaignSelectionRefs, ELARION_CANON_POINTER, ELARION_POINTER, kingdomOf, MAX_CAMPAIGN_SELECTION_BYTES, parseAuthoredRef,
  parseCampaignPointer, parseCampaignSelection, publishableArtFiles, readAuthoredCampaign, sameCampaignSelection, sameContent, verifyPresentationApproval,
  type AuthoredRef, type CampaignCatalog, type CampaignSelection,
} from '@quest/domain/elarion'

export type Selection = { generation: string; selected: CampaignSelection | null }
export type ObjectReader = (path: string) => Promise<Uint8Array | null>
type Selector = typeof ELARION_POINTER | typeof ELARION_CANON_POINTER

export interface ElarionStorage {
  selector?: Selector
  read: ObjectReader
  readPointer(): Promise<{ generation: string; body: Uint8Array } | null>
  write(path: string, body: Uint8Array, expectedGeneration: string): Promise<string>
  deletePointer(expectedGeneration: string): Promise<void>
}
export type HostedStage = { schema: 1; family?: 'canon'; candidate: AuthoredRef; previous: Selection; retained: AuthoredRef[] }
export type SelectionChange = { schema: 1; family?: 'canon'; before: Selection; after: Selection }

const isCanon = (store: ElarionStorage) => store.selector === ELARION_CANON_POINTER
const selectorFamily = (store: ElarionStorage) => isCanon(store) ? { family: 'canon' as const } : {}

function proofFamily(value: object) {
  if (!('family' in value)) return {}
  if (value.family !== 'canon') throw new Error('Invalid Elarion selector family')
  return { family: 'canon' as const }
}

function expectFamily(store: ElarionStorage, proof: { family?: 'canon' }) {
  if ((proof.family === 'canon') !== isCanon(store)) throw new Error('Elarion receipt belongs to another selector')
}

const code = (error: unknown) => error && typeof error === 'object' && 'code' in error ? Number(error.code) : undefined

function generation(value: unknown, allowEmpty = false): string {
  if (typeof value !== 'string' || (!/^[1-9][0-9]*$/.test(value) && !(allowEmpty && value === '0'))) {
    throw new Error('Invalid Elarion object generation')
  }
  return value
}

export function parseSelectionProof(value: unknown): Selection {
  if (!value || typeof value !== 'object' || !('generation' in value) || !('selected' in value)) {
    throw new Error('Invalid Elarion selection proof')
  }
  const version = generation(value.generation, true)
  const selected = value.selected === null ? null : value.selected && typeof value.selected === 'object' && 'schema' in value.selected
    ? parseCampaignSelection(value.selected) : parseAuthoredRef(value.selected)
  if ((version === '0') !== (selected === null)) throw new Error('Elarion selection and generation disagree')
  return { generation: version, selected }
}

export function parseHostedStage(value: unknown): HostedStage {
  if (!value || typeof value !== 'object' || !('schema' in value) || value.schema !== 1
    || !('candidate' in value) || !('previous' in value) || !('retained' in value) || !Array.isArray(value.retained)) {
    throw new Error('Invalid Elarion hosted stage')
  }
  return { schema: 1, ...proofFamily(value), candidate: parseAuthoredRef(value.candidate), previous: parseSelectionProof(value.previous),
    retained: value.retained.map(parseAuthoredRef) }
}

export function parseSelectionChange(value: unknown): SelectionChange {
  if (!value || typeof value !== 'object' || !('schema' in value) || value.schema !== 1 || !('before' in value) || !('after' in value)) {
    throw new Error('Invalid Elarion selection change')
  }
  return { schema: 1, ...proofFamily(value), before: parseSelectionProof(value.before), after: parseSelectionProof(value.after) }
}

function json(bytes: Uint8Array): unknown {
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
}

async function verified(read: ObjectReader, file: PackFile): Promise<Uint8Array> {
  const bytes = await read(file.path)
  if (!bytes) throw new Error('Missing Elarion object ' + file.path)
  if (file.bytes !== bytes.byteLength || file.sha256 !== createHash('sha256').update(bytes).digest('hex')) {
    throw new Error('Elarion object readback mismatch ' + file.path)
  }
  return bytes
}

export async function readHostedSelection(store: ElarionStorage): Promise<Selection> {
  const pointer = await store.readPointer()
  if (!pointer) return { generation: '0', selected: null }
  if (pointer.body.byteLength > MAX_CAMPAIGN_SELECTION_BYTES) throw new Error('Elarion pointer exceeds its size limit')
  const parse = isCanon(store) ? parseCampaignPointer : parseCampaignSelection
  return { generation: generation(pointer.generation), selected: parse(json(pointer.body)) }
}

function sameSelection(a: Selection, b: Selection) {
  return a.generation === b.generation && sameCampaignSelection(a.selected, b.selected)
}

async function expectSelection(store: ElarionStorage, expected: Selection) {
  const observed = await readHostedSelection(store)
  if (!sameSelection(observed, expected)) throw new Error('Elarion selection or generation changed')
}

export function readVerifiedCampaign(ref: AuthoredRef, read: ObjectReader) {
  return readAuthoredCampaign(ref, async file => json(await verified(read, file)))
}

async function checkedClosure(ref: AuthoredRef, read: ObjectReader, candidate: boolean) {
  const release = await readVerifiedCampaign(ref, read)
  const media = candidate ? publishableArtFiles(release.input) : artFiles(release.input).filter(file => !isRetiredQuestArt(file.sha256))
  for (const file of media) await verified(read, file)
  return { files: [...media, ...release.files], media, story: release.story, presentationFile: release.presentationFile,
    predecessor: release.manifest.adoptFrom?.ref, kingdom: kingdomOf(release.input)?.id, input: release.input }
}

function uniqueRefs(refs: readonly AuthoredRef[]) {
  return refs.filter((ref, index) => !refs.slice(0, index).some(earlier => sameContent(earlier, ref)))
}

async function retainedClosure(store: ElarionStorage, current: Selection, refs: readonly AuthoredRef[], predecessor?: AuthoredRef) {
  const retained = uniqueRefs([...campaignSelectionRefs(current.selected), ...refs, ...(predecessor ? [predecessor] : [])])
  const catalog = current.selected && 'schema' in current.selected ? current.selected : undefined
  for (const ref of retained) {
    const closure = await checkedClosure(ref, path => store.read(path), false)
    if (isCanon(store) && !(closure.input.schema === 2 && closure.input.canon)) {
      throw new Error('The retained release is outside the canon family')
    }
    const entry = catalog?.kingdoms.find(entry => sameContent(entry.ref, ref))
    if ((entry && entry.kingdom !== closure.kingdom) || (catalog?.legacy && sameContent(catalog.legacy, ref) && closure.kingdom)) {
      throw new Error('Elarion catalog kingdom does not match the campaign')
    }
  }
  return retained
}

function expectReleaseFamily(store: ElarionStorage, closure: Awaited<ReturnType<typeof checkedClosure>>, previous: Selection) {
  const canon = closure.input.schema === 2 && !!closure.input.canon
  if (canon !== isCanon(store)) throw new Error('Elarion candidate belongs to another selector')
  if (canon && !sameCampaignSelection(previous.selected, closure.predecessor ?? null)) {
    throw new Error('The canon candidate must retain the exact selected predecessor')
  }
}

/** The only stage writes are create-if-absent objects. An interrupted stage can replay them safely. */
export async function stageHostedRelease(
  store: ElarionStorage, source: ObjectReader, candidate: AuthoredRef, expected: Selection, retain: readonly AuthoredRef[] = [],
): Promise<HostedStage> {
  await expectSelection(store, expected)
  const closure = await checkedClosure(candidate, source, true)
  expectReleaseFamily(store, closure, expected)
  const retained = await retainedClosure(store, expected, retain, closure.predecessor)
  for (const file of closure.files) {
    const body = await verified(source, file)
    try {
      await store.write(file.path, body, '0')
    } catch (error) {
      if (code(error) !== 412) throw error
    }
    await verified(path => store.read(path), file)
  }
  await expectSelection(store, expected)
  return { schema: 1, ...selectorFamily(store), candidate, previous: expected, retained }
}

async function catalogOf(store: ElarionStorage, selected: CampaignSelection | null): Promise<CampaignCatalog> {
  if (!selected) return { schema: 2, kingdoms: [] }
  if ('schema' in selected) return selected
  const kingdom = kingdomOf((await readVerifiedCampaign(selected, path => store.read(path))).input)?.id
  return kingdom ? { schema: 2, kingdoms: [{ kingdom, ref: selected }] } : { schema: 2, kingdoms: [], legacy: selected }
}

function slot(catalog: CampaignCatalog, kingdom: string | undefined) {
  return kingdom ? catalog.kingdoms.find(entry => entry.kingdom === kingdom)?.ref : catalog.legacy
}

function replaceSlot(catalog: CampaignCatalog, kingdom: string | undefined, ref?: AuthoredRef): CampaignSelection | null {
  let { kingdoms, legacy } = catalog
  if (kingdom) {
    kingdoms = kingdoms.filter(entry => entry.kingdom !== kingdom)
    if (ref) kingdoms.push({ kingdom, ref })
    kingdoms.sort((a, b) => a.kingdom < b.kingdom ? -1 : a.kingdom > b.kingdom ? 1 : 0)
  } else {
    legacy = ref
  }
  return kingdoms.length || legacy ? parseCampaignSelection({ schema: 2, kingdoms, ...(legacy && { legacy }) }) : null
}

async function moveSelection(store: ElarionStorage, before: Selection, selected: CampaignSelection | null): Promise<SelectionChange> {
  let after: Selection
  if (selected) {
    const body = Buffer.from(JSON.stringify('schema' in selected ? selected : { schema: 1, selected }) + '\n')
    const next = await store.write(store.selector ?? ELARION_POINTER, body, before.generation)
    after = { generation: next, selected }
  } else {
    await store.deletePointer(before.generation)
    after = { generation: '0', selected: null }
  }
  await expectSelection(store, after)
  return { schema: 1, ...selectorFamily(store), before, after }
}

type PromotionApprovals = { story?: unknown; art?: unknown }

type ApprovalScope = 'story' | 'standard-art'

function approvedReceipt(value: unknown, scope: ApprovalScope) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Missing Elarion ' + scope + ' approval')
  const receipt = value as Record<string, unknown>
  if (receipt.schema !== 1 || receipt.scope !== scope || receipt.decision !== 'approved'
    || typeof receipt.receipt !== 'string' || !receipt.receipt.trim()) {
    throw new Error('Elarion ' + scope + ' approval does not match the candidate')
  }
  return { data: receipt, id: receipt.receipt }
}

function matchingApproval(value: unknown, scope: ApprovalScope, candidate: AuthoredRef, campaign: PackFile) {
  const receipt = approvedReceipt(value, scope)
  if (receipt.data.campaignSha256 !== campaign.sha256 || !sameContent(parseAuthoredRef(receipt.data.candidate), candidate)) {
    throw new Error('Elarion ' + scope + ' approval does not match the candidate')
  }
  return receipt
}

function matchingArtApproval(value: unknown, presentation: PackFile) {
  const receipt = approvedReceipt(value, 'standard-art')
  if (receipt.data.presentationSha256 !== presentation.sha256) {
    throw new Error('Elarion standard-art approval does not match the presentation')
  }
  return receipt
}

export async function promoteHostedRelease(
  store: ElarionStorage, stage: HostedStage, approvals: PromotionApprovals = {},
) {
  expectFamily(store, stage)
  await expectSelection(store, stage.previous)
  const closure = await checkedClosure(stage.candidate, path => store.read(path), true)
  expectReleaseFamily(store, closure, stage.previous)
  const story = matchingApproval(approvals.story, 'story', closure.story.ref, closure.story.campaign)
  const art = closure.presentationFile
    ? matchingArtApproval(approvals.art, closure.presentationFile)
    : matchingApproval(approvals.art, 'standard-art', stage.candidate, closure.story.campaign)
  const pins = art.data.assets
  if (!pins || typeof pins !== 'object' || Array.isArray(pins)
    || Object.keys(pins).length !== closure.media.length
    || closure.media.some(file => (pins as Record<string, unknown>)[file.path] !== file.sha256)) {
    throw new Error('Elarion standard-art approval does not match the pinned media')
  }
  verifyPresentationApproval(closure.input, art.data.presentation)
  await retainedClosure(store, stage.previous, stage.retained, closure.predecessor)
  const previous = stage.previous.selected
  if (isCanon(store)) {
    const change = await moveSelection(store, stage.previous, stage.candidate)
    return { ...change, approvals: { story: story.id, art: art.id } }
  }
  const catalog = await catalogOf(store, previous)
  const selectCatalog = closure.kingdom || catalog.kingdoms.length || (previous && 'schema' in previous)
  const selected = selectCatalog ? replaceSlot(catalog, closure.kingdom, stage.candidate) : stage.candidate
  if (sameCampaignSelection(previous, selected)) throw new Error('Elarion release is already selected')
  const change = await moveSelection(store, stage.previous, selected)
  return { ...change, approvals: { story: story.id, art: art.id } }
}

/** A catalog rollback changes only the promoted slot, using a checked current generation. */
export async function rollbackHostedRelease(
  store: ElarionStorage, promoted: SelectionChange, expected: Selection = promoted.after,
): Promise<SelectionChange> {
  expectFamily(store, promoted)
  const after = promoted.after.selected
  if (!after) throw new Error('Elarion rollback needs a promotion receipt')
  if ('kind' in after) {
    await expectSelection(store, promoted.after)
    await retainedClosure(store, promoted.before, [])
    return moveSelection(store, promoted.after, promoted.before.selected)
  }
  await expectSelection(store, expected)
  if (!expected.selected || 'kind' in expected.selected) throw new Error('Elarion rollback needs the current catalog')
  const before = await catalogOf(store, promoted.before.selected)
  const slots = new Set([undefined, ...before.kingdoms.map(entry => entry.kingdom), ...after.kingdoms.map(entry => entry.kingdom)])
  const changed = [...slots].filter(key => !sameCampaignSelection(slot(before, key) ?? null, slot(after, key) ?? null))
  const key = changed[0]
  const admitted = slot(after, key)
  if (changed.length !== 1 || !admitted) throw new Error('Elarion rollback requires one promoted catalog entry')
  const current = slot(expected.selected, key)
  if (!current || !sameContent(current, admitted)) throw new Error('Elarion catalog entry changed')
  const selected = replaceSlot(expected.selected, key, slot(before, key))
  await retainedClosure(store, { ...expected, selected }, [])
  return moveSelection(store, expected, selected)
}

function mime(path: string) {
  if (path.endsWith('.webp')) return 'image/webp'
  return path.endsWith('.png') ? 'image/png' : 'application/json'
}

/** Quest's content bucket. Only the CLI calls the writer, using its configured Cloud credentials. */
export function cloudElarionStorage(bucket: Bucket, selector: Selector = ELARION_POINTER): ElarionStorage {
  async function read(path: string) {
    try {
      const [body] = await bucket.file(path).download({ decompress: false })
      return body
    } catch (error) {
      if (code(error) === 404) return null
      throw error
    }
  }
  return {
    selector,
    read,
    async readPointer() {
      const pointer = bucket.file(selector)
      let before: string
      try {
        const [meta] = await pointer.getMetadata()
        before = generation(meta.generation)
      } catch (error) {
        if (code(error) === 404) return null
        throw error
      }
      // Check the live version on both sides of the read without rounding generation strings through Number.
      const body = await read(selector)
      const [meta] = await pointer.getMetadata()
      if (!body || before !== generation(meta.generation)) throw new Error('Elarion selection changed during read')
      return { generation: before, body }
    },
    async write(path, body, expectedGeneration) {
      const file = bucket.file(path)
      await file.save(Buffer.from(body), { resumable: false, preconditionOpts: { ifGenerationMatch: expectedGeneration },
        metadata: { contentType: mime(path), cacheControl: path === selector ? 'private, no-cache' : 'private, max-age=31536000, immutable' } })
      return generation(file.metadata.generation)
    },
    async deletePointer(expectedGeneration) {
      await bucket.file(selector, { preconditionOpts: { ifGenerationMatch: expectedGeneration } }).delete()
    },
  }
}
