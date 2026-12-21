import { chapterNeeds, QUEEN_OUTCOMES } from './kingdom'
import { QUEST_OUTFITS, questCombatOutfit } from '../quest-art'
import { contactScene } from './contacts'
import type { Dialogue } from './dialogue'
import { canonTextOnlySpeaker, districtMap, ELARION_ART_PATH, visitsDistrict } from './presentation'
import { OBJECTIVE, TECHNIQUES, WEAPONS } from './battle'
import { availableDistricts, CAMPAIGN_SCHEMA, COMPANY_IDS, PROJECT_IDS, SISTER_SCHEMA, partyOf, relationshipOf, type CampaignInput, type EncounterChapter } from './input'

const ID = /^[a-z][a-z0-9-]{0,63}$/
const gifts = ['sweep', 'pin', 'light', 'shelter', 'aid'] as const
const routes = {
  road: ['encounter'], district: ['stores', 'ford'], claim: ['encounter'], defense: ['hold', 'escort'],
  recovery: ['encounter'], assault: ['road', 'ford'], expedition: ['encounter'], shared: ['departures', 'provisions'],
} as const

function fail(at: string, message: string): never {
  throw new Error(`Elarion ${at}: ${message}`)
}

function object(value: unknown, at: string, fields?: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail(at, 'expected an object')
  const row = value as Record<string, unknown>
  for (const key of Object.keys(row)) {
    if (fields && !fields.includes(key)) fail(at, `unknown key ${key}`)
  }
  return row
}

function text(value: unknown, at: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 3000) fail(at, 'expected text')
  return value
}

function id(value: unknown, at: string): string {
  if (typeof value !== 'string' || !ID.test(value) || Object.hasOwn(Object.prototype, value)) fail(at, 'expected a stable ID')
  return value
}

function integer(value: unknown, at: string, min = 1, max = 999): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) fail(at, `expected an integer from ${min} to ${max}`)
  return value
}

function oneOf<T extends string>(value: unknown, choices: readonly T[], at: string): T {
  if (!choices.includes(value as T)) fail(at, 'unknown value')
  return value as T
}

function list(value: unknown, at: string, min = 0, max = 128): unknown[] {
  if (!Array.isArray(value) || value.length < min || value.length > max) fail(at, `expected ${min}–${max} entries`)
  return value
}

function ids(value: unknown, at: string, min = 0, max = 128) {
  const result = list(value, at, min, max).map(v => id(v, at))
  if (new Set(result).size !== result.length) fail(at, 'duplicate ID')
  return result
}

function entries(value: unknown, at: string, min = 1, max = 128) {
  const result = Object.entries(object(value, at))
  for (const [key] of result) id(key, at)
  if (result.length < min || result.length > max) fail(at, `expected ${min}–${max} records`)
  return result
}

function link(table: object, value: unknown, at: string): string {
  const key = id(value, at)
  if (!Object.hasOwn(table, key)) fail(at, `missing reference ${key}`)
  return key
}

function copy(value: unknown, at: string, fields: readonly string[] = []) {
  const row = object(value, at, ['name', 'text', ...fields])
  text(row.name, at + '.name')
  text(row.text, at + '.text')
  return row
}

type KnownChoices = Map<string, readonly string[]>

function checkDialogue(
  input: CampaignInput, steps: unknown, known: KnownChoices, declared: Set<string>, at: string, depth = 0,
): KnownChoices {
  if (depth > 12) fail(at, 'dialogue is nested too deeply')
  const current = new Map(known)
  const pages = list(steps, at, depth === 0 ? 1 : 0)
  if (depth === 0 && !pages.some(page => !Object.hasOwn(object(page, at), 'when'))) fail(at, 'scene needs a visible page or choice')
  for (const [index, value] of pages.entries()) {
    const here = at + '.' + index
    const step = object(value, here)
    if (Object.hasOwn(step, 'choice')) {
      object(step, here, ['choice', 'prompt', 'options'])
      const choice = id(step.choice, here + '.choice')
      if (declared.has(choice)) fail(here, `duplicate choice ${choice}`)
      declared.add(choice)
      text(step.prompt, here + '.prompt')
      const options = list(step.options, here + '.options', 1, 12).map(option => object(option, here, ['id', 'label', 'then']))
      const optionIds = ids(options.map(o => o.id), here + '.options', 1, 12)
      for (const option of options) {
        text(option.label, here + '.label')
        checkDialogue(input, option.then, new Map(current).set(choice, optionIds), declared, here + '.' + option.id, depth + 1)
      }
      current.set(choice, optionIds)
    } else if (Object.hasOwn(step, 'when')) {
      object(step, here, ['when', 'is', 'then', 'else'])
      const preceding = current.get(id(step.when, here + '.when'))
      if (!preceding?.includes(id(step.is, here + '.is'))) fail(here, 'condition needs an earlier guaranteed choice and option')
      checkDialogue(input, step.then, current, declared, here + '.then', depth + 1)
      if (Object.hasOwn(step, 'else')) checkDialogue(input, step.else, current, declared, here + '.else', depth + 1)
    } else {
      object(step, here, ['text', 'speaker', 'expression'])
      if (step.expression !== undefined) {
        if (step.speaker === undefined) fail(here, 'expression needs a speaker')
        id(step.expression, here + '.expression')
      }
      text(step.text, here + '.text')
      if ('speaker' in step) {
        const speaker = id(step.speaker, here + '.speaker')
        if (!Object.hasOwn(input.actors, speaker) && !Object.hasOwn(input.speakers, speaker)) fail(here, `unknown speaker ${speaker}`)
      }
    }
  }
  return current
}

function checkEncounter(value: unknown, at: string) {
  const row = object(value, at, ['foes', 'objective'])
  const spec = object(row.objective, at + '.objective', ['kind', 'name', 'hp', 'rounds'])
  if (oneOf(spec.kind, ['hold', 'defeat'], at) === 'hold') {
    text(spec.name, at + '.objective.name')
    integer(spec.hp, at + '.objective.hp')
    integer(spec.rounds, at + '.objective.rounds', 1, 30)
  } else object(spec, at + '.objective', ['kind'])
  const foes = list(row.foes, at + '.foes', 1, 8).map(v => object(v, at, ['id', 'name', 'maxHp', 'shield', 'weak', 'power', 'targets']))
  ids(foes.map(f => f.id), at + '.foes', 1, 8)
  for (const foe of foes) {
    text(foe.name, at + '.foe.name')
    integer(foe.maxHp, at + '.foe.maxHp')
    integer(foe.shield, at + '.foe.shield', 0, 30)
    oneOf(foe.weak, WEAPONS, at + '.foe.weak')
    integer(foe.power, at + '.foe.power')
    list(foe.targets, at + '.foe.targets', 1, 16).forEach(target => id(target, at + '.foe.target'))
  }
}

function checkTargets(input: CampaignInput, value: unknown, actors: readonly string[], at: string, hold = false) {
  const key = link(input.encounters, value, at)
  const { foes, objective } = input.encounters[key]!
  if (hold && objective.kind !== 'hold') fail(at, 'defense requires a hold objective')
  const targets = new Set(actors)
  if (objective.kind === 'hold') targets.add(OBJECTIVE)
  for (const foe of foes) {
    if (targets.has(foe.id) || foe.id === OBJECTIVE) fail(at, 'foe ID collides with target ' + foe.id)
    for (const target of foe.targets) if (!targets.has(target)) fail(at, 'unknown battle target ' + target)
  }
}

