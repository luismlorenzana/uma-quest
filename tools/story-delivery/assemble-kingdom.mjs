import { createHash } from 'node:crypto'
import { mkdir, readFile, realpath, writeFile } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { isDeepStrictEqual as same, parseArgs } from 'node:util'
import domain from '../../packages/domain/dist/cjs/elarion.js'

const { districtMap, parseCampaignInput, visitsDistrict } = domain
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const decode = bytes => JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
const encode = data => JSON.stringify(data, null, 2) + '\n'

function requireMatch(valid, detail) {
  if (!valid) throw new Error('Kingdom intake: ' + detail)
}

async function contained(root, path) {
  const file = await realpath(resolve(root, path))
  const tail = relative(root, file)
  requireMatch(tail && tail !== '..' && !tail.startsWith('..' + sep) && !isAbsolute(tail), 'file outside the Story book')
  return readFile(file)
}

function put(table, id, value) {
  requireMatch(typeof id === 'string' && !Object.hasOwn(Object.prototype, id) && value !== undefined, 'missing or invalid record ' + id)
  requireMatch(!Object.hasOwn(table, id) || same(table[id], value), 'changed prior record ' + id)
  table[id] = value
}

function copy(table, source) {
  for (const [id, value] of Object.entries(source ?? {})) put(table, id, value)
}

function matchBinding(campaign, binding, ref) {
  return binding?.campaign?.sha256 === ref.sha256
    && binding.campaign.bytes === ref.bytes && campaign.schema === 2
}

async function readGroup(root, descriptor, ranker) {
  const [raw, bindings, traversal, handback] = await Promise.all([
    contained(root, descriptor.campaign.path), contained(root, descriptor.bindings),
    contained(root, descriptor.traversal), contained(root, descriptor.handback),
  ])
  requireMatch(digest(raw) === descriptor.campaign.sha256 && raw.length === descriptor.campaign.bytes, 'campaign changed for ' + descriptor.id)
  requireMatch(digest(traversal) === descriptor.proofSha256, 'traversal changed for ' + descriptor.id)
  const input = parseCampaignInput(decode(raw))
  const binding = decode(bindings)
  const proof = decode(traversal)
  requireMatch(matchBinding(input, binding, descriptor.campaign) && same(binding.ranker, ranker)
    && same(proof.campaign, descriptor.campaign) && proof.runs?.length === descriptor.runs, 'mismatched Story handoff for ' + descriptor.id)
  requireMatch(same(binding.integration ?? { incoming: binding.refs?.incoming, next: binding.refs?.next }, descriptor.integration),
    'integration changed for ' + descriptor.id)
  return {
    input, binding,
    receipt: { id: descriptor.id, campaign: descriptor.campaign, bindings: { path: descriptor.bindings, sha256: digest(bindings) },
      traversal: { path: descriptor.traversal, sha256: digest(traversal), runs: descriptor.runs },
      handback: { path: descriptor.handback, sha256: digest(handback) } },
  }
}

async function readSupplement(book, path, ledger, ranker, kingdom) {
  const rows = ledger.kingdoms.find(row => row.kingdom === kingdom)?.sites
    .filter(site => site.status === 'proof-backed' && site.evidence?.group === path)
  requireMatch(rows?.length && rows.every(site => site.role === 'stronghold'), 'supplement has no proof-backed stronghold rows')
  const pins = ledger.proofSources[path] ?? []
  const pinned = name => {
    const file = pins.find(file => file.path === path + '/' + name)
    requireMatch(file, 'supplement omits pinned ' + name)
    return file
  }
  const binding = pinned('bindings.json')
  const proof = pinned('traversal.json')
  const [bindingBytes, traversalBytes] = await Promise.all([contained(book, binding.path), contained(book, proof.path)])
  requireMatch(digest(bindingBytes) === binding.sha256 && digest(traversalBytes) === proof.sha256, 'supplement proof changed')
  const authored = decode(bindingBytes)
  const chapters = rows.flatMap(site => Object.values(site.ids))
  requireMatch(same([...chapters].sort(), [...authored.added].sort()), 'supplement chapters differ from its restoration sites')
  const finish = rows.map(site => site.ids.townHeld)
  requireMatch(same([...finish].sort(), [...authored.integration.finish].sort()), 'supplement town requirements differ')
  const descriptor = { id: authored.group, added: chapters.length, campaign: pinned('campaign.json'),
    bindings: binding.path, traversal: proof.path, handback: path + '/handback.md',
    proofSha256: proof.sha256, runs: decode(traversalBytes).runs.length, integration: authored.integration }
  return { descriptor, group: await readGroup(book, descriptor, ranker), chapters, finish }
}

