import { applyAction, FIGHT_VERSION, OBJECTIVE, startBattle, TECHNIQUES, WEAPONS, type Action, type Battle, type BattleInput, type Loadout } from './battle'
import { resolveDialogue } from './dialogue'
import { partyOf, sceneOf, type CampaignInput, type Company, type EncounterChapter, type Project } from './input'

export const SAVE_VERSION = 2
type Phase = 'openings' | 'chapters' | 'scene' | 'road' | 'district' | 'claim' | 'castle' | 'battle' | 'recovery' | 'assault' | 'expedition' | 'complete'
export type DefenseOrder = 'hold' | 'escort'
export type DefenseResult = 'held' | 'evacuated' | 'breached'

export type Campaign = {
  version: typeof SAVE_VERSION
  revision: number
  phase: Phase
  chapter: string | null
  scene: string | null
  cursor: number
  read: string[]
  completed: string[]
  choices: Record<string, string>
  loadouts: Record<string, Loadout>
  castle: boolean
  provisions: number
  project: Project | null
  companies: Company[]
  defenseOrder: DefenseOrder | null
  defenseCompany: Company | null
  assaultCompany: Company | null
  spentCompany: Company | null
  defense: DefenseResult | null
  recovered: boolean
  sourceStopped: boolean
  battle: Battle | null
}

export type LegacyCampaign = Omit<Campaign, 'version' | 'chapter' | 'completed'> & { version: 1 }

export type Command =
  | { kind: 'opening' | 'chapter'; id: string }
  | { kind: 'next' | 'skip' }
  | { kind: 'choose'; id: string; option: string }
  | { kind: 'loadout'; id: string; loadout: Loadout }
  | { kind: 'build'; project: Project }
  | { kind: 'muster'; company: Company }
  | { kind: 'defenseOrder'; order: DefenseOrder; company: Company }
  | { kind: 'assaultOrder'; company: Company }
  | { kind: 'start' | 'retry' | 'resolve' }
  | { kind: 'fight'; action: Action }

/** Translate the shipped save shape without recomputing its paused conversation or frozen battle. */
export function fromFlintmereV1(old: LegacyCampaign): Campaign {
  const chapter = old.scene ?? old.battle?.input.id ??
    (old.phase === 'castle' ? 'defense' : ['road', 'district', 'claim', 'recovery', 'assault'].includes(old.phase) ? old.phase : null)
  const completed = [
    ...(old.read.includes('academy') || old.scene === 'academy' ? ['road'] : []),
    ...(old.read.includes('reckon') || old.scene === 'reckon' ? ['district'] : []),
    ...(old.castle ? ['claim'] : []),
    ...(old.defense ? ['defense'] : []),
    ...(old.recovered ? ['recovery'] : []),
    ...(old.sourceStopped ? ['assault'] : []),
  ]
  return { ...old, version: SAVE_VERSION, chapter, completed }
}

export function newCampaign(input: CampaignInput): Campaign {
  return advance(input, {
    version: SAVE_VERSION, revision: 0, phase: 'openings', chapter: null, scene: null, cursor: 0, read: [], completed: [], choices: {},
    loadouts: {}, castle: false, provisions: 0, project: null, companies: [], defenseOrder: null,
    defenseCompany: null, assaultCompany: null, spentCompany: null, defense: null, recovered: false, sourceStopped: false, battle: null,
  })
}

export function readyChapters(input: CampaignInput, c: Campaign): string[] {
  return Object.entries(input.chapters).filter(([id, chapter]) => {
    if (c.read.includes(id) || c.completed.includes(id)) return false
    if (chapter.kind === 'encounter') {
      if (chapter.rule === 'recovery' && c.defense !== 'breached') return false
      if (chapter.rule === 'assault' && c.defense === 'breached' && !c.recovered) return false
    }
    return chapter.requires.every(key => c.read.includes(key) || c.completed.includes(key))
  }).map(([id]) => id)
}

function openChapter(input: CampaignInput, c: Campaign, id: string): Campaign {
  const chapter = input.chapters[id]!
  if (chapter.kind === 'scene') return { ...c, phase: 'scene', chapter: id, scene: id, cursor: 0 }
  return { ...c, phase: chapter.rule === 'defense' ? 'castle' : chapter.rule, chapter: id }
}

