import { OBJECTIVE, TECHNIQUES, WEAPONS } from './battle'
import { CAMPAIGN_SCHEMA, COMPANY_IDS, PROJECT_IDS, SISTER_SCHEMA, partyOf, type CampaignInput, type EncounterChapter } from './input'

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

function entries(value: unknown, at: string, min = 1) {
  const result = Object.entries(object(value, at))
  for (const [key] of result) id(key, at)
  if (result.length < min || result.length > 128) fail(at, `expected ${min}–128 records`)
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
      object(step, here, ['text', 'speaker'])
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
    const districts = Object.keys(input.districts)
    const departures = object(chapter.departures, at + '.departures', districts)
    for (const key of districts) {
      const departure = object(departures[key], at + '.' + key, ['seats', 'encounter', 'returnChapter'])
      const seats = ids(departure.seats, at + '.seats', 1, 5)
      if (seats.some(seat => !input.districts[key]!.seats.includes(seat))) fail(at, 'deployment seat is outside its district')
      checkTargets(input, departure.encounter, seats.map(seat => input.seats[seat]!.actor), at + '.' + key)
      const returned = input.chapters[link(input.chapters, departure.returnChapter, at + '.returnChapter')]
      if (returned?.kind !== 'scene' || returned.district !== key || returned.opening) fail(at, 'return must be a local scene chapter')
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
  for (const [key, raw] of entries(wheel.dates, 'crownwheel.dates')) {
    const date = object(raw, key, ['seat', 'venues', 'requires', 'consent', 'visit', 'invitation', 'night', 'perks'])
    const seat = link(input.seats, date.seat, key + '.seat')
    if (!placed.has(seat)) fail(key, 'date needs a seated Heroine')
    for (const venue of ids(date.venues, key + '.venues', 1)) link(venues, venue, key + '.venues')
    const needs = ids(date.requires, key + '.requires', 1)
    const consent = object(date.consent, key + '.consent', ['choice', 'option'])
    const choice = id(consent.choice, key + '.consent.choice')
    const option = id(consent.option, key + '.consent.option')
    const known = needs.map(need => choices.get(link(input.chapters, need, key + '.requires'))!.choices)
    if (!known.some(prior => prior.get(choice)?.includes(option))) fail(key, 'date needs a consent option from a required scene')
    const invitation = object(date.invitation, key + '.invitation', ['speaker', 'text'])
    if (invitation.speaker !== input.seats[seat]!.actor) fail(key, 'the seated Heroine must give the night invitation')
    const pages = [...list(date.visit, key + '.visit', 1), invitation, ...list(date.night, key + '.night', 1)]
    for (const page of pages) {
      object(page, key, ['speaker', 'text'])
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
    for (const need of chapter.requires) {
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
        const prerequisites = input.chapters[departure.returnChapter]!.requires
        if (!prerequisites.includes(key)) fail(key, 'return chapter needs this shared result')
        if (prerequisites.some(need => need !== key && !graph.get(key)!.ancestors.has(need))) {
          fail(key, 'return chapter needs a prerequisite outside this deployment')
        }
      }
    }
    checkDates(input, graph)
  }
}

export function parseCampaignInput(value: unknown): CampaignInput {
  const root = object(value, 'campaign')
  if (root.schema !== CAMPAIGN_SCHEMA && root.schema !== SISTER_SCHEMA) fail('campaign', 'unsupported schema')
  object(root, 'campaign', ['schema', 'name', 'actors', 'speakers', 'seats', 'districts', 'scenes', 'chapters', 'encounters', 'projects', 'companies',
    ...(root.schema === SISTER_SCHEMA ? ['startDistrict', 'crownwheel'] : [])])
  text(root.name, 'campaign.name')
  const actors = object(root.actors, 'actors')
  for (const [key, value] of entries(actors, 'actors')) {
    const actor = object(value, key, ['id', 'name', 'maxHp', 'weapon', 'gift', 'technique'])
    if (actor.id !== key || key === OBJECTIVE) fail(key, 'actor ID must match its record key and cannot be objective')
    text(actor.name, key + '.name')
    integer(actor.maxHp, key + '.maxHp')
    oneOf(actor.weapon, WEAPONS, key)
    oneOf(actor.gift, gifts, key)
    oneOf(actor.technique, TECHNIQUES, key)
  }
  for (const [key, name] of entries(root.speakers, 'speakers', 0)) {
    if (Object.hasOwn(actors, key)) fail(key, 'speaker ID is already an actor')
    text(name, key)
  }
  const seats = object(root.seats, 'seats')
  for (const [key, value] of entries(seats, 'seats')) link(actors, object(value, key, ['actor']).actor, key + '.actor')
  const districts = object(root.districts, 'districts')
  const occupied = new Set<string>()
  if (root.schema === SISTER_SCHEMA) {
    if (Object.keys(districts).length !== 2) fail('districts', 'the sister schema needs two districts')
    link(districts, root.startDistrict, 'startDistrict')
  }
  for (const [key, value] of entries(districts, 'districts')) {
    const district = object(value, key, ['name', 'seats', 'places', 'completion'])
    text(district.name, key + '.name')
    const members = ids(district.seats, key + '.seats', 1, 5)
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
  for (const [key, value] of entries(root.scenes, 'scenes', 0)) text(object(value, key, ['name', 'steps']).name, key + '.name')
  for (const [key, value] of entries(root.encounters, 'encounters', 0)) checkEncounter(value, key)
  for (const [key, value] of entries(root.chapters, 'chapters')) {
    const chapter = object(value, key)
    link(districts, chapter.district, key + '.district')
    ids(chapter.requires, key + '.requires')
    const base = ['kind', 'district', 'requires']
    if (oneOf(chapter.kind, ['scene', 'encounter'], key) === 'scene') {
      object(chapter, key, [...base, 'scene', 'opening', 'unlockLoadouts'])
      if ('opening' in chapter) id(chapter.opening, key + '.opening')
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
  checkGraph(input)
  return input
}