function checkEncounterRoutes(input: CampaignInput, chapter: EncounterChapter, at: string): void {
  const district = input.districts[chapter.district]!
  if (chapter.rule === 'shared') {
    if (input.schema !== SISTER_SCHEMA) fail(at, 'shared encounter needs the sister schema')
    const districts = input.waves?.find(wave => wave.districts.includes(chapter.district))?.districts
      ?? Object.keys(input.districts).filter(id => !input.canon || id !== input.startDistrict)
    const departures = object(chapter.departures, at + '.departures', districts)
    for (const key of districts) {
      const departure = object(departures[key], at + '.' + key, ['seats', 'encounter', 'returnChapter'])
      const seats = ids(departure.seats, at + '.seats', 1, 5)
      if (seats.some(seat => !input.districts[key]!.seats.includes(seat))) fail(at, 'deployment seat is outside its district')
      checkTargets(input, departure.encounter, seats.map(seat => input.seats[seat]!.actor), at + '.' + key)
      const returned = input.chapters[link(input.chapters, departure.returnChapter, at + '.returnChapter')]
      if (returned?.kind !== 'scene' || returned.district !== key || returned.opening || returned.relationship) {
        fail(at, 'return must be a local scene chapter')
      }
    }
    integer(chapter.provisions, at + '.provisions', 0, 9)
    return
  }
  const actors = partyOf(input, district).map(a => a.id)
  const variants = chapter as unknown as Record<string, unknown>
  for (const field of routes[chapter.rule]) checkTargets(input, variants[field], actors, at + '.' + field, chapter.rule === 'defense')
  if (chapter.rule === 'assault' && !district.seats.includes(chapter.watchSeat)) fail(at, 'watch seat is outside this district')
}

function checkDates(input: Extract<CampaignInput, { schema: 2 }>, choices: ReadonlyMap<string, { choices: KnownChoices }>) {
  const wheel = object(input.crownwheel, 'crownwheel', ['venues', 'dates'])
  const venues = object(wheel.venues, 'crownwheel.venues')
  for (const [key, raw] of entries(venues, 'crownwheel.venues')) {
    const venue = object(raw, key, ['name', 'kind', 'district', 'after'])
    text(venue.name, key + '.name')
    if (oneOf(venue.kind, ['hub', 'inn'], key + '.kind') === 'inn') {
      const district = link(input.districts, venue.district, key + '.district')
      if ('after' in venue && input.chapters[link(input.chapters, venue.after, key + '.after')]!.district !== district) fail(key, 'inn needs a local prerequisite')
    } else object(venue, key, ['name', 'kind'])
  }
  const placed = new Set(Object.values(input.districts).flatMap(district => [...district.seats]))
  for (const [key, raw] of entries(wheel.dates, 'crownwheel.dates', 1, 256)) {
    const date = object(raw, key, ['seat', 'name', 'venues', 'requires', 'consent', 'visit', 'invitation', 'night', 'farewell', 'perks'])
    if (date.name !== undefined) text(date.name, key + '.name')
    const seat = link(input.seats, date.seat, key + '.seat')
    const allowedVenues = ids(date.venues, key + '.venues', 1).map(venue => link(venues, venue, key + '.venues'))
    const consent = object(date.consent, key + '.consent')
    const needs = ids(date.requires, key + '.requires', 'contact' in consent ? 0 : 1)
    const known = needs.map(need => choices.get(link(input.chapters, need, key + '.requires'))!.choices)
    if ('contact' in consent) {
      object(consent, key + '.consent', ['contact'])
      const contacts = input.contacts ?? {}
      const contact = contacts[link(contacts, consent.contact, key + '.consent')]!
      if (contact.seat !== seat || !contact.courtship) fail(key, 'date needs the same contact and a courtship')
      for (const venueId of allowedVenues) {
        const venue = input.crownwheel.venues[venueId]!
        if (venue.kind === 'inn' && venue.district !== contact.district) fail(key, 'contact date needs a local inn or Hub')
      }
    } else {
      if (!placed.has(seat)) fail(key, 'date needs a seated Heroine')
      object(consent, key + '.consent', ['choice', 'option'])
      const choice = id(consent.choice, key + '.consent.choice')
      const option = id(consent.option, key + '.consent.option')
      if (!known.some(prior => prior.get(choice)?.includes(option))) fail(key, 'date needs a consent option from a required scene')
    }
    const invitation = object(date.invitation, key + '.invitation', ['speaker', 'text', 'expression'])
    if (invitation.speaker !== input.seats[seat]!.actor) fail(key, 'the seated Heroine must give the night invitation')
    const pages = [...list(date.visit, key + '.visit', 1), invitation, ...list(date.night, key + '.night', 1), ...(date.farewell === undefined ? [] : list(date.farewell, key + '.farewell', 1))]
    for (const page of pages) {
      object(page, key, ['speaker', 'text', 'expression'])
      checkDialogue(input, [page], new Map(), new Set(), key)
    }
    for (const perk of list(date.perks, key + '.perks', 4, 4)) text(perk, key + '.perk')
  }
}

function checkGraph(input: CampaignInput) {
  const graph = new Map<string, { ancestors: Set<string>; choices: KnownChoices }>()
  const visiting = new Set<string>()
  const declaredChoices = new Set<string>()
  const usedScenes = new Set<string>()
  const openedSeats = new Set<string>()
  const uniqueRules = new Map<string, string>()
  const scope = (district: string, rule: string) => (input.schema === 2 ? district : '') + '/' + rule

  function visit(key: string) {
    const cached = graph.get(key)
    if (cached) return cached
    if (visiting.has(key)) fail(key, 'chapter dependency cycle')
    visiting.add(key)
    const chapter = input.chapters[key]!
    const at = 'chapter ' + key
    const choices: KnownChoices = new Map()
    const ancestors = new Set<string>()
    for (const need of chapterNeeds(input, key)) {
      const previous = visit(link(input.chapters, need, at + '.requires'))
      ancestors.add(need)
      for (const ancestor of previous.ancestors) ancestors.add(ancestor)
      for (const [choice, options] of previous.choices) choices.set(choice, options)
    }
    if (chapter.kind === 'scene') {
      const scene = link(input.scenes, chapter.scene, at + '.scene')
      if (usedScenes.has(scene)) fail(at, 'scene already belongs to another chapter')
      usedScenes.add(scene)
      if (chapter.opening !== undefined) {
        if (!input.districts[chapter.district]!.seats.includes(chapter.opening)) fail(at, 'opening seat is outside this district')
        if (openedSeats.has(chapter.opening)) fail(at, 'opening seat already has a chapter')
        openedSeats.add(chapter.opening)
      }
      for (const [choice, options] of checkDialogue(input, input.scenes[scene]!.steps, choices, declaredChoices, at)) choices.set(choice, options)
    } else {
      if (chapter.rule !== 'expedition' && chapter.rule !== 'road' && chapter.rule !== 'shared') {
        const scoped = scope(chapter.district, chapter.rule)
        if (uniqueRules.has(scoped)) fail(at, 'duplicate ' + chapter.rule + ' rules chapter')
        uniqueRules.set(scoped, key)
      }
      if (chapter.rule === 'district') {
        const options = choices.get(id(chapter.choice, at + '.choice'))
        if (!options || options.length !== Object.keys(chapter.outcomes).length || options.some(option => !Object.hasOwn(chapter.outcomes, option))) {
          fail(at, 'district outcomes need a mapping for each option of a required choice')
        }
      }
      checkEncounterRoutes(input, chapter, at)
    }
    const result = { ancestors, choices }
    graph.set(key, result)
    visiting.delete(key)
    return result
  }

  for (const key of Object.keys(input.chapters)) visit(key)
  if (usedScenes.size !== Object.keys(input.scenes).length) fail('scenes', 'every scene needs a chapter')
  for (const district of input.schema === 2 ? Object.keys(input.districts) : ['']) {
    const ruleChapter = (rule: string) => uniqueRules.get(scope(district, rule))
    const requires = (rule: string, need: string) => {
      const chapter = ruleChapter(rule)
      const prior = ruleChapter(need)
      if (chapter && (!prior || !graph.get(chapter)!.ancestors.has(prior))) fail(chapter, 'missing ' + need + ' prerequisite')
    }
    requires('defense', 'claim')
    requires('recovery', 'defense')
    requires('assault', 'defense')
    const defense = ruleChapter('defense')
    const recovery = ruleChapter('recovery')
    if (defense && !recovery) fail(defense, 'missing recovery chapter')
    if (recovery) {
      const beforeDefense = graph.get(defense!)!.ancestors
      for (const ancestor of graph.get(recovery)!.ancestors) {
        if (ancestor !== defense && !beforeDefense.has(ancestor)) fail(recovery, 'recovery must open immediately on defeat')
      }
      for (const [key, { ancestors }] of graph) if (ancestors.has(recovery)) fail(key, 'recovery cannot be a mandatory prerequisite')
    }
    if (ruleChapter('district') && ruleChapter('claim')) requires('claim', 'district')
  }
  if (input.schema === 2) {
    for (const [key, chapter] of Object.entries(input.chapters)) {
      if (chapter.kind !== 'encounter' || chapter.rule !== 'shared') continue
      for (const [district, departure] of Object.entries(chapter.departures)) {
        const claim = uniqueRules.get(scope(district, 'claim'))
        if (!claim || !graph.get(key)!.ancestors.has(claim)) fail(key, 'shared chapter needs both district claims')
        const prerequisites = chapterNeeds(input, departure.returnChapter)
        if (!prerequisites.includes(key)) fail(key, 'return chapter needs this shared result')
        if (prerequisites.some(need => need !== key && !graph.get(key)!.ancestors.has(need))) {
          fail(key, 'return chapter needs a prerequisite outside this deployment')
        }
      }
    }
  }
  return graph
}

