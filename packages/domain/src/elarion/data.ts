import type { Ally, Technique, Weapon } from './battle'
import type { Scene } from './input'

const FIVE = [
  { id: 'vesper', name: 'Vesper', maxHp: 22, weapon: 'blade', gift: 'sweep', technique: 'lunge' },
  { id: 'reed', name: 'Reed', maxHp: 20, weapon: 'bow', gift: 'pin', technique: 'volley' },
  { id: 'ember', name: 'Ember', maxHp: 19, weapon: 'rite', gift: 'light', technique: 'ward' },
  { id: 'rowan', name: 'Rowan', maxHp: 24, weapon: 'blade', gift: 'shelter', technique: 'ward' },
  { id: 'linden', name: 'Linden', maxHp: 20, weapon: 'bow', gift: 'aid', technique: 'mend' },
] as const satisfies readonly Ally[]

export const GIFT_LABEL = { sweep: 'Ford Cut', pin: 'Marker Shot', light: 'Lampfire', shelter: 'Shelter', aid: 'Field Aid' } as const
export const WEAPON_LABEL: Record<Weapon, string> = { blade: 'Blade', bow: 'Bow', rite: 'Focus staff' }
export const TECHNIQUE_LABEL: Record<Technique, string> = { lunge: 'Heavy Cut', volley: 'Volley', mend: 'Mend', ward: 'Ward' }

const PROJECTS = {
  bridge: { name: 'Crossing works', text: 'Reinforce the bridge. A convoy can take more damage.', cost: 3 },
  scouts: { name: 'Scout post', text: 'Mark a short road to the source camp.', cost: 3 },
  infirmary: { name: 'Infirmary', text: 'Stabilize the gate guard and shelter the wounded.', cost: 3 },
} as const

const COMPANIES = {
  watch: { name: 'Gate Watch', text: 'Supports the objective and protects the keep.' },
  riders: { name: 'River Riders', text: 'Escort convoys and scout the assault route.' },
  wardens: { name: 'Lantern Wardens', text: 'Open the mission with extra Focus.' },
} as const

const OPENINGS = ['vesper', 'reed', 'ember', 'rowan', 'linden'] as const

