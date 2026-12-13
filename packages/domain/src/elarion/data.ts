import type { Ally, Technique, Weapon } from './battle'
import type { Dialogue } from './dialogue'

export const FIVE = [
  { id: 'vesper', name: 'Vesper', maxHp: 22, weapon: 'blade', gift: 'sweep', technique: 'lunge' },
  { id: 'reed', name: 'Reed', maxHp: 20, weapon: 'bow', gift: 'pin', technique: 'volley' },
  { id: 'ember', name: 'Ember', maxHp: 19, weapon: 'rite', gift: 'light', technique: 'ward' },
  { id: 'rowan', name: 'Rowan', maxHp: 24, weapon: 'blade', gift: 'shelter', technique: 'ward' },
  { id: 'linden', name: 'Linden', maxHp: 20, weapon: 'bow', gift: 'aid', technique: 'mend' },
] as const satisfies readonly Ally[]

export const GIFT_LABEL = { sweep: 'Ford Cut', pin: 'Marker Shot', light: 'Lampfire', shelter: 'Shelter', aid: 'Field Aid' } as const
export const WEAPON_LABEL: Record<Weapon, string> = { blade: 'Blade', bow: 'Bow', rite: 'Focus staff' }
export const TECHNIQUE_LABEL: Record<Technique, string> = { lunge: 'Heavy Cut', volley: 'Volley', mend: 'Mend', ward: 'Ward' }

export const PROJECTS = {
  bridge: { name: 'Crossing works', text: 'Reinforce the bridge. A convoy can take more damage.', cost: 3 },
  scouts: { name: 'Scout post', text: 'Mark a short road to the source camp.', cost: 3 },
  infirmary: { name: 'Infirmary', text: 'Stabilize the gate guard and shelter the wounded.', cost: 3 },
} as const

export const COMPANIES = {
  watch: { name: 'Gate Watch', text: 'Supports the objective and protects the keep.' },
  riders: { name: 'River Riders', text: 'Escort convoys and scout the assault route.' },
  wardens: { name: 'Lantern Wardens', text: 'Open the mission with extra Focus.' },
} as const

export type Project = keyof typeof PROJECTS
export type Company = keyof typeof COMPANIES
export type Mission = 'road' | 'district' | 'claim' | 'defense' | 'recovery' | 'assault'
export const OPENINGS = ['vesper', 'reed', 'ember', 'rowan', 'linden'] as const
export type Opening = typeof OPENINGS[number]