function encounterIds(chapter) {
  if (chapter.kind !== 'encounter') return []
  switch (chapter.rule) {
    case 'shared': return Object.values(chapter.departures).map(departure => departure.encounter)
    case 'district': return [chapter.stores, chapter.ford]
    case 'defense': return [chapter.hold, chapter.escort]
    case 'assault': return [chapter.road, chapter.ford]
    default: return [chapter.encounter]
  }
}

function bindRestoration(input, claimed, ledger) {
  const kingdom = input.kingdom
  const local = ledger.kingdoms.find(row => row.kingdom === kingdom.id)
  requireMatch(local && ledger.gate?.trueEnding?.prismSides === 6, 'restoration ledger has no matching kingdom and ending')
  const contract = {}
  for (const row of ledger.kingdoms) {
    requireMatch(!Object.hasOwn(contract, row.kingdom) && !Object.hasOwn(Object.prototype, row.kingdom)
      && row.sites.every(site => site.role === 'crowned' || site.role === 'stronghold'), 'invalid restoration kingdom ' + row.kingdom)
    contract[row.kingdom] = {
      crownedStones: row.sites.filter(site => site.role === 'crowned').map(site => site.castleNo),
      strongholdStones: row.sites.filter(site => site.role === 'stronghold').map(site => site.castleNo),
      formerQueens: row.sites.flatMap(site => site.keys),
    }
  }
  requireMatch(Object.values(contract).reduce((sum, row) => sum + row.formerQueens.length, 0) === ledger.totals.required
    && Object.keys(contract).length === ledger.totals.approaches
    && Object.values(contract).reduce((sum, row) => sum + row.crownedStones.length, 0) === ledger.totals.crownedFives
    && Object.values(contract).reduce((sum, row) => sum + row.strongholdStones.length, 0) === ledger.totals.strongholdCrowns,
  'restoration ledger totals differ from expected keys')
  kingdom.finale = { rite: ledger.gate.riteChapter, ending: ledger.gate.trueEnding.chapter, ledger: contract }
  const bound = {}
  for (const site of local.sites.filter(row => row.status === 'proof-backed')) {
    const { completion, encounter } = site.ids
    const owner = claimed.get(completion)
    if (!owner && !claimed.has(encounter)) continue
    const campaign = owner?.descriptor.campaign.path
    const fight = input.chapters[encounter]
    const foes = fight && encounterIds(fight).flatMap(id => input.encounters[id].foes.map(foe => foe.id))
    requireMatch(campaign && campaign === site.evidence.group + '/campaign.json' && claimed.get(encounter) === owner
      && same(foes, site.evidence.foes), 'restoration has no exact playable evidence for stone ' + site.castleNo)
    const sources = ledger.proofSources[site.evidence.group] ?? []
    for (const proof of [owner.receipt.campaign, owner.receipt.bindings, owner.receipt.traversal]) {
      requireMatch(sources.some(file => file.path === proof.path && file.sha256 === proof.sha256),
        'restoration proof changed for stone ' + site.castleNo)
    }
    put(bound, 'stone-' + site.castleNo, { chapter: completion, encounter, keys: site.keys })
  }
  kingdom.rescues = bound

}