const SCENES = {
  vesper: { name: 'First ferry', steps: [
    { text: 'At Willowbank, the ferrier finds a fresh bootprint on the broken landing.' },
    { speaker: 'vesper', text: 'I’ll get the ferry across before they come back. Keep the landing lit for me.' },
  ] },
  reed: { name: 'Upstream', steps: [
    { speaker: 'reed', text: 'Three sets of tracks. The one that doubles back is the one I want.' },
    { text: 'She marks a shallow ford, then follows the tracks toward the ferry.' },
  ] },
  ember: { name: 'A light to carry', steps: [
    { speaker: 'ember', text: 'If the gate lamp goes dark again, mine will have to do.' },
    { text: 'She fills a travel flask with lamp oil and shoulders her staff.' },
  ] },
  rowan: { name: 'The last cart', steps: [
    { speaker: 'rowan', text: 'Put the flour on the axle that still turns. I can take the rest.' },
    { text: 'The cart reaches the river just as the bridge bell goes quiet.' },
  ] },
  linden: { name: 'The empty shelf', steps: [
    { speaker: 'linden', text: 'We’re out of clean linen. I’ll ask at the ferry before I try the academy.' },
    { text: 'She sets the last bundle under an open window where her neighbor can reach it.' },
  ] },
  meet: { name: 'Five on the bank', steps: [
    { speaker: 'reed', text: 'The raiders are above us. This is the last open road to the academy.' },
    { speaker: 'vesper', text: 'Then take the cart first. Rowan and I will hold the turn.' },
  ] },
  academy: { name: 'Back to the district', steps: [
    { text: 'At the academy the five learn that the garrison has abandoned Flintmere Keep.' },
    { speaker: 'keeper', text: 'Willowbank needs stores. The ford needs a watch. I can spare a crew for one job today.' },
    { choice: 'district', prompt: 'Which work comes first?', options: [
      { id: 'stores', label: 'Move the village stores', then: [
        { speaker: 'rowan', text: 'I know who can take a full cart. Get it ready and I’ll go with her.' },
        { speaker: 'keeper', text: 'Set two crates aside for your own stores when the keep opens.' },
      ] },
      { id: 'ford', label: 'Survey the ford', then: [
        { speaker: 'reed', text: 'Send someone who knows the low bank. We can mark a route before the rain.' },
        { speaker: 'keeper', text: 'Bring me that map. The company that follows you will know what it’s taking on.' },
      ] },
    ] },
    { speaker: 'linden', text: 'The academy can wait for a report. Let’s make sure everyone gets home first.' },
  ] },
  reckon: { name: 'The road back to the keep', steps: [
    { speaker: 'vesper', text: 'Last time I ran the empty ferry. This time I’m taking the people waiting at the far bank.' },
    { speaker: 'reed', text: 'I found the woman who moved the ford signs. She’s ready to put them back herself.' },
    { speaker: 'ember', text: 'My old lamp is in the gate tower. I want it back before somebody rings the wrong bell.' },
    { speaker: 'rowan', text: 'The cart crew is coming with me. We’ll get our own flour across.' },
    { speaker: 'linden', text: 'When the tower is clear, leave the lower room for the people I have to mend.' },
    { text: 'The raider captain has barred the keep from the inside. The five approach together.' },
  ] },
  crowned: { name: 'Five seats', steps: [
    { speaker: 'keeper', text: 'The gate is yours. Both villages brought their own keys to put on the table.' },
    { when: 'district', is: 'stores', then: [{ speaker: 'rowan', text: 'Here are the two crates we saved. You can open them first.' }],
      else: [{ speaker: 'reed', text: 'The ford marks are still there. Our riders can use them if the gate closes again.' }] },
    { speaker: 'ember', text: 'There’s a light under the old stone. It’s shining back at mine.' },
    { speaker: 'vesper', text: 'Sit with me, all of you. We’ve got work tomorrow.' },
  ] },
  warning: { name: 'The second bell', steps: [
    { text: 'A pale figure steps out of the seal wearing one of the old queens’ rings.' },
    { speaker: 'ember', text: 'It heard the lamp when we lit it. Get the people out from under the tower.' },
    { speaker: 'keeper', text: 'There are lights uphill at the old signal camp. Somebody there is answering the seal.' },
    { speaker: 'rowan', text: 'We can hold the gate or get the convoy off the road. Muster the two companies first.' },
  ] },
  returned: { name: 'The doors stay open', steps: [
    { speaker: 'ember', text: 'The camp is dark. For the first time tonight that’s a good thing.' },
    { speaker: 'linden', text: 'The injured have beds. Someone from Willowbank has already brought a second kettle.' },
    { speaker: 'reed', text: 'The next company can walk back on the road we used.' },
    { speaker: 'rowan', text: 'I’m opening the stores. If you can carry a bowl, you can help.' },
    { speaker: 'vesper', text: 'Then leave the gate open. I want to see who comes up for supper.' },
  ] },
} as const satisfies Record<string, Scene>


import { CAMPAIGN_SCHEMA, type CampaignInput, type Chapter, type Encounter } from './input'
import type { Foe } from './battle'

const foe = (id: string, name: string, maxHp: number, shield: number, weak: Foe['weak'], power: number, ...targets: string[]): Foe =>
  ({ id, name, maxHp, shield, weak, power, targets })
const defeat = (...foes: Foe[]): Encounter => ({ foes, objective: { kind: 'defeat' } })
const hold = (name: string, hp: number, rounds: number, ...foes: Foe[]): Encounter =>
  ({ foes, objective: { kind: 'hold', name, hp, rounds } })