function checkWaves(input: Extract<CampaignInput, { schema: 2 }>) {
  const districtWaves = new Map<string, number>()
  if (input.canon) districtWaves.set(input.canon.hub.district, -1)
  const waves = list(input.waves, 'waves', 1, 4)
  let previous: string[] = []
  for (const [index, raw] of waves.entries()) {
    const at = 'wave ' + (index + 1)
    const wave = object(raw, at, ['districts', 'after'])
    const districts = ids(wave.districts, at + '.districts', 2, 2)
    for (const district of districts) {
      link(input.districts, district, at)
      if (districtWaves.has(district)) fail(at, 'district is already in a wave')
      districtWaves.set(district, index)
    }
    const after = ids(wave.after, at + '.after', index ? 2 : 0, index ? 2 : 0)
    if (!index && !input.canon && !districts.includes(input.startDistrict)) fail(at, 'first wave needs the starting district')
    if (index && !Object.values(input.chapters).some(chapter => chapter.kind === 'encounter' && chapter.rule === 'shared'
      && chapter.departures && previous.includes(chapter.district)
      && previous.every(district => after.includes(chapter.departures[district]?.returnChapter ?? '')))) {
      fail(at, 'wave needs both return chapters of the preceding pair')
    }
    previous = districts
  }
  if (districtWaves.size !== Object.keys(input.districts).length) fail('waves', 'every district needs a wave')
  for (const [key, chapter] of Object.entries(input.chapters)) {
    if ((input.kingdom?.routes[key]?.act ?? 1) === 1
      && chapterNeeds(input, key).some(id => districtWaves.get(input.chapters[id]?.district ?? '')! > districtWaves.get(chapter.district)!)) {
      fail(key, 'chapter cannot require a later wave')
    }
  }
}

function checkRestorationLedger(value: unknown) {
  const full = object(value, 'restoration ledger')
  const entriesByKingdom = Object.entries(full)
  if (!entriesByKingdom.length || entriesByKingdom.length > 5) fail('restoration ledger', 'expected one to five kingdoms')
  const known = new Set<number>()
  for (const [kingdom, data] of entriesByKingdom) {
    const at = 'restoration ledger ' + id(kingdom, 'restoration ledger')
    const row = object(data, at, ['crownedStones', 'strongholdStones', 'formerQueens'])
    const stones = [...list(row.crownedStones, at + '.crownedStones', 1, 8),
      ...list(row.strongholdStones, at + '.strongholdStones', 1, 2)]
      .map(stone => integer(stone, at + '.stone', 1, 50))
    for (const stone of stones) {
      if (known.has(stone)) fail(at, 'stone is assigned twice')
      known.add(stone)
    }
    const keys = ids(row.formerQueens, at + '.formerQueens', 1, 50)
    const expected = stones.flatMap(stone => [1, 2, 3, 4, 5].map(share => 'former-queen-' + stone + '-' + share))
    if (keys.length !== expected.length || expected.some(key => !keys.includes(key))) {
      fail(at, 'ledger must name all five Queen shares for each stone')
    }
  }
}

function checkKingdom(input: Extract<CampaignInput, { schema: 2 }>) {
  const realm = object(input.kingdom, 'kingdom', ['id', 'routes', 'crowns', 'strongholds', 'rescues', 'approach', 'finale'])
  if (!input.waves) fail('kingdom', 'a kingdom needs ordered district waves')
  const kingdom = id(realm.id, 'kingdom.id')
  for (const [key, value] of entries(realm.routes, 'kingdom.routes', 0, 512)) {
    const at = 'kingdom route ' + link(input.chapters, key, 'kingdom.routes')
    const route = object(value, at, ['act', 'location', 'after'])
    integer(route.act, at + '.act', 1, 4)
    if (route.location !== undefined) text(route.location, at + '.location')
    if (route.after !== undefined) for (const need of ids(route.after, at + '.after')) link(input.chapters, need, at)
  }
  const scene = (value: unknown, at: string) => {
    const chapter = link(input.chapters, value, at)
    if (input.chapters[chapter]!.kind !== 'scene' || relationshipOf(input, chapter)) fail(at, 'milestone needs a campaign scene')
    return chapter
  }
  const entriesOf = (value: unknown, at: string) => value === undefined ? [] : entries(value, at, 0)
  const stones = new Set<number>()
  const uniqueStone = (value: unknown, at: string) => {
    const stone = integer(value, at + '.stone', 1, 50)
    if (stones.has(stone)) fail(at, 'duplicate crown stone')
    stones.add(stone)
  }
  for (const [district, value] of entriesOf(realm.crowns, 'kingdom.crowns')) {
    const at = 'crown ' + link(input.districts, district, 'kingdom.crowns')
    const crown = object(value, at, ['chapter', 'stone'])
    const chapter = scene(crown.chapter, at)
    uniqueStone(crown.stone, at)
    if (input.chapters[chapter]!.district !== district) fail(at, 'crown needs its own district')
  }
  const seals = new Set<string>()
  for (const [key, value] of entriesOf(realm.strongholds, 'kingdom.strongholds')) {
    const at = 'stronghold ' + key
    const stronghold = object(value, at, ['name', 'chapter', 'choice', 'stone'])
    uniqueStone(stronghold.stone, at)
    text(stronghold.name, at + '.name')
    const chapter = scene(stronghold.chapter, at + '.chapter')
    if (seals.has(chapter)) fail(at, 'duplicate stronghold verdict')
    seals.add(chapter)
    id(stronghold.choice, at + '.choice')
  }
  const returns = new Set<string>()
  const encounters = new Set<string>()
  const credited = new Set<string>()
  for (const [key, value] of entriesOf(realm.rescues, 'kingdom.rescues')) {
    const at = 'rescue ' + key
    const rescue = object(value, at, ['chapter', 'encounter', 'keys'])
    const chapter = scene(rescue.chapter, at + '.chapter')
    const encounter = link(input.chapters, rescue.encounter, at + '.encounter')
    const fight = input.chapters[encounter]!
    if (fight.kind !== 'encounter' || fight.rule === 'defense') fail(at, 'bound encounter must require victory')
    if (returns.has(chapter) || encounters.has(encounter)) fail(at, 'duplicate rescue milestone')
    returns.add(chapter)
    encounters.add(encounter)
    const keys = ids(rescue.keys, at + '.keys', 5, 5)
    const first = keys[0]!.match(/^former-queen-([1-9][0-9]?)-[1-5]$/)
    if (!first || !stones.has(Number(first[1])) || keys.some(key => !key.startsWith('former-queen-' + first[1] + '-')
      || !/^former-queen-[1-9][0-9]?-[1-5]$/.test(key) || credited.has(key))) fail(at, 'rescue needs five original shares of one declared stone')
    for (const key of keys) credited.add(key)
  }
  if (realm.approach !== undefined) scene(realm.approach, 'kingdom.approach')
  if (realm.finale !== undefined) {
    const at = 'kingdom.finale'
    const finale = object(realm.finale, at, ['rite', 'ending', 'ledger'])
    scene(finale.rite, at + '.rite')
    scene(finale.ending, at + '.ending')
    checkRestorationLedger(finale.ledger)
    const row = input.kingdom!.finale!.ledger[kingdom]
    if (!realm.approach || !row) fail(at, 'finale needs this kingdom approach')
    if (Object.values(input.kingdom!.crowns ?? {}).some(crown => !row.crownedStones.includes(crown.stone))
      || Object.values(input.kingdom!.strongholds ?? {}).some(seal => !row.strongholdStones.includes(seal.stone))
      || [...credited].some(key => !row.formerQueens.includes(key))) fail(at, 'local credits do not belong to this kingdom')
  }
}