/** Merge only chapter-owner inputs. Preview copies in later handbacks never replace an earlier chapter. */
export function assembleKingdom(launch, groups, base, plan, ledger) {
  requireMatch(base.schema === 2 && !base.kingdom && plan.kingdom?.id === launch.kingdom, 'expected the exact sister-pair predecessor')
  const input = structuredClone(base)
  input.name = plan.name
  const kingdom = input.kingdom = structuredClone(plan.kingdom)
  input.waves = []
  const owned = launch.chapterOwners
  const claimed = new Map()
  for (const [id, group] of groups) {
    requireMatch(Object.values(owned).filter(owner => owner === id).length === group.descriptor.added, 'chapter ownership changed for ' + id)
  }
  for (const [id, group] of groups) {
    if (group.binding.wave !== undefined || input.waves.length === 0) {
      const wave = input.waves.length + 1
      requireMatch(wave === (group.binding.wave ?? 1), 'wave order changed for ' + id)
      const arriving = group.binding.refs?.incoming
      requireMatch(wave === 1 || arriving, 'missing fixed-seat handoff for ' + id)
      const actors = { ...group.input.actors }
      const seats = { ...group.input.seats }
      if (arriving) {
        const { contact, actor, fromSeat, toSeat } = arriving
        const guest = input.contacts?.[contact]
        const published = launch.guests[contact]
        const oldActor = input.actors[actor]
        const { id: incomingId, name, ...battle } = actors[actor] ?? {}
        requireMatch(guest?.seat === fromSeat && input.seats[fromSeat]?.actor === actor && seats[toSeat]?.actor === actor
          && published?.actor === actor && published.guestSeat === fromSeat && published.fixedSeat === toSeat
          && oldActor?.id === incomingId && oldActor.name === name, 'fixed seat changed actor identity for ' + id)
        actors[actor] = oldActor
        seats[toSeat] = { ...seats[toSeat], battle }
        input.contacts[contact] = { ...guest, homeSeat: toSeat }
      }
      for (const [table, value] of [['actors', actors], ['seats', seats], ['districts', group.input.districts],
        ['contacts', group.input.contacts]]) {
        input[table] ??= {}
        copy(input[table], value)
      }
      copy(input.crownwheel.dates, group.input.crownwheel.dates)
      copy(input.crownwheel.venues, group.input.crownwheel.venues)
      input.waves.push({ districts: Object.keys(group.input.districts), after: arriving?.priorReturn ?? [] })
    }
    for (const [speaker, name] of Object.entries(group.input.speakers)) {
      // Standalone previews use a speaking role for actors seated in a different district.
      if (Object.hasOwn(input.actors, speaker)) requireMatch(input.actors[speaker].name === name, 'speaking role changes actor identity ' + speaker)
      else put(input.speakers, speaker, name)
    }
    requireMatch(same(input.projects, group.input.projects) && same(input.companies, group.input.companies), 'district rules changed for ' + id)
    for (const [chapter, owner] of Object.entries(owned)) {
      if (owner !== id) continue
      const authored = group.input.chapters[chapter]
      requireMatch(authored, id + ' omits chapter ' + chapter)
      const district = plan.districts?.[chapter] ?? authored.district
      put(input.chapters, chapter, district === authored.district ? authored : { ...authored, district })
      if (authored.kind === 'scene') put(input.scenes, authored.scene, group.input.scenes[authored.scene])
      for (const fight of encounterIds(authored)) put(input.encounters, fight, group.input.encounters[fight])
      claimed.set(chapter, group)
    }
  }
  requireMatch(claimed.size === launch.chapterCount && Object.keys(input.chapters).length === launch.chapterCount,
    'launch chapter coverage differs')
  for (const [chapter, group] of claimed) {
    const info = group.binding.locations?.[chapter]
    const entry = kingdom.routes[chapter] ?? {}
    const external = group.binding.integration?.requires ?? []
    const root = !input.chapters[chapter].requires.some(need => owned[need] === owned[chapter])
    const after = [...new Set([...(entry.after ?? []), ...(root ? external : [])])]
    if (info || after.length || entry.act) kingdom.routes[chapter] = {
      ...entry, act: info?.act ?? entry.act ?? 1,
      ...(!entry.location && info?.location && { location: info.location }), ...(after.length && { after }),
    }
  }
  for (const [actor, seat] of Object.entries(launch.roster)) {
    requireMatch(input.seats[seat]?.actor === actor && Object.values(input.districts).some(d => d.seats.includes(seat)), 'fixed roster changed')
  }
  requireMatch(Object.values(input.districts).flatMap(d => d.seats).length === Object.keys(launch.roster).length, 'fixed roster is incomplete')
  for (const [id, route] of Object.entries(launch.dates)) {
    const actual = input.crownwheel.dates[id]
    requireMatch(actual && input.seats[actual.seat]?.actor === route.actor && (actual.consent.contact ?? null) === route.contact
      && same(actual.venues, route.venues), 'date changed for ' + id)
  }
  requireMatch(Object.keys(input.crownwheel.dates).length === Object.keys(launch.dates).length, 'date coverage differs')
  for (const [id, guest] of Object.entries(launch.guests)) {
    const actual = input.contacts[id]
    requireMatch(actual?.seat === guest.guestSeat && actual.homeSeat === guest.fixedSeat && same(actual.formations, guest.form),
      'guest formation changed for ' + id)
  }

  // Keep the predecessor's approved place/venue art. Add map navigation for appended chapters.
  for (const [district, map] of Object.entries(input.presentation?.maps ?? {})) {
    const fallback = districtMap({ ...input, presentation: undefined }, district)
    for (const [id, chapter] of Object.entries(input.chapters)) {
      if (visitsDistrict(chapter, district) && !Object.hasOwn(map.chapters, id)) {
        const defaultPlace = fallback.chapters[id]
        map.chapters[id] = plan.places?.[district]?.[id] ?? (map.places[defaultPlace] ? defaultPlace : map.start)
      }
    }
  }
  bindRestoration(input, claimed, ledger)
  return parseCampaignInput(input)
}