type Scene = { name: string; act: number; steps: readonly Dialogue[] }
export const SCENES = {
  vesper: { name: 'First ferry', act: 0, steps: [
    { text: 'At Willowbank, the ferrier finds a fresh bootprint on the broken landing.' },
    { speaker: 'Vesper', text: 'I’ll get the ferry across before they come back. Keep the landing lit for me.' },
  ] },
  reed: { name: 'Upstream', act: 0, steps: [
    { speaker: 'Reed', text: 'Three sets of tracks. The one that doubles back is the one I want.' },
    { text: 'She marks a shallow ford, then follows the tracks toward the ferry.' },
  ] },
  ember: { name: 'A light to carry', act: 0, steps: [
    { speaker: 'Ember', text: 'If the gate lamp goes dark again, mine will have to do.' },
    { text: 'She fills a travel flask with lamp oil and shoulders her staff.' },
  ] },
  rowan: { name: 'The last cart', act: 0, steps: [
    { speaker: 'Rowan', text: 'Put the flour on the axle that still turns. I can take the rest.' },
    { text: 'The cart reaches the river just as the bridge bell goes quiet.' },
  ] },
  linden: { name: 'The empty shelf', act: 0, steps: [
    { speaker: 'Linden', text: 'We’re out of clean linen. I’ll ask at the ferry before I try the academy.' },
    { text: 'She sets the last bundle under an open window where her neighbor can reach it.' },
  ] },
  meet: { name: 'Five on the bank', act: 1, steps: [
    { speaker: 'Reed', text: 'The raiders are above us. This is the last open road to the academy.' },
    { speaker: 'Vesper', text: 'Then take the cart first. Rowan and I will hold the turn.' },
  ] },
  academy: { name: 'Back to the district', act: 2, steps: [
    { text: 'At the academy the five learn that the garrison has abandoned Flintmere Keep.' },
    { speaker: 'Keeper', text: 'Willowbank needs stores. The ford needs a watch. I can spare a crew for one job today.' },
    { choice: 'district', prompt: 'Which work comes first?', options: [
      { id: 'stores', label: 'Move the village stores', then: [
        { speaker: 'Rowan', text: 'I know who can take a full cart. Get it ready and I’ll go with her.' },
        { speaker: 'Keeper', text: 'Set two crates aside for your own stores when the keep opens.' },
      ] },
      { id: 'ford', label: 'Survey the ford', then: [
        { speaker: 'Reed', text: 'Send someone who knows the low bank. We can mark a route before the rain.' },
        { speaker: 'Keeper', text: 'Bring me that map. The company that follows you will know what it’s taking on.' },
      ] },
    ] },
    { speaker: 'Linden', text: 'The academy can wait for a report. Let’s make sure everyone gets home first.' },
  ] },
  reckon: { name: 'The road back to the keep', act: 3, steps: [
    { speaker: 'Vesper', text: 'Last time I ran the empty ferry. This time I’m taking the people waiting at the far bank.' },
    { speaker: 'Reed', text: 'I found the woman who moved the ford signs. She’s ready to put them back herself.' },
    { speaker: 'Ember', text: 'My old lamp is in the gate tower. I want it back before somebody rings the wrong bell.' },
    { speaker: 'Rowan', text: 'The cart crew is coming with me. We’ll get our own flour across.' },
    { speaker: 'Linden', text: 'When the tower is clear, leave the lower room for the people I have to mend.' },
    { text: 'The raider captain has barred the keep from the inside. The five approach together.' },
  ] },
  crowned: { name: 'Five seats', act: 3, steps: [
    { speaker: 'Keeper', text: 'The gate is yours. Both villages brought their own keys to put on the table.' },
    { when: 'district', is: 'stores', then: [{ speaker: 'Rowan', text: 'Here are the two crates we saved. You can open them first.' }],
      else: [{ speaker: 'Reed', text: 'The ford marks are still there. Our riders can use them if the gate closes again.' }] },
    { speaker: 'Ember', text: 'There’s a light under the old stone. It’s shining back at mine.' },
    { speaker: 'Vesper', text: 'Sit with me, all of you. We’ve got work tomorrow.' },
  ] },
  warning: { name: 'The second bell', act: 4, steps: [
    { text: 'A pale figure steps out of the seal wearing one of the old queens’ rings.' },
    { speaker: 'Ember', text: 'It heard the lamp when we lit it. Get the people out from under the tower.' },
    { speaker: 'Keeper', text: 'There are lights uphill at the old signal camp. Somebody there is answering the seal.' },
    { speaker: 'Rowan', text: 'We can hold the gate or get the convoy off the road. Muster the two companies first.' },
  ] },
  returned: { name: 'The doors stay open', act: 4, steps: [
    { speaker: 'Ember', text: 'The camp is dark. For the first time tonight that’s a good thing.' },
    { speaker: 'Linden', text: 'The injured have beds. Someone from Willowbank has already brought a second kettle.' },
    { speaker: 'Reed', text: 'The next company can walk back on the road we used.' },
    { speaker: 'Rowan', text: 'I’m opening the stores. If you can carry a bowl, you can help.' },
    { speaker: 'Vesper', text: 'Then leave the gate open. I want to see who comes up for supper.' },
  ] },
} as const satisfies Record<string, Scene>
export type SceneId = keyof typeof SCENES
