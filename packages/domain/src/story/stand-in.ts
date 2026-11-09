// The stand-in chapter (Q12, SL5, R16): generic text in git, its speakers named by outfit id, their names and portraits
// read from master data at run time (CM16). It opens at the Warrior town's chapter marker, sends the party to the forest,
// meets the forest guardian (Q16's boss) in floor 5's boss room (CM26), and closes back in town. No story content.
import type { Chapter } from './script'

const LEAD = 106801, HEALER = 106701, MAGE = 112901, GIVER = 101401
const TOWN = 'warrior-1', FOREST = 'warrior-1a'

export const STAND_IN_CHAPTER: Chapter = {
  id: 'stand-in', title: 'Chapter 1 (stand-in)', lead: LEAD, town: TOWN, dungeon: FOREST, boss: 'forest-guardian',
  opens: 'stand-in.opened', ends: 'stand-in.done', bossFlag: 'stand-in.boss',
  scenes: [
    {
      id: 'opening', place: TOWN, trigger: { kind: 'talk', marker: 'chapter' }, needs: [], unless: ['stand-in.opened'],
      cast: [{ outfitId: LEAD }, { outfitId: GIVER, at: { x: 15, z: 13 }, facing: 'front' }],
      steps: [
        { kind: 'camera', to: { x: 15, z: 13 }, ms: 600 },
        { kind: 'emote', actor: GIVER, emote: 'wave' },
        { kind: 'line', speaker: GIVER, text: 'There you are! Something is wrong in the forest east of town.' },
        { kind: 'emote', actor: LEAD, emote: 'surprise' },
        { kind: 'line', speaker: LEAD, text: 'Wrong how?' },
        { kind: 'line', speaker: GIVER, text: 'The paths shift every day, and something old is waking at the bottom.' },
        { kind: 'emote', actor: GIVER, emote: 'sad' },
        { kind: 'line', speaker: LEAD, text: 'Then we will go and see for ourselves.' },
        { kind: 'emote', actor: LEAD, emote: 'nod' },
        { kind: 'camera', to: { x: 14, z: 20 }, ms: 900 },
        { kind: 'line', speaker: GIVER, text: 'The road starts at the south gate. Take the others with you.' },
        { kind: 'camera', to: null, ms: 600 },
        { kind: 'flag', flag: 'stand-in.opened', set: true },
      ],
    },
    {
      id: 'guardian', place: FOREST, trigger: { kind: 'boss' }, needs: ['stand-in.opened'], unless: ['stand-in.boss-met'],
      cast: [{ outfitId: LEAD }, { outfitId: MAGE }, { outfitId: HEALER }],
      steps: [
        { kind: 'emote', actor: LEAD, emote: 'surprise' },
        { kind: 'line', speaker: LEAD, text: 'There it is. The old thing at the bottom of the forest.' },
        { kind: 'emote', actor: MAGE, bubble: 'sweat' },
        { kind: 'line', speaker: MAGE, text: 'It is waking up, and it does not look happy!' },
        { kind: 'emote', actor: HEALER, emote: 'nod' },
        { kind: 'line', speaker: HEALER, text: 'I will keep everyone standing. Go!' },
        { kind: 'flag', flag: 'stand-in.boss-met', set: true },
      ],
    },
    {
      id: 'closing', place: TOWN, trigger: { kind: 'arrive' }, needs: ['stand-in.boss'], unless: ['stand-in.done'],
      cast: [{ outfitId: LEAD }, { outfitId: HEALER }, { outfitId: GIVER, at: { x: 15, z: 13 } }],
      steps: [
        { kind: 'walk', actor: GIVER, to: { x: 14, z: 17 } },
        { kind: 'emote', actor: GIVER, emote: 'surprise' },
        { kind: 'line', speaker: GIVER, text: 'You are back! The forest has gone quiet.' },
        { kind: 'line', speaker: LEAD, text: 'The old guardian sleeps again. For now.' },
        { kind: 'emote', actor: GIVER, emote: 'laugh' },
        { kind: 'line', speaker: GIVER, text: 'Then the town owes you a meal. Come on!' },
        { kind: 'emote', actor: HEALER, bubble: 'heart' },
        { kind: 'line', speaker: HEALER, text: 'I will not say no to that.' },
        { kind: 'emote', actor: LEAD, emote: 'wave' },
        { kind: 'walk', actor: GIVER, to: { x: 15, z: 13 } },
        { kind: 'flag', flag: 'stand-in.done', set: true },
      ],
    },
  ],
}