function checkKingdomGraph(
  input: Extract<CampaignInput, { schema: 2 }>,
  graph: ReturnType<typeof checkGraph>,
) {
  const kingdom = input.kingdom!
  for (const [key, verdict] of Object.entries(kingdom.strongholds ?? {})) {
    const options = graph.get(verdict.chapter)!.choices.get(verdict.choice)
    if (!options || options.length !== QUEEN_OUTCOMES.length || QUEEN_OUTCOMES.some(outcome => !options.includes(outcome))) {
      fail('stronghold ' + key, 'verdict needs both authored Queen outcomes')
    }
    const priorChoice = chapterNeeds(input, verdict.chapter).some(chapter => graph.get(chapter)!.choices.has(verdict.choice))
    if (priorChoice) fail('stronghold ' + key, 'verdict choice must be in the verdict scene')
  }
  for (const [key, rescue] of Object.entries(kingdom.rescues ?? {})) {
    if (!graph.get(rescue.chapter)!.ancestors.has(rescue.encounter)) fail('rescue ' + key, 'restoration needs its bound encounter')
  }
  const finale = kingdom.finale
  if (finale && (!graph.get(finale.rite)!.ancestors.has(kingdom.approach!)
    || !graph.get(finale.ending)!.ancestors.has(finale.rite))) {
    fail('kingdom.finale', 'ending needs the rite and the rite needs this approach')
  }
}

function checkRelationshipScenes(input: Extract<CampaignInput, { schema: 2 }>, graph: ReturnType<typeof checkGraph>) {
  if (!Object.values(input.chapters).some(chapter => chapter.kind === 'scene' && chapter.relationship)) return
  const dated = new Map<string, string[]>()
  for (const [key, chapter] of Object.entries(input.chapters)) {
    const relationship = relationshipOf(input, key)
    if (!relationship) {
      if ([...graph.get(key)!.ancestors].some(need => relationshipOf(input, need))) {
        fail(key, 'campaign chapters cannot depend on relationship scenes')
      }
      continue
    }
    const at = 'relationship scene ' + key
    const raw = object(relationship, at, ['kind', 'actor', 'rank', 'afterDate', 'anyOf'])
    const kind = oneOf(raw.kind, ['rank', 'ending', 'friendship', 'followup'], at + '.kind')
    const actor = link(input.actors, raw.actor, at + '.actor')
    if (raw.rank !== undefined || kind === 'rank' || kind === 'ending') integer(raw.rank, at + '.rank', 1, 4)
    if (chapter.kind !== 'scene' || chapter.opening || chapter.unlockLoadouts) fail(at, 'needs its own relationship scene')
    const placed = input.districts[chapter.district]!.seats.some(seat => input.seats[seat]!.actor === actor)
      || Object.values(input.contacts ?? {}).some(contact => contact.district === chapter.district && input.seats[contact.seat]!.actor === actor)
    if (!placed) fail(at, 'actor needs a local seat or contact')
    if (raw.anyOf !== undefined || kind === 'friendship') {
      for (const item of list(raw.anyOf, at + '.anyOf', 1, 8)) {
        const access = object(item, at + '.anyOf')
        if ('choice' in access) {
          object(item, at + '.anyOf', ['choice', 'option', 'chapter'])
          const needed = id(access.choice, at + '.choice')
          const option = id(access.option, at + '.option')
          const source = access.chapter === undefined ? undefined : link(input.chapters, access.chapter, at + '.choice.chapter')
          if (source && (source === key || graph.get(source)!.ancestors.has(key) || input.chapters[source]!.kind !== 'scene'
            || chapterNeeds(input, source).some(need => graph.get(need)!.choices.has(needed)))) {
            fail(at, 'choice source must be an independent scene that owns the choice')
          }
          const candidates = source ? [source] : chapterNeeds(input, key)
          if (!candidates.some(need => graph.get(need)!.choices.get(needed)?.includes(option))) {
            fail(at, 'choice needs a guaranteed prerequisite option')
          }
        } else {
          object(item, at + '.anyOf', ['contact', 'outcome'])
          const contact = input.contacts![link(input.contacts ?? {}, access.contact, at + '.contact')]!
          const outcome = oneOf(access.outcome, ['courting', 'recruitment-declined', 'courtship-declined'], at + '.outcome')
          if (input.seats[contact.seat]!.actor !== actor) fail(at, 'contact must belong to the same actor')
          if (outcome !== 'recruitment-declined' && !contact.courtship) fail(at, 'contact needs a courtship')
        }
      }
    }
    if (raw.afterDate === undefined) continue
    const required = Array.isArray(raw.afterDate) ? list(raw.afterDate, at + '.afterDate', 1, 8) : [raw.afterDate]
    const prerequisites = required.flatMap(value => {
      const after = object(value, at + '.afterDate', ['date', 'venue'])
      const route = input.crownwheel.dates[link(input.crownwheel.dates, after.date, at + '.afterDate.date')]!
      if (input.seats[route.seat]!.actor !== actor) fail(at, 'date must belong to the same actor')
      const venue = after.venue === undefined ? undefined : oneOf(after.venue, route.venues, at + '.afterDate.venue')
      const before = [...route.requires]
      if (venue) {
        const location = input.crownwheel.venues[venue]!
        if (location.kind === 'inn' && location.after) before.push(location.after)
      }
      if ('contact' in route.consent) {
        const contact = input.contacts![route.consent.contact]!
        before.push(...contact.introduction.requires, ...contact.recruitment.requires, ...contact.courtship!.requires,
          ...contact.followups.slice(0, contact.courtship!.friendship).flatMap(visit => visit.requires))
      }
      return before
    })
    dated.set(key, prerequisites)
  }
  const milestoneNeeds = new Map<string, string>()
  for (const route of Object.values(input.heroineRoutes ?? {})) {
    if (route.friend.chapter !== route.opening) milestoneNeeds.set(route.friend.chapter, route.opening)
    milestoneNeeds.set(route.trusted.chapter, route.friend.chapter)
    milestoneNeeds.set(route.courtship.chapter, route.trusted.chapter)
    milestoneNeeds.set(route.commitment.chapter, route.courtship.chapter)
    milestoneNeeds.set(route.ending, route.commitment.chapter)
  }
  const seen = new Set<string>()
  const active = new Set<string>()
  function visit(key: string) {
    if (active.has(key)) fail(key, 'relationship date dependency cycle')
    if (seen.has(key)) return
    active.add(key)
    for (const need of [...chapterNeeds(input, key), ...(dated.get(key) ?? [])]) visit(need)
    const milestone = milestoneNeeds.get(key)
    if (milestone) visit(milestone)
    for (const route of Object.values(input.heroineRoutes ?? {})) {
      if (route.progressDate?.chapters.includes(key)) {
        for (const need of input.crownwheel.dates[route.progressDate.date]!.requires) visit(need)
      }
    }
    active.delete(key)
    seen.add(key)
  }
  for (const key of new Set([...dated.keys(), ...milestoneNeeds.keys()])) visit(key)
}

