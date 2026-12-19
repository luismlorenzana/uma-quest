import type { Ally, Foe } from './battle'
import type { DateRoute } from './crownwheel'
import { FLINTMERE_V1 } from './data'
import type { CampaignInput, Chapter, District, Encounter, EncounterRoute, Scene } from './input'

const river = ['fern', 'lark', 'mica', 'opal', 'briar']
const ridge = ['tansy', 'clover', 'loam', 'bess', 'ginger']
const actors = Object.fromEntries([...river, ...ridge].map(id => [id, {
  id, name: id[0]!.toUpperCase() + id.slice(1), maxHp: 20, weapon: 'blade', gift: 'sweep', technique: 'lunge',
} satisfies Ally]))
const seats = Object.fromEntries([...river, ...ridge].map(id => [id, { actor: id }]))

const stories: Record<string, Scene> = {}
const chapters: Record<string, Chapter> = {}
const encounters: Record<string, Encounter> = {}

const foe = (name: string, targets: string[], maxHp = 3, shield = 1, power = 2): Foe =>
  ({ id: 'patrol', name, targets, maxHp, shield, power, weak: 'blade' })

function districtRoute(district: string, members: string[], name: string): District {
  const key = (node: string) => district + '-' + node
  const scene = (node: string, name: string, steps: Scene['steps'], requires: string[], opening?: string) => {
    stories[key(node)] = { name, steps }
    chapters[key(node)] = { district, kind: 'scene', scene: key(node), requires, ...(opening && { opening, unlockLoadouts: true }) }
  }
  const fight = (node: string, name: string, requires: string[], route: EncounterRoute) => {
    chapters[key(node)] = { district, kind: 'encounter', name, text: 'Ready the party.', action: 'Set out', requires, ...route }
  }
  const localFoe = (name: string) => ({ foes: [foe(name, [members[0]!])], objective: { kind: 'defeat' as const } })
  for (const node of ['stores', 'ford', 'claim', 'recovery', 'assault']) encounters[key(node)] = localFoe('Crossing guard')
  for (const [node, name] of [['hold', 'Gate'], ['escort', 'Wagon']] as const) {
    encounters[key(node)] = { foes: [foe('Bridge raider', ['objective'])], objective: { kind: 'hold', name, hp: 12, rounds: 2 } }
  }
  scene('plan', 'The district plan', [
    { choice: key('plan'), prompt: 'What comes first?', options: [
      { id: 'supplies', label: 'Move the supplies', then: [{ text: 'The crews collect the crates.' }] },
      { id: 'crossing', label: 'Survey the ford', then: [{ text: 'The crews mark the stones.' }] },
    ] },
    ...members.slice(0, 3).map(speaker => ({
      choice: speaker + '-court', prompt: actors[speaker]!.name + ' asks to court you.', options: [
        { id: 'yes', label: 'Accept', then: [{ speaker, text: 'I will save a rest day for us.' }] },
        { id: 'later', label: 'Later', then: [{ speaker, text: 'There is plenty of time.' }] },
      ],
    })),
  ], [], members[0])
  fight('field', 'The district road', [key('plan')], { rule: 'district', choice: key('plan'),
    outcomes: { supplies: 'stores', crossing: 'ford' }, stores: key('stores'), ford: key('ford') })
  fight('claim', 'Claim the watchtower', [key('field')], { rule: 'claim', encounter: key('claim') })
  fight('defense', 'Defend the district', [key('claim')], { rule: 'defense', hold: key('hold'), escort: key('escort') })
  fight('recovery', 'Open a way back', [key('defense')], { rule: 'recovery', encounter: key('recovery') })
  fight('assault', 'Clear the outpost', [key('defense')], { rule: 'assault', road: key('assault'), ford: key('assault'), watchSeat: members[0]! })
  scene('return', 'Home to ' + name, [{ speaker: members[0]!, text: 'Our road is open again.' }], ['lock'])
  return { name, seats: members,
    places: { village: name + ' village', crossing: 'Ford', keep: 'Watchtower', neighbor: 'Cottages', source: 'Outpost' },
    completion: { name: name + ' stands', text: 'The two districts are home.' } }
}

const districts = { river: districtRoute('river', river, 'Alder Ford'), ridge: districtRoute('ridge', ridge, 'Stonebank') }
const deployed = { river: [river[0]!, river[2]!, river[3]!], ridge: ridge.slice(0, 3) }
for (const id of Object.keys(deployed)) {
  encounters[id + '-lock'] = { foes: [foe('Lock raider', ['objective'], 12, 2, 6)],
    objective: { kind: 'hold', name: 'Lock gate', hp: 6, rounds: 2 } }
}
chapters.lock = {
  kind: 'encounter', district: 'river', rule: 'shared', name: 'The Two Banks Lock', text: 'Both watchtowers have called in.',
  action: 'Defend the lock', requires: ['river-assault', 'ridge-assault'], provisions: 2,
  departures: {
    river: { seats: deployed.river, encounter: 'river-lock', returnChapter: 'river-return' },
    ridge: { seats: deployed.ridge, encounter: 'ridge-lock', returnChapter: 'ridge-return' },
  },
}

function date(seat: string, district: string): DateRoute {
  return { seat, venues: ['hub', district + '-inn'], requires: [district + '-plan'],
    consent: { choice: seat + '-court', option: 'yes' },
    visit: [{ speaker: seat, text: 'I saved a seat with a view of the water.' }],
    invitation: { speaker: seat, text: 'Would you like to stay with me tonight?' },
    night: [{ text: 'The door closes. By morning two cups are waiting on the sill.' }],
    perks: ['I can lend a hand.', 'We have an opening.', 'Stay close.', 'Together, now.'],
  }
}

/** Invented local campaign used for Q96 on the ordinary Elarion title route. */
export const TWO_BANKS_V1: CampaignInput = {
  schema: 2, name: 'The Two Banks', startDistrict: 'river', actors, seats, speakers: {}, districts,
  chapters, scenes: stories, encounters, projects: FLINTMERE_V1.projects, companies: FLINTMERE_V1.companies,
  crownwheel: {
    venues: { hub: { kind: 'hub', name: 'Hub' }, 'river-inn': { kind: 'inn', name: 'Alder Inn', district: 'river', after: 'river-claim' },
      'ridge-inn': { kind: 'inn', name: 'Stone Inn', district: 'ridge', after: 'ridge-claim' } },
    dates: Object.fromEntries([...river.slice(0, 3).map(seat => [seat, date(seat, 'river')]),
      ...ridge.slice(0, 3).map(seat => [seat, date(seat, 'ridge')])]),
  },
}