async function writeSame(path, body) {
  try {
    await writeFile(path, body, { flag: 'wx' })
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
    requireMatch(await readFile(path, 'utf8') === body, 'existing output differs: ' + path)
  }
}

async function run() {
  const { values } = parseArgs({ options: {
    book: { type: 'string' }, launch: { type: 'string' }, plan: { type: 'string' },
    base: { type: 'string' }, 'base-sha256': { type: 'string' }, out: { type: 'string' },
  } })
  requireMatch(Object.keys(values).length === 6, 'use --book, --launch, --plan, --base, --base-sha256 and --out')
  const book = await realpath(values.book)
  const [launchBytes, planBytes, baseBytes] = await Promise.all([contained(book, values.launch), readFile(values.plan), readFile(values.base)])
  const launch = decode(launchBytes)
  const plan = decode(planBytes)
  requireMatch(launch.schema === 1 && launch.kind === 'qs2-kingdom-chapter-map' && plan.schema === 1
    && plan.launchSha256 === digest(launchBytes) && values['base-sha256'] === digest(baseBytes), 'book or predecessor pin changed')
  const ledgerBytes = await contained(book, plan.restorationLedger.path)
  const ledgerSha256 = digest(ledgerBytes)
  const ledger = decode(ledgerBytes)
  requireMatch(ledgerSha256 === plan.restorationLedger.sha256 && ledger.schema === 1 && same(ledger.ranker, launch.ranker),
    'restoration ledger or Ranker pin changed')
  const groups = new Map()
  for (const descriptor of launch.groups) {
    requireMatch(!groups.has(descriptor.id), 'repeated group ' + descriptor.id)
    groups.set(descriptor.id, { ...await readGroup(book, descriptor, launch.ranker), descriptor })
  }
  const scope = structuredClone(launch)
  const supplements = []
  for (const path of plan.restorationSupplements ?? []) {
    const { descriptor, group, chapters, finish } = await readSupplement(book, path, ledger, launch.ranker, launch.kingdom)
    requireMatch(!groups.has(descriptor.id), 'repeated supplement ' + descriptor.id)
    for (const chapter of chapters) {
      requireMatch(!Object.hasOwn(scope.chapterOwners, chapter), 'supplement replaces chapter ' + chapter)
      put(scope.chapterOwners, chapter, descriptor.id)
    }
    scope.chapterCount += chapters.length
    groups.set(descriptor.id, { ...group, descriptor })
    const approach = plan.kingdom.approach
    const route = plan.kingdom.routes[approach] ?? { act: 4 }
    plan.kingdom.routes[approach] = { ...route, after: [...new Set([...(route.after ?? []), ...finish])] }
    supplements.push(descriptor.id)
  }
  const assembled = assembleKingdom(scope, groups, parseCampaignInput(decode(baseBytes)), plan, ledger)
  const source = encode(assembled)
  const credited = Object.values(assembled.kingdom.rescues).flatMap(rescue => rescue.keys)
  const receipt = { schema: 1, launch: { path: values.launch, sha256: digest(launchBytes) }, planSha256: digest(planBytes),
    predecessorCampaignSha256: digest(baseBytes), restorationLedger: { path: plan.restorationLedger.path, sha256: ledgerSha256,
      credited, required: ledger.totals.required }, campaign: { sha256: digest(source), bytes: Buffer.byteLength(source) },
    groups: [...groups.values()].map(group => group.receipt), supplements, ranker: launch.ranker }
  await mkdir(values.out, { recursive: true })
  await writeSame(resolve(values.out, 'campaign.json'), source)
  await writeSame(resolve(values.out, 'intake.json'), encode(receipt))
  console.log(JSON.stringify({ campaign: receipt.campaign, groups: receipt.groups.length, chapters: scope.chapterCount }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch(error => { console.error(error.message); process.exitCode = 1 })
}