function checkContacts(input: Extract<CampaignInput, { schema: 2 }>, occupied: Set<string>) {
  if (input.contacts === undefined) return
  const visit = (value: unknown, at: string, fields: readonly string[] = []) => {
    const scene = object(value, at, ['name', 'steps', 'requires', ...fields])
    text(scene.name, at + '.name')
    for (const need of ids(scene.requires, at + '.requires')) link(input.chapters, need, at + '.requires')
    checkDialogue(input, scene.steps, new Map(), new Set(), at)
    return scene
  }
  const guests = new Set<string>()
  for (const [id, value] of entries(input.contacts, 'contacts')) {
    const at = 'contact ' + id
    const row = object(value, at, ['district', 'place', 'seat', 'homeSeat', 'introduction', 'recruitment', 'followups', 'courtship', 'revisit', 'formations'])
    const district = link(input.districts, row.district, at + '.district')
    link(districtMap(input, district).places, row.place, at + '.place')
    const seat = link(input.seats, row.seat, at + '.seat')
    const actor = input.seats[seat]!.actor
    if (guests.has(actor)) fail(at, 'contact needs a distinct actor')
    guests.add(actor)
    if (row.homeSeat === undefined) {
      if (occupied.has(actor)) fail(at, 'contact needs a distinct reserve actor outside the fixed district seats')
    } else {
      const home = link(input.seats, row.homeSeat, at + '.homeSeat')
      const homeDistrict = Object.keys(input.districts).find(id => input.districts[id]!.seats.includes(home))
      const hostWave = input.waves?.findIndex(wave => wave.districts.includes(district)) ?? -1
      const homeWave = input.waves?.findIndex(wave => wave.districts.includes(homeDistrict ?? '')) ?? -1
      if (home === seat || !homeDistrict || input.seats[home]!.actor !== actor || hostWave < 0 || homeWave <= hostWave) {
        fail(at, 'home seat needs the same actor in a later wave')
      }
    }
    visit(row.introduction, at + '.introduction')
    const invitation = visit(row.recruitment, at + '.recruitment', ['invitedBy'])
    oneOf(invitation.invitedBy, ['contact', 'player'], at + '.invitedBy')
    const followups = list(row.followups, at + '.followups').map(raw => visit(raw, at + '.followup', ['id']))
    for (const key of ids(followups.map(visit => visit.id), at + '.followups')) {
      if (['introduction', 'recruitment', 'courtship', 'revisit'].includes(key)) fail(at, 'followup ID is reserved')
    }
    if (row.courtship !== undefined) {
      const courtship = visit(row.courtship, at + '.courtship', ['friendship'])
      integer(courtship.friendship, at + '.friendship', 1, followups.length)
    }
    if (row.revisit !== undefined) visit(row.revisit, at + '.revisit')
    for (const [key, slot] of entries(row.formations, at + '.formations')) {
      const chapter = input.chapters[link(input.chapters, key, at + '.formations')]!
      if (chapter.kind !== 'encounter' || !visitsDistrict(chapter, district)) fail(at, 'formation needs a local encounter or shared departure')
      const departure = chapter.rule === 'shared' ? chapter.departures[district] : undefined
      const fixed = departure?.seats ?? input.districts[district]!.seats
      const replace = link(input.seats, slot, at + '.formation slot')
      if (!fixed.includes(replace) || (chapter.rule === 'assault' && replace === chapter.watchSeat)) fail(at, 'formation slot is fixed or outside the departure')
      const variants = departure ? [departure.encounter]
        : routes[chapter.rule].map(key => (chapter as unknown as Record<string, string>)[key]!)
      const deployment = fixed.map(seat => seat === replace ? actor : input.seats[seat]!.actor)
      for (const variant of variants) checkTargets(input, variant, deployment, at + '.formation ' + key)
    }
  }
}

