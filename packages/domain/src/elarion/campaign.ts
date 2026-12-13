import { applyAction, FIGHT_VERSION, startBattle, TECHNIQUES, WEAPONS, type Action, type Battle, type BattleInput, type Foe, type Loadout } from './battle'
import { COMPANIES, FIVE, OPENINGS, PROJECTS, SCENES, type Company, type Mission, type Opening, type Project, type SceneId } from './data'
import { resolveDialogue } from './dialogue'

export const SAVE_VERSION = 1
type Phase = 'openings' | 'scene' | 'road' | 'district' | 'claim' | 'castle' | 'battle' | 'recovery' | 'assault' | 'complete'
export type DefenseOrder = 'hold' | 'escort'
export type DefenseResult = 'held' | 'evacuated' | 'breached'

export type Campaign = {
  version: typeof SAVE_VERSION
  revision: number
  phase: Phase
  scene: SceneId | null
  cursor: number
  read: SceneId[]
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

export type Command =
  | { kind: 'opening'; id: Opening }
  | { kind: 'next' | 'skip' }
  | { kind: 'choose'; id: string; option: string }
  | { kind: 'loadout'; id: string; loadout: Loadout }
  | { kind: 'build'; project: Project }
  | { kind: 'muster'; company: Company }
  | { kind: 'defenseOrder'; order: DefenseOrder; company: Company }
  | { kind: 'assaultOrder'; company: Company }
  | { kind: 'start' | 'retry' | 'resolve' }
  | { kind: 'fight'; action: Action }

export function newCampaign(): Campaign {
  return {
    version: SAVE_VERSION, revision: 0, phase: 'openings', scene: null, cursor: 0, read: [], choices: {},
    loadouts: {}, castle: false, provisions: 0, project: null, companies: [], defenseOrder: null,
    defenseCompany: null, assaultCompany: null, spentCompany: null, defense: null, recovered: false, sourceStopped: false, battle: null,
  }
}

function openScene(campaign: Campaign, scene: SceneId): Campaign {
  return { ...campaign, phase: 'scene', scene, cursor: 0, battle: null }
}

function onSceneEnd(campaign: Campaign, scene: SceneId): Campaign {
  const next: Campaign = { ...campaign, scene: null, cursor: 0, read: [...campaign.read, scene] }
  switch (scene) {
    case 'meet': return { ...next, phase: 'road' }
    case 'academy': return { ...next, phase: 'district' }
    case 'reckon': return { ...next, phase: 'claim' }
    case 'crowned': return openScene(next, 'warning')
    case 'warning': return { ...next, phase: 'castle' }
    case 'returned': return { ...next, phase: 'complete' }
    default: return OPENINGS.every(id => next.read.includes(id))
      ? openScene(next, 'meet') : { ...next, phase: 'openings' }
  }
}

function play(campaign: Campaign, command: Extract<Command, { kind: 'next' | 'skip' | 'choose' }>): Campaign {
  const scene = campaign.scene
  if (campaign.phase !== 'scene' || !scene) return campaign
  const steps = SCENES[scene].steps
  const beats = resolveDialogue(steps, campaign.choices)
  const beat = beats[campaign.cursor]
  if (!beat) return campaign
  if ('choice' in beat) {
    if (command.kind !== 'choose' || command.id !== beat.choice || !beat.options.some(o => o.id === command.option)) return campaign
    const next = { ...campaign, choices: { ...campaign.choices, [beat.choice]: command.option }, cursor: campaign.cursor + 1 }
    return resolveDialogue(steps, next.choices)[next.cursor] ? next : onSceneEnd(next, scene)
  }
  if (command.kind === 'choose') return campaign
  let cursor = campaign.cursor + 1
  if (command.kind === 'skip') {
    const ahead = beats.findIndex((b, i) => i >= cursor && 'choice' in b)
    cursor = ahead >= 0 ? ahead : beats.length
  }
  return cursor >= beats.length ? onSceneEnd(campaign, scene) : { ...campaign, cursor }
}

const foe = (id: string, name: string, hp: number, shield: number, weak: Foe['weak'], power: number, ...targets: string[]): Foe =>
  ({ id, name, maxHp: hp, shield, weak, power, targets })

export function battleFor(campaign: Campaign, mission: Mission): BattleInput {
  const allies = FIVE.map(a => ({ ...a, ...campaign.loadouts[a.id] }))
  const input: BattleInput = { version: FIGHT_VERSION, id: mission, allies, foes: [], focus: 1, objective: { kind: 'defeat' } }
  switch (mission) {
    case 'road': return { ...input, foes: [foe('runner', 'Road raider', 16, 2, 'bow', 5, 'linden'), foe('guard', 'Road guard', 20, 2, 'blade', 5, 'vesper')] }
    case 'district': return { ...input, foes: campaign.choices.district === 'stores'
      ? [foe('store-guard', 'Storehouse guard', 22, 2, 'blade', 5, 'rowan'), foe('scout', 'Hill lookout', 14, 2, 'bow', 5, 'linden')]
      : [foe('ford-guard', 'Ford guard', 20, 2, 'bow', 6, 'reed'), foe('caller', 'Raider caller', 15, 2, 'rite', 5, 'ember')] }
    case 'claim': return { ...input, foes: [foe('captain', 'Gate captain', 36, 3, 'rite', 6, 'rowan', 'ember'), foe('guard', 'Gate guard', 14, 2, 'blade', 5, 'reed')] }
    case 'defense': {
      const hold = campaign.defenseOrder === 'hold'
      const hp = hold ? 19 : 14
      const works = campaign.project === 'bridge' && !hold ? 7 : campaign.project === 'infirmary' && hold ? 5 : 0
      const support = campaign.defenseCompany === 'watch' ? 5 : campaign.defenseCompany === 'riders' && !hold ? 4 : 0
      const cover = support ? { target: 'objective', amount: support } : undefined
      return {
        ...input, focus: campaign.defenseCompany === 'wardens' ? 2 : 1, ...(cover && { cover }),
        objective: { kind: 'hold', name: hold ? 'Castle gate' : 'Village convoy', hp: hp + works, rounds: hold ? 3 : 2 },
        foes: hold
          ? [foe('ram', 'Ram crew', 35, 2, 'rite', 9, 'objective'), foe('archers', 'Raid archers', 23, 2, 'bow', 6, 'ember', 'objective')]
          : [foe('pursuit', 'Pursuit captain', 30, 2, 'bow', 9, 'objective'), foe('outrider', 'Raider outrider', 20, 2, 'blade', 7, 'objective', 'linden')],
      }
    }
    case 'recovery': return { ...input, foes: [foe('ford', 'Ford patrol', 24, 2, 'bow', 6, 'reed', 'vesper')] }
    case 'assault': {
      const short = usesFord(campaign)
      const fresh = campaign.assaultCompany !== campaign.spentCompany
      const protectedEntry = campaign.assaultCompany === 'watch' ? { target: 'rowan', amount: fresh ? 5 : 2 } : undefined
      return {
        ...input, focus: campaign.assaultCompany === 'wardens' ? (fresh ? 3 : 2) : 1, ...(protectedEntry && { cover: protectedEntry }),
        foes: [foe('caller', 'Seal caller', 41, 3, 'rite', 8, 'ember', 'linden', 'rowan'),
          ...(short ? [] : [foe('outrider', 'Camp sentry', 15, 2, 'bow', 6, 'linden')]),
          foe('captain', 'Camp captain', 25, 2, 'blade', 7, 'rowan', 'vesper')],
      }
    }
  }
}

export function usesFord(campaign: Campaign) {
  return campaign.recovered || campaign.project === 'scouts'
    || (campaign.assaultCompany === 'riders' && (campaign.choices.district === 'ford' || campaign.defense === 'evacuated'))
}

export function nextMission(campaign: Campaign): Mission | null {
  switch (campaign.phase) {
    case 'road': return 'road'
    case 'district': return 'district'
    case 'claim': return 'claim'
    case 'recovery': return 'recovery'
    case 'castle': return campaign.project && campaign.companies.length === 2 && campaign.defenseCompany && campaign.defenseOrder ? 'defense' : null
    case 'assault': return campaign.assaultCompany ? 'assault' : null
    default: return null
  }
}

function resolveBattle(campaign: Campaign): Campaign {
  const battle = campaign.battle
  if (campaign.phase !== 'battle' || !battle?.result) return campaign
  const next: Campaign = { ...campaign, battle: null }
  if (battle.result === 'defeat') return battle.input.id === 'defense'
    ? { ...next, phase: 'recovery', defense: 'breached', spentCompany: campaign.defenseCompany } : campaign
  switch (battle.input.id) {
    case 'road': return openScene(next, 'academy')
    case 'district': return openScene(next, 'reckon')
    case 'claim': return openScene({ ...next, castle: true, provisions: campaign.choices.district === 'stores' ? 9 : 7 }, 'crowned')
    case 'defense': return { ...next, phase: 'assault', defense: campaign.defenseOrder === 'hold' ? 'held' : 'evacuated', spentCompany: campaign.defenseCompany }
    case 'recovery': return { ...next, phase: 'assault', recovered: true, spentCompany: null }
    case 'assault': return openScene({ ...next, sourceStopped: true }, 'returned')
    default: return campaign
  }
}

function transition(c: Campaign, command: Command): Campaign {
  switch (command.kind) {
    case 'opening':
      return c.phase === 'openings' && OPENINGS.includes(command.id) && !c.read.includes(command.id) ? openScene(c, command.id) : c
    case 'next': case 'skip': case 'choose': return play(c, command)
    case 'loadout': {
      if (!c.read.includes('academy') || c.phase === 'battle' || c.phase === 'complete' || !FIVE.some(a => a.id === command.id)
        || !WEAPONS.includes(command.loadout.weapon) || !TECHNIQUES.includes(command.loadout.technique)) return c
      return { ...c, loadouts: { ...c.loadouts, [command.id]: command.loadout } }
    }
    case 'build': {
      const project = PROJECTS[command.project]
      return c.phase === 'castle' && !c.project && Object.hasOwn(PROJECTS, command.project) && c.provisions >= project.cost
        ? { ...c, project: command.project, provisions: c.provisions - project.cost } : c
    }
    case 'muster':
      return c.phase === 'castle' && Object.hasOwn(COMPANIES, command.company) && c.companies.length < 2 && !c.companies.includes(command.company) && c.provisions >= 2
        ? { ...c, companies: [...c.companies, command.company], provisions: c.provisions - 2 } : c
    case 'defenseOrder':
      return c.phase === 'castle' && c.companies.includes(command.company) && (command.order === 'hold' || command.order === 'escort')
        ? { ...c, defenseOrder: command.order, defenseCompany: command.company } : c
    case 'assaultOrder':
      return c.phase === 'assault' && c.companies.includes(command.company)
        ? { ...c, assaultCompany: command.company } : c
    case 'start': {
      const mission = nextMission(c)
      return mission ? { ...c, phase: 'battle', battle: startBattle(battleFor(c, mission)) } : c
    }
    case 'fight': {
      if (c.phase !== 'battle' || !c.battle) return c
      const battle = applyAction(c.battle, command.action)
      return battle === c.battle ? c : { ...c, battle }
    }
    case 'retry':
      return c.phase === 'battle' && c.battle?.result === 'defeat'
        ? { ...c, battle: startBattle(c.battle.input) } : c
    case 'resolve': return resolveBattle(c)
  }
}

export function applyCommand(campaign: Campaign, command: Command, expectedRevision = campaign.revision): Campaign {
  if (campaign.revision !== expectedRevision) return campaign
  const next = transition(campaign, command)
  return next === campaign ? campaign : { ...next, revision: campaign.revision + 1 }
}