const encounters = {
  road: defeat(foe('runner', 'Road raider', 16, 2, 'bow', 5, 'linden'), foe('guard', 'Road guard', 20, 2, 'blade', 5, 'vesper')),
  stores: defeat(foe('store-guard', 'Storehouse guard', 22, 2, 'blade', 5, 'rowan'), foe('scout', 'Hill lookout', 14, 2, 'bow', 5, 'linden')),
  ford: defeat(foe('ford-guard', 'Ford guard', 20, 2, 'bow', 6, 'reed'), foe('caller', 'Raider caller', 15, 2, 'rite', 5, 'ember')),
  claim: defeat(foe('captain', 'Gate captain', 36, 3, 'rite', 6, 'rowan', 'ember'), foe('guard', 'Gate guard', 14, 2, 'blade', 5, 'reed')),
  hold: hold('Castle gate', 19, 3, foe('ram', 'Ram crew', 35, 2, 'rite', 9, 'objective'), foe('archers', 'Raid archers', 23, 2, 'bow', 6, 'ember', 'objective')),
  escort: hold('Village convoy', 14, 2, foe('pursuit', 'Pursuit captain', 30, 2, 'bow', 9, 'objective'), foe('outrider', 'Raider outrider', 20, 2, 'blade', 7, 'objective', 'linden')),
  recovery: defeat(foe('ford', 'Ford patrol', 24, 2, 'bow', 6, 'reed', 'vesper')),
  assault: defeat(foe('caller', 'Seal caller', 41, 3, 'rite', 8, 'ember', 'linden', 'rowan'),
    foe('outrider', 'Camp sentry', 15, 2, 'bow', 6, 'linden'), foe('captain', 'Camp captain', 25, 2, 'blade', 7, 'rowan', 'vesper')),
  'assault-ford': defeat(foe('caller', 'Seal caller', 41, 3, 'rite', 8, 'ember', 'linden', 'rowan'),
    foe('captain', 'Camp captain', 25, 2, 'blade', 7, 'rowan', 'vesper')),
}

const district = 'flintmere'
const scene = (id: string, ...requires: string[]) => ({ kind: 'scene', district, scene: id, requires } as const)
const chapters = {
  ...Object.fromEntries(OPENINGS.map(id => [id, { ...scene(id), opening: id }])),
  meet: scene('meet', ...OPENINGS),
  road: { kind: 'encounter', district, requires: ['meet'], rule: 'road', encounter: 'road',
    name: 'Threatened road', action: 'Escort the cart', text: 'Get the cart past the road guard and reach the academy.' },
  academy: { ...scene('academy', 'road'), unlockLoadouts: true },
  district: { kind: 'encounter', district, requires: ['academy'], rule: 'district', choice: 'district',
    outcomes: { stores: 'stores', ford: 'ford' }, stores: 'stores', ford: 'ford',
    name: 'The district road', action: 'Return to the district', text: 'Lead the academy field mission and make good on your promise.' },
  reckon: scene('reckon', 'district'),
  claim: { kind: 'encounter', district, requires: ['reckon'], rule: 'claim', encounter: 'claim',
    name: 'Flintmere Keep', action: 'Take the keep', text: 'Clear the gate and reopen the keep to both villages.' },
  crowned: scene('crowned', 'claim'),
  warning: scene('warning', 'crowned'),
  defense: { kind: 'encounter', district, requires: ['warning'], rule: 'defense', hold: 'hold', escort: 'escort',
    name: 'The incursion', action: 'Begin defense', text: 'Hold while the companies cover their orders.' },
  recovery: { kind: 'encounter', district, requires: ['defense'], rule: 'recovery', encounter: 'recovery',
    name: 'The closed crossing', action: 'Reopen the ford', text: 'The keep held, but the river road is lost. Clear the ford and bring the company back.' },
  assault: { kind: 'encounter', district, requires: ['defense'], rule: 'assault', road: 'assault', ford: 'assault-ford', watchSeat: 'rowan',
    name: 'Old signal camp', action: 'Attack the source', text: 'The signal camp is keeping the breach open. Break the call at its source.' },
  returned: scene('returned', 'assault'),
} as const satisfies Record<string, Chapter>

/** The immutable fixture that the shipped Flintmere v1 save originally used. */
export const FLINTMERE_V1: CampaignInput = {
  schema: CAMPAIGN_SCHEMA,
  name: 'Flintmere',
  actors: Object.fromEntries(FIVE.map(actor => [actor.id, actor])),
  speakers: { keeper: 'Keeper' },
  seats: Object.fromEntries(OPENINGS.map(id => [id, { actor: id }])),
  districts: {
    [district]: {
      name: 'Flintmere', seats: OPENINGS,
      places: { village: 'Willowbank', crossing: 'Bridge & ford', keep: 'Keep', neighbor: 'Eastbank', source: 'Signal camp' },
      completion: { name: 'Flintmere stands', text: 'The signal camp is quiet and both villages can return to the keep.' },
    },
  },
  chapters, scenes: SCENES, encounters, projects: PROJECTS, companies: COMPANIES,
}