function checkPresentation(input: CampaignInput, value: unknown) {
  const spec = object(value, 'presentation', ['maps', 'files', 'actors', 'encounters', 'venues', 'wardrobe', 'scenes', 'contacts', 'dates', 'walking'])
  const files = spec.files === undefined ? {} : object(spec.files, 'presentation.files')
  const paths = new Set<string>()
  for (const [key, raw] of entries(files, 'presentation.files', 0, 8192)) {
    const file = object(raw, key, ['path', 'bytes', 'sha256', 'width', 'height'])
    if (file.width !== undefined || file.height !== undefined) {
      integer(file.width, key + '.width', 1, 8192)
      integer(file.height, key + '.height', 1, 8192)
    }
    if (typeof file.path !== 'string' || !ELARION_ART_PATH.test(file.path) || typeof file.sha256 !== 'string'
      || file.path.split('.').at(-2) !== file.sha256) fail(key, 'expected a hash-named Elarion art file')
    integer(file.bytes, key + '.bytes', 1, 16_000_000)
    if (paths.has(file.path)) fail(key, 'duplicate art file path')
    paths.add(file.path)
  }
  const pathOf = (asset: unknown, at: string) => (files[link(files, asset, at)] as { path: string }).path
  const image = (asset: unknown, at: string) => {
    if (pathOf(asset, at).endsWith('.json')) fail(at, 'expected an image asset')
  }
  const sprite = (value: unknown, at: string, format: 'field' | 'traveler-keys') => {
    const row = object(value, at, ['kind', 'image', 'set', 'outfit', 'pages', 'weapons'])
    if (oneOf(row.kind, ['image', format], at + '.kind') === 'image') {
      object(row, at, ['kind', 'image'])
      return image(row.image, at)
    }
    object(row, at, ['kind', 'set', 'outfit', 'pages', ...(format === 'traveler-keys' ? ['weapons'] : [])])
    integer(row.outfit, at + '.outfit', 1, Number.MAX_SAFE_INTEGER)
    if (!pathOf(row.set, at).endsWith('.json')) fail(at, 'expected a sprite set')
    for (const asset of ids(row.pages, at + '.pages', 1, 32)) image(asset, at)
    if (row.weapons !== undefined) {
      const weapons = object(row.weapons, at + '.weapons', ['set', 'pages'])
      if (!pathOf(weapons.set, at).endsWith('.json')) fail(at, 'expected a weapon set')
      for (const asset of ids(weapons.pages, at + '.weapons.pages', 1, 32)) image(asset, at)
    }
  }
  const optionalEntries = (value: unknown, at: string) => value === undefined ? [] : entries(value, at, 0)
  for (const [actor, value] of optionalEntries(spec.actors, 'actor art')) {
    const at = 'art for ' + actor
    const row = object(value, at, ['field', 'combat', 'portrait'])
    if (!Object.hasOwn(input.actors, actor)) {
      link(input.speakers, actor, at)
      object(row, at, ['portrait'])
      if (canonTextOnlySpeaker(input, actor) && row.portrait !== undefined) fail(at, 'canon NPC dialogue is text-only')
    }
    if (row.field !== undefined) sprite(row.field, at + '.field', 'field')
    if (row.combat !== undefined) sprite(row.combat, at + '.combat', 'traveler-keys')
    if (row.portrait !== undefined) image(row.portrait, at + '.portrait')
  }
  for (const [actor, value] of optionalEntries(spec.walking, 'walking art')) {
    link(input.actors, actor, 'walking actor')
    const row = object(value, actor, ['looks', 'scenes'])
    const looks = object(row.looks, actor + '.looks')
    for (const [key, binding] of entries(looks, actor + '.looks', 1, 5)) {
      if (object(binding, key).kind !== 'field') fail(key, 'walking needs an atlas')
      sprite(binding, actor + '.' + key, 'field')
      for (const ref of (binding as { pages: string[] }).pages) {
        const page = object(files[ref], ref)
        if (page.width === undefined || page.height === undefined) fail(ref, 'walking atlas needs dimensions')
      }
    }
    for (const [scene, look] of Object.entries(object(row.scenes, actor + '.scenes'))) {
      const [district, place, extra] = scene.split('/')
      if (!district || !place || extra || !Object.hasOwn(input.districts, district)
        || !Object.hasOwn(districtMap(input, district).places, place)) fail(scene, 'unknown walking scene')
      link(looks, look, actor + '.' + scene)
    }
  }
  const wardrobe = spec.wardrobe === undefined ? {} : object(spec.wardrobe, 'wardrobe')
  const identities = new Set<string>()
  for (const [actor, value] of entries(wardrobe, 'wardrobe', 0)) {
    const at = 'wardrobe ' + actor
    const playable = Object.hasOwn(input.actors, actor)
    if (!playable) {
      link(input.speakers, actor, at)
      if (canonTextOnlySpeaker(input, actor)) fail(at, 'canon NPC dialogue is text-only')
    }
    const item = object(value, at, ['actorId', 'roster', 'looks'])
    const actorId = text(item.actorId, at + '.actorId')
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(actorId) || identities.has(actorId)) fail(at, 'expected a distinct published actor ID')
    identities.add(actorId)
    const looks = object(item.looks, at + '.looks')
    for (const [key, value] of entries(looks, at + '.looks')) {
      const outfit = oneOf(key, QUEST_OUTFITS, at + '.outfit')
      const look = object(value, at, playable ? ['base', 'expressions', 'field', 'combat'] : ['base', 'expressions'])
      image(look.base, at + '.' + outfit)
      for (const [expression, asset] of optionalEntries(look.expressions, at + '.expressions')) image(asset, at + '.' + expression)
      if (look.field !== undefined) sprite(look.field, at + '.field', 'field')
      if (look.combat !== undefined) {
        if (!questCombatOutfit(outfit)) fail(at, 'combat art needs a Knight outfit')
        sprite(look.combat, at + '.combat', 'traveler-keys')
      }
    }
    if (item.roster !== undefined) link(looks, item.roster, at + '.roster')
  }
  const appearance = (actor: string, value: unknown, at: string, combat = false) => {
    if (canonTextOnlySpeaker(input, actor)) fail(at, 'canon NPC dialogue is text-only')
    const row = object(value, at, ['outfit', 'expression'])
    const outfit = oneOf(row.outfit, QUEST_OUTFITS, at + '.outfit')
    const looks = input.presentation?.wardrobe?.[actor]?.looks
    const look = looks?.[outfit]
    if (!look || (combat && !questCombatOutfit(outfit))) fail(at, 'outfit needs an eligible actor wardrobe entry')
    if (row.expression !== undefined) link(look.expressions ?? {}, row.expression, at + '.expression')
  }
  const cue = (value: unknown, at: string, date?: { venues: readonly string[]; pages: number }) => {
    const row = object(value, at, ['actors', 'splash', ...(date ? ['venue', 'beats'] : [])])
    if (date && row.venue !== undefined && !date.venues.includes(id(row.venue, at + '.venue'))) fail(at, 'date art venue is outside the route')
    if (date && row.beats !== undefined) {
      for (const [beat, asset] of Object.entries(object(row.beats, at + '.beats'))) {
        if (!/^(0|[1-9][0-9]*)$/.test(beat)) fail(at, 'invalid date beat')
        integer(Number(beat), at + '.beats', 0, date.pages - 1)
        image(asset, at + '.' + beat)
      }
    }
    if (row.splash !== undefined) image(row.splash, at + '.splash')
    for (const [actor, entry] of optionalEntries(row.actors, at + '.actors')) appearance(actor, entry, at + '.' + actor)
  }
  for (const [scene, value] of optionalEntries(spec.scenes, 'scene art')) cue(value, link(input.scenes, scene, 'scene art'))
  const dates = input.schema === SISTER_SCHEMA ? input.crownwheel.dates : {}
  for (const [date, value] of optionalEntries(spec.dates, 'date art')) {
    const at = 'date art ' + link(dates, date, 'date art')
    const route = dates[date]!
    const counts = { visit: route.visit.length, invitation: 1, night: route.night.length, farewell: route.farewell?.length ?? 0 }
    for (const [phase, entry] of Object.entries(object(value, at, ['visit', 'invitation', 'night', 'farewell']))) {
      const pages = counts[phase as keyof typeof counts]
      if (!pages) fail(at, 'art has no authored date phase')
      cue(entry, at + '.' + phase, { venues: route.venues, pages })
    }
  }
  const contacts = input.schema === SISTER_SCHEMA ? input.contacts ?? {} : {}
  for (const [contact, value] of optionalEntries(spec.contacts, 'contact art')) {
    const at = 'contact art ' + link(contacts, contact, 'contact art')
    for (const [event, entry] of entries(value, at)) {
      if (!contactScene(contacts[contact]!, event)) fail(at, 'unknown contact conversation')
      cue(entry, at + '.' + event)
    }
  }
  for (const [key, value] of optionalEntries(spec.encounters, 'encounter art')) {
    const encounter = input.encounters[link(input.encounters, key, 'encounter art')]!
    const row = object(value, key, ['backdrop', 'foes', 'allies'])
    for (const [actor, entry] of optionalEntries(row.allies, key + '.allies')) {
      link(input.actors, actor, key + '.allies')
      appearance(actor, entry, key + '.' + actor, true)
    }
    if (row.backdrop !== undefined) image(row.backdrop, key + '.backdrop')
    for (const [foe, asset] of optionalEntries(row.foes, key + '.foes')) {
      if (input.schema === 2 && input.canon) fail(key, 'canon opponents use text-only combat cards')
      if (!encounter.foes.some(enemy => enemy.id === foe)) fail(key, 'art names a foe outside the encounter')
      image(asset, key + '.' + foe)
    }
  }
  const venues = input.schema === SISTER_SCHEMA ? input.crownwheel.venues : {}
  for (const [venue, art] of optionalEntries(spec.venues, 'venue art')) {
    link(venues, venue, 'venue art')
    image(art, venue + '.backdrop')
  }
  for (const [district, value] of optionalEntries(spec.maps, 'district maps')) {
    const at = 'map ' + link(input.districts, district, 'district maps')
    const map = object(value, at, ['places', 'start', 'roads', 'chapters', 'encounters', 'venues', 'backdrop'])
    const places = object(map.places, at + '.places')
    for (const [place, spot] of entries(places, at + '.places')) {
      const point = object(spot, place, ['name', 'x', 'y', 'image'])
      if (point.image !== undefined) image(point.image, place + '.image')
      text(point.name, place)
      integer(point.x, place + '.x', 10, 90)
      integer(point.y, place + '.y', 14, 86)
    }
    const start = link(places, map.start, at + '.start')
    const roads = list(map.roads, at + '.roads', 0, 256).map(raw => {
      const road = ids(raw, at + '.road', 2, 2)
      return road.map(place => link(places, place, at + '.road'))
    })
    const seen = new Set([start])
    for (const _place of Object.keys(places)) {
      for (const [from, to] of roads) if (seen.has(from!) || seen.has(to!)) { seen.add(from!); seen.add(to!) }
    }
    if (seen.size !== Object.keys(places).length) fail(at, 'disconnected place')
    const local = Object.entries(input.chapters).filter(([, chapter]) => visitsDistrict(chapter, district))
    const chapters = object(map.chapters, at + '.chapters', local.map(([id]) => id))
    const variants = new Set<string>()
    for (const [id, chapter] of local) {
      link(places, chapters[id], at + '.' + id)
      if (chapter.kind === 'encounter') {
        if (chapter.rule === 'shared') variants.add(chapter.departures[district]!.encounter)
        else {
          const row = chapter as unknown as Record<string, string>
          for (const field of routes[chapter.rule]) variants.add(row[field]!)
        }
      }
    }
    for (const [encounter, place] of optionalEntries(map.encounters, at + '.encounters')) {
      if (!variants.has(encounter)) fail(at, 'encounter belongs to another map')
      link(places, place, at + '.' + encounter)
    }
    const localVenues = Object.entries(venues).filter(([, venue]) => venue.kind === 'hub' || venue.district === district)
    const placedVenues = map.venues === undefined ? {} : object(map.venues, at + '.venues', localVenues.map(([id]) => id))
    for (const [venue] of localVenues) link(places, placedVenues[venue], at + '.' + venue)
    if (map.backdrop !== undefined) image(map.backdrop, at + '.backdrop')
  }
}