function advance(input: CampaignInput, c: Campaign): Campaign {
  const ready = readyChapters(input, c)
  const idle = { ...c, chapter: null, scene: null, cursor: 0, battle: null }
  if (ready.length === 0) return { ...idle, phase: 'complete' }
  if (ready.every(id => {
    const chapter = input.chapters[id]
    return chapter?.kind === 'scene' && chapter.opening
  })) return { ...idle, phase: 'openings' }
  return ready.length === 1 ? openChapter(input, idle, ready[0]!) : { ...idle, phase: 'chapters' }
}

/** Reopen the itinerary after an additive release, preserving a selected encounter. */
export function resumeCampaign(input: CampaignInput, campaign: Campaign): Campaign {
  return campaign.chapter ? campaign : advance(input, campaign)
}

function play(input: CampaignInput, c: Campaign, command: Extract<Command, { kind: 'next' | 'skip' | 'choose' }>): Campaign {
  if (c.phase !== 'scene' || !c.scene) return c
  const scene = c.scene
  const steps = sceneOf(input, scene).steps
  const beats = resolveDialogue(steps, c.choices)
  const beat = beats[c.cursor]
  const finish = (next: Campaign) => advance(input, { ...next, read: [...next.read, scene] })
  if (!beat) return c
  if ('choice' in beat) {
    if (command.kind !== 'choose' || command.id !== beat.choice || !beat.options.some(o => o.id === command.option)) return c
    const next = { ...c, choices: { ...c.choices, [beat.choice]: command.option }, cursor: c.cursor + 1 }
    return resolveDialogue(steps, next.choices)[next.cursor] ? next : finish(next)
  }
  if (command.kind === 'choose') return c
  let cursor = c.cursor + 1
  if (command.kind === 'skip') {
    const ahead = beats.findIndex((b, i) => i >= cursor && 'choice' in b)
    cursor = ahead >= 0 ? ahead : beats.length
  }
  return cursor >= beats.length ? finish(c) : { ...c, cursor }
}

export function districtOutcome(input: CampaignInput, c: Campaign) {
  const chapter = Object.values(input.chapters).find(entry => entry.kind === 'encounter' && entry.rule === 'district')
  if (chapter?.kind !== 'encounter' || chapter.rule !== 'district') return undefined
  return chapter.outcomes[c.choices[chapter.choice] ?? '']
}

export function usesFord(input: CampaignInput, c: Campaign) {
  return c.recovered || c.project === 'scouts'
    || (c.assaultCompany === 'riders' && (districtOutcome(input, c) === 'ford' || c.defense === 'evacuated'))
}

export function battleFor(input: CampaignInput, c: Campaign, id: string, chapter: EncounterChapter): BattleInput {
  let encounterId: string
  switch (chapter.rule) {
    case 'district': encounterId = districtOutcome(input, c) === 'stores' ? chapter.stores : chapter.ford; break
    case 'defense': encounterId = c.defenseOrder === 'hold' ? chapter.hold : chapter.escort; break
    case 'assault': encounterId = usesFord(input, c) ? chapter.ford : chapter.road; break
    default: encounterId = chapter.encounter
  }
  const spec = input.encounters[encounterId]!
  const allies = partyOf(input, input.districts[chapter.district]!).map(a => ({ ...a, ...c.loadouts[a.id] }))
  const battle: BattleInput = { version: FIGHT_VERSION, id, allies, foes: spec.foes, focus: 1, objective: spec.objective }
  if (chapter.rule === 'defense' && battle.objective.kind === 'hold') {
    const hold = c.defenseOrder === 'hold'
    const works = c.project === 'bridge' && !hold ? 7 : c.project === 'infirmary' && hold ? 5 : 0
    const support = c.defenseCompany === 'watch' ? 5 : c.defenseCompany === 'riders' && !hold ? 4 : 0
    if (support) battle.cover = { target: OBJECTIVE, amount: support }
    if (c.defenseCompany === 'wardens') battle.focus = 2
    battle.objective = { ...battle.objective, hp: battle.objective.hp + works }
  }
  if (chapter.rule === 'assault') {
    const fresh = c.assaultCompany !== c.spentCompany
    if (c.assaultCompany === 'watch') battle.cover = { target: input.seats[chapter.watchSeat]!.actor, amount: fresh ? 5 : 2 }
    if (c.assaultCompany === 'wardens') battle.focus = fresh ? 3 : 2
  }
  return battle
}