const BATTLE_FIELDS = ['maxHp', 'weapon', 'gift', 'technique'] as const

function checkFighter(value: Record<string, unknown>, at: string) {
  integer(value.maxHp, at + '.maxHp')
  oneOf(value.weapon, WEAPONS, at)
  oneOf(value.gift, gifts, at)
  oneOf(value.technique, TECHNIQUES, at)
}

function checkCanonEntry(input: Extract<CampaignInput, { schema: 2 }>, graph: ReturnType<typeof checkGraph>) {
  const at = 'canon'
  const canon = object(input.canon, at, ['opening', 'hub', 'recommendation'])
  const hub = object(canon.hub, at + '.hub', ['district', 'place', 'venue', 'road'])
  const district = link(input.districts, hub.district, at + '.hub.district')
  const id = link(input.chapters, canon.opening, at + '.opening')
  const opening = input.chapters[id]!
  if (district !== input.startDistrict || opening.kind !== 'scene' || opening.district !== district
    || opening.opening || opening.relationship || chapterNeeds(input, id).length) {
    fail(at + '.opening', 'the prologue must open in the start district with no prerequisites')
  }
  const map = input.presentation?.maps?.[district]
  if (!map) fail(at + '.hub', 'the hub needs a published district map')
  const place = link(map.places, hub.place, at + '.hub.place')
  const venue = link(input.crownwheel.venues, hub.venue, at + '.hub.venue')
  if (input.crownwheel.venues[venue]!.kind !== 'hub' || map.chapters[id] !== place || !map.venues?.[venue]) {
    fail(at + '.hub', 'the prologue and hub venue must have published map places')
  }
  if (hub.road !== undefined) link(map.places, hub.road, at + '.hub.road')
  if (canon.recommendation !== undefined) {
    const path = at + '.recommendation'
    const recommendation = object(canon.recommendation, path, ['choice', 'destinations'])
    const choice = graph.get(id)!.choices.get(text(recommendation.choice, path + '.choice'))
    if (!choice) fail(path + '.choice', 'expected a choice in the prologue')
    for (const [option, value] of entries(recommendation.destinations, path + '.destinations', 1, 12)) {
      oneOf(option, choice, path + '.option')
      const target = object(value, path + '.destination', ['district', 'place', 'objective'])
      if (target.objective !== undefined) text(target.objective, path + '.objective')
      const destination = link(input.districts, target.district, path + '.district')
      if (destination === district || !availableDistricts(input, { read: [id] }).includes(destination)) {
        fail(path, 'the recommended district must be open after the prologue')
      }
      link(districtMap(input, destination).places, target.place, path + '.place')
    }
  }
  if (input.districts[district]!.seats.length !== 0 || Object.values(input.chapters).some(chapter =>
    chapter.kind === 'encounter' && visitsDistrict(chapter, district))) {
    fail(at + '.hub', 'the hub is a social district without fixed fighters or chapter battles')
  }
}

function sceneSpeaks(steps: readonly Dialogue[], actor: string): boolean {
  return steps.some(step => 'choice' in step ? step.options.some(option => sceneSpeaks(option.then, actor))
    : 'when' in step ? sceneSpeaks(step.then, actor) || sceneSpeaks(step.else ?? [], actor) : step.speaker === actor)
}

function checkHeroineRoutes(input: Extract<CampaignInput, { schema: 2 }>, graph: ReturnType<typeof checkGraph>) {
  if (input.heroineRoutes === undefined) return
  if (!input.canon) fail('heroineRoutes', 'heroine routes need the canon entry')
  const openings = new Set<string>()
  for (const [seat, value] of entries(input.heroineRoutes, 'heroineRoutes', 1, 250)) {
    const at = 'heroine route ' + link(input.seats, seat, 'heroineRoutes')
    const district = Object.keys(input.districts).find(id => input.districts[id]!.seats.includes(seat))
    if (!district) fail(at, 'heroine routes need a fixed district seat')
    const actor = input.seats[seat]!.actor
    const row = object(value, at, ['opening', 'friend', 'trusted', 'courtship', 'priorCourtship', 'commitment', 'ending', 'dailyDates', 'progressDate'])
    const scene = (value: unknown, field: string) => {
      const key = link(input.chapters, value, at + '.' + field)
      const chapter = input.chapters[key]!
      if (chapter.kind !== 'scene' || chapter.district !== district || (chapter.relationship && chapter.relationship.actor !== actor)) {
        fail(at + '.' + field, 'expected a scene for this seat in its district')
      }
      return { key, chapter }
    }
    const opening = scene(row.opening, 'opening')
    if (openings.has(opening.key) || (opening.chapter.opening && opening.chapter.opening !== seat)
      || !sceneSpeaks(input.scenes[opening.chapter.scene]!.steps, actor)) {
      fail(at + '.opening', 'opening must belong to the same fixed seat')
    }
    openings.add(opening.key)
    const ending = scene(row.ending, 'ending')
    if (ending.chapter.relationship?.kind !== 'ending') fail(at + '.ending', 'expected the native personal ending')
    const milestones = new Set<string>()
    for (const phase of ['friend', 'trusted', 'courtship', 'priorCourtship', 'commitment'] as const) {
      if (phase === 'priorCourtship' && row[phase] === undefined) continue
      const courtship = phase === 'courtship' || phase === 'priorCourtship'
      const field = at + '.' + phase
      const raw = object(row[phase], field, ['chapter', 'choice', 'option'])
      const { key } = scene(raw.chapter, phase)
      if (milestones.has(key)) fail(field, 'each milestone needs its own scene')
      milestones.add(key)
      if (key === ending.key || graph.get(key)!.ancestors.has(ending.key)) fail(field, 'a milestone cannot depend on its personal ending')
      if (courtship || raw.choice !== undefined || raw.option !== undefined) {
        const choice = id(raw.choice, field + '.choice')
        const option = id(raw.option, field + '.option')
        if (!graph.get(key)!.choices.get(choice)?.includes(option)
          || chapterNeeds(input, key).some(need => graph.get(need)!.choices.has(choice))
          || (courtship && option === 'later')) fail(field, 'needs an affirmative option owned by the scene')
      }
    }
    const { courtship, priorCourtship } = input.heroineRoutes[seat]!
    if (priorCourtship && !Object.values(input.crownwheel.dates).some(date => date.seat === seat
      && 'choice' in date.consent && date.consent.choice === priorCourtship.choice && date.consent.option === priorCourtship.option
      && date.requires.includes(priorCourtship.chapter))) {
      fail(at + '.priorCourtship', 'needs the same seat\'s earlier date agreement')
    }
    const consentChapters = graph.get(courtship.chapter)!.ancestors
    const priorChapters = priorCourtship && new Set([priorCourtship.chapter, ...graph.get(priorCourtship.chapter)!.ancestors])
    const pool = ids(row.dailyDates, at + '.dailyDates', 1).map(key => input.crownwheel.dates[link(input.crownwheel.dates, key, at + '.dailyDates')]!)
    if (pool.some(date => date.seat !== seat || !('choice' in date.consent) || date.consent.choice !== courtship.choice
      || date.consent.option !== courtship.option || !date.requires.includes(courtship.chapter))) {
      fail(at + '.dailyDates', 'daily dates need this seat and its exact courtship receipt')
    }
    if (row.progressDate !== undefined) {
      const field = at + '.progressDate'
      const progress = object(row.progressDate, field, ['date', 'venue', 'chapters'])
      const date = input.crownwheel.dates[oneOf(progress.date, ids(row.dailyDates, at + '.dailyDates', 1), field + '.date')]!
      oneOf(progress.venue, date.venues, field + '.venue')
      if (!priorCourtship) fail(field, 'date progress needs an earlier agreement')
      for (const id of ids(progress.chapters, field + '.chapters', 1)) {
        const { chapter } = scene(id, 'progressDate')
        const rule = chapter.relationship
        if (!rule?.afterDate || (rule.kind !== 'rank' && rule.kind !== 'ending')) {
          fail(field, 'date progress needs a dated rank or ending scene for this seat')
        }
      }
    }
    if (!pool.some(date => date.venues.some(venue => input.crownwheel.venues[venue]!.kind === 'hub')
      && date.requires.every(key => key === courtship.chapter || consentChapters.has(key) && (!priorChapters || priorChapters.has(key))))) {
      fail(at + '.dailyDates', 'include a Hub date available when courtship settles')
    }
  }
}

export function parseCampaignInput(value: unknown): CampaignInput {
  const root = object(value, 'campaign')
  if (root.schema !== CAMPAIGN_SCHEMA && root.schema !== SISTER_SCHEMA) fail('campaign', 'unsupported schema')
  object(root, 'campaign', ['schema', 'name', 'actors', 'speakers', 'seats', 'districts', 'scenes', 'chapters', 'encounters', 'projects', 'companies', 'presentation',
    ...(root.schema === SISTER_SCHEMA ? ['startDistrict', 'crownwheel', 'contacts', 'waves', 'kingdom', 'canon', 'heroineRoutes'] : [])])
  text(root.name, 'campaign.name')
  const actors = object(root.actors, 'actors')
  for (const [key, value] of entries(actors, 'actors')) {
    const actor = object(value, key, ['id', 'name', ...BATTLE_FIELDS])
    if (actor.id !== key || key === OBJECTIVE) fail(key, 'actor ID must match its record key and cannot be objective')
    text(actor.name, key + '.name')
    checkFighter(actor, key)
  }
  for (const [key, name] of entries(root.speakers, 'speakers', 0)) {
    if (Object.hasOwn(actors, key)) fail(key, 'speaker ID is already an actor')
    text(name, key)
  }
  const seats = object(root.seats, 'seats')
  for (const [key, value] of entries(seats, 'seats')) {
    const seat = object(value, key, ['actor', 'battle'])
    link(actors, seat.actor, key + '.actor')
    if (seat.battle !== undefined) checkFighter(object(seat.battle, key + '.battle', BATTLE_FIELDS), key + '.battle')
  }
  const districts = object(root.districts, 'districts')
  const occupied = new Set<string>()
  if (root.schema === SISTER_SCHEMA) {
    if (root.waves === undefined && Object.keys(districts).length !== (root.canon === undefined ? 2 : 3)) fail('districts', 'the sister schema needs two districts')
    link(districts, root.startDistrict, 'startDistrict')
  }
  for (const [key, value] of entries(districts, 'districts')) {
    const district = object(value, key, ['name', 'seats', 'places', 'completion'])
    text(district.name, key + '.name')
    const members = ids(district.seats, key + '.seats', root.canon !== undefined && key === root.startDistrict ? 0 : 1, 5)
    const placed = members.map(seat => (seats[link(seats, seat, key)] as { actor: string }).actor)
    if (new Set(placed).size !== members.length) fail(key, 'an actor fills more than one seat in this district')
    if (root.schema === SISTER_SCHEMA) for (const actor of placed) {
      if (occupied.has(actor)) fail(key, 'an actor belongs to more than one sister district')
      occupied.add(actor)
    }
    const places = ['village', 'crossing', 'keep', 'neighbor', 'source'] as const
    const map = object(district.places, key + '.places', places)
    for (const place of places) text(map[place], key + '.' + place)
    copy(district.completion, key + '.completion')
  }
  for (const [key, value] of entries(root.scenes, 'scenes', 0, 512)) text(object(value, key, ['name', 'steps']).name, key + '.name')
  for (const [key, value] of entries(root.encounters, 'encounters', 0, 512)) checkEncounter(value, key)
  for (const [key, value] of entries(root.chapters, 'chapters', 1, 512)) {
    const chapter = object(value, key)
    link(districts, chapter.district, key + '.district')
    ids(chapter.requires, key + '.requires')
    const base = ['kind', 'district', 'requires']
    if (oneOf(chapter.kind, ['scene', 'encounter'], key) === 'scene') {
      object(chapter, key, [...base, 'scene', 'opening', 'unlockLoadouts', ...(root.schema === SISTER_SCHEMA ? ['relationship'] : [])])
      if ('opening' in chapter) id(chapter.opening, key + '.opening')
      if ('relationship' in chapter) object(chapter.relationship, key + '.relationship')
      if ('unlockLoadouts' in chapter && chapter.unlockLoadouts !== true) fail(key, 'unlockLoadouts must be true')
    } else {
      const rule = oneOf(chapter.rule, Object.keys(routes) as (keyof typeof routes)[], key + '.rule')
      copy(chapter, key, [...base, 'rule', 'action', ...routes[rule],
        ...(rule === 'district' ? ['choice', 'outcomes'] : rule === 'assault' ? ['watchSeat'] : [])])
      text(chapter.action, key + '.action')
      if (rule === 'district') {
        for (const [option, outcome] of entries(chapter.outcomes, key + '.outcomes')) oneOf(outcome, ['stores', 'ford'], key + '.' + option)
      }
    }
  }
  const projects = object(root.projects, 'projects', PROJECT_IDS)
  for (const key of PROJECT_IDS) integer(copy(projects[key], key, ['cost']).cost, key + '.cost', 1, 3)
  const companies = object(root.companies, 'companies', COMPANY_IDS)
  for (const key of COMPANY_IDS) copy(companies[key], key)

  const input = value as CampaignInput
  if (input.schema === SISTER_SCHEMA) {
    if (input.kingdom !== undefined) checkKingdom(input)
  }
  const graph = checkGraph(input)
  if (root.presentation !== undefined) checkPresentation(input, root.presentation)
  if (input.schema === SISTER_SCHEMA) {
    if (input.canon !== undefined) checkCanonEntry(input, graph)
    if (input.waves !== undefined) checkWaves(input)
    checkContacts(input, occupied)
    checkDates(input, graph)
    checkHeroineRoutes(input, graph)
    checkRelationshipScenes(input, graph)
    if (input.kingdom) checkKingdomGraph(input, graph)
  }
  return input
}