export function currentEncounter(input: CampaignInput, c: Campaign): EncounterChapter | null {
  const chapter = c.chapter && input.chapters[c.chapter]
  return chapter && chapter.kind === 'encounter' ? chapter : null
}

export function canStart(input: CampaignInput, c: Campaign) {
  if (c.phase === 'battle' || !currentEncounter(input, c)) return false
  if (c.phase === 'castle') return !!(c.project && c.companies.length === 2 && c.defenseCompany && c.defenseOrder)
  if (c.phase === 'assault') return !!c.assaultCompany
  return true
}

export function canEditLoadouts(input: CampaignInput, c: Campaign) {
  return c.phase !== 'battle' && c.phase !== 'complete'
    && c.read.some(id => {
      const chapter = input.chapters[id]
      return chapter?.kind === 'scene' && chapter.unlockLoadouts
    })
}

function resolveBattle(input: CampaignInput, c: Campaign): Campaign {
  const chapter = currentEncounter(input, c)
  if (c.phase !== 'battle' || !c.chapter || !chapter || !c.battle?.result) return c
  if (c.battle.result === 'defeat' && chapter.rule !== 'defense') return c
  const next: Campaign = { ...c, completed: [...c.completed, c.chapter] }
  switch (chapter.rule) {
    case 'claim':
      next.castle = true
      next.provisions = districtOutcome(input, c) === 'stores' ? 9 : 7
      break
    case 'defense':
      next.defense = c.battle.result === 'defeat' ? 'breached' : c.defenseOrder === 'hold' ? 'held' : 'evacuated'
      next.spentCompany = c.defenseCompany
      break
    case 'recovery':
      next.recovered = true
      next.spentCompany = null
      break
    case 'assault':
      next.sourceStopped = true
      break
  }
  return advance(input, next)
}

function transition(input: CampaignInput, c: Campaign, command: Command): Campaign {
  switch (command.kind) {
    case 'opening': case 'chapter':
      return (c.phase === 'openings' || c.phase === 'chapters') && readyChapters(input, c).includes(command.id)
        ? openChapter(input, c, command.id) : c
    case 'next': case 'skip': case 'choose': return play(input, c, command)
    case 'loadout':
      if (!canEditLoadouts(input, c) || !Object.hasOwn(input.actors, command.id)
        || !WEAPONS.includes(command.loadout.weapon) || !TECHNIQUES.includes(command.loadout.technique)) return c
      return { ...c, loadouts: { ...c.loadouts, [command.id]: command.loadout } }
    case 'build': {
      const project = input.projects[command.project]
      return c.phase === 'castle' && !c.project && Object.hasOwn(input.projects, command.project) && c.provisions >= project.cost
        ? { ...c, project: command.project, provisions: c.provisions - project.cost } : c
    }
    case 'muster':
      return c.phase === 'castle' && Object.hasOwn(input.companies, command.company) && c.companies.length < 2 && !c.companies.includes(command.company) && c.provisions >= 2
        ? { ...c, companies: [...c.companies, command.company], provisions: c.provisions - 2 } : c
    case 'defenseOrder':
      return c.phase === 'castle' && c.companies.includes(command.company) && (command.order === 'hold' || command.order === 'escort')
        ? { ...c, defenseOrder: command.order, defenseCompany: command.company } : c
    case 'assaultOrder':
      return c.phase === 'assault' && c.companies.includes(command.company) ? { ...c, assaultCompany: command.company } : c
    case 'start': {
      const encounter = currentEncounter(input, c)
      return c.chapter && encounter && canStart(input, c)
        ? { ...c, phase: 'battle', battle: startBattle(battleFor(input, c, c.chapter, encounter)) } : c
    }
    case 'fight': {
      if (c.phase !== 'battle' || !c.battle) return c
      const battle = applyAction(c.battle, command.action)
      return battle === c.battle ? c : { ...c, battle }
    }
    case 'retry':
      return c.phase === 'battle' && c.battle?.result === 'defeat'
        ? { ...c, battle: startBattle(c.battle.input) } : c
    case 'resolve': return resolveBattle(input, c)
  }
}

export function applyCommand(input: CampaignInput, campaign: Campaign, command: Command, expectedRevision = campaign.revision): Campaign {
  if (campaign.revision !== expectedRevision) return campaign
  const next = transition(input, campaign, command)
  return next === campaign ? campaign : { ...next, revision: campaign.revision + 1 }
}
