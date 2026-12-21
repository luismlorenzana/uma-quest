import { TWO_BANKS_V1, type CampaignInput } from '@quest/domain/elarion'
import { TWO_BANKS_PRESENTATION } from './fixture-art'

if (TWO_BANKS_V1.schema !== 2) throw new Error('Expected the sister district fixture')

export const JUNIPER_ROUTE_V1: CampaignInput = {
  ...TWO_BANKS_V1,
  name: 'Juniper of Alder Ford',
  presentation: {
    ...TWO_BANKS_PRESENTATION,
    wardrobe: {
      juniper: { actorId: 'fixture-juniper', roster: 'spring', looks: {
        spring: { base: 'wayfarer', expressions: { neutral: 'portrait' } },
        summer: { base: 'wayfarer' }, fall: { base: 'wayfarer' }, winter: { base: 'wayfarer' },
        sleepwear: { base: 'portrait' }, swimwear: { base: 'wayfarer' },
        'work-outfit': { base: 'wayfarer', expressions: { neutral: 'portrait' } }, 'night-ball': { base: 'portrait' },
        'knight-armor': { base: 'portrait' }, 'knight-armor-arcane-wings': { base: 'portrait' },
      } },
    },
    contacts: { juniper: {
      introduction: { actors: { juniper: { outfit: 'spring', expression: 'neutral' } } },
      recruitment: { actors: { juniper: { outfit: 'work-outfit', expression: 'neutral' } } },
    } },
    dates: { 'commons-tea': { visit: { venue: 'hub', beats: { '0': 'ford' } } }, juniper: {
      visit: { actors: { juniper: { outfit: 'night-ball' } } },
      night: { actors: { juniper: { outfit: 'sleepwear' } } },
    } },
    encounters: { ...TWO_BANKS_PRESENTATION.encounters, 'river-lock': {
      ...TWO_BANKS_PRESENTATION.encounters?.['river-lock'], allies: { juniper: { outfit: 'knight-armor-arcane-wings' } },
    } },
  },
  actors: { ...TWO_BANKS_V1.actors, juniper: { id: 'juniper', name: 'Juniper', maxHp: 20, weapon: 'blade', gift: 'shelter', technique: 'lunge' } },
  seats: { ...TWO_BANKS_V1.seats, juniper: { actor: 'juniper' } },
  contacts: {
    juniper: {
      district: 'river', place: 'mill-green', seat: 'juniper',
      introduction: {
        name: 'Meet Juniper', requires: [],
        steps: [
          { speaker: 'juniper', text: 'I mend the waymarks. Sit a minute. Where are you headed?' },
          { choice: 'trail-question', prompt: 'Which landmark are you looking for?', options: [
            { id: 'ford', label: 'The ford', then: [{ speaker: 'juniper', text: 'Look for the white stones where the water runs shallow.' }] },
            { id: 'watch', label: 'The watchtower', then: [{ speaker: 'juniper', text: 'Take the high path where the reeds thin out.' }] },
          ] },
        ],
      },
      recruitment: {
        name: 'Juniper’s offer', requires: ['river-field'], invitedBy: 'contact',
        steps: [{ speaker: 'juniper', text: 'The road is open again. If you have room on the watch, I’d like to travel with you.' }],
      },
      followups: [
        { id: 'trail-notes', name: 'Trade trail notes', requires: ['river-claim'],
          steps: [{ speaker: 'juniper', text: 'I kept a copy of your map. Shall we mark the safe crossings together?' }] },
        { id: 'bell-rope', name: 'Mend the bell rope', requires: ['river-defense'],
          steps: [
            { text: 'Together you splice a new length onto the watch bell’s frayed rope.' },
            { speaker: 'juniper', text: 'I used to come up here alone. I’m glad I don’t have to anymore.' },
          ] },
      ],
      courtship: {
        name: 'Talk about courtship', friendship: 2, requires: [],
        steps: [{ speaker: 'juniper', text: 'Would you like to court me? I’d like that. If you feel the same, let’s meet at Alder Inn on a rest day.' }],
      },
      revisit: {
        name: 'Stop to chat', requires: [],
        steps: [{ speaker: 'juniper', text: 'The new waymarks are still standing. Sit awhile if you have the time.' }],
      },
      formations: { 'river-defense': 'briar', 'river-assault': 'mica', lock: 'opal' },
    },
  },
  crownwheel: {
    ...TWO_BANKS_V1.crownwheel,
    dates: {
      ...TWO_BANKS_V1.crownwheel.dates,
      'commons-tea': {
        name: 'Lanterns at the commons', seat: 'juniper', venues: ['hub'], requires: ['river-claim'], consent: { contact: 'juniper' },
        visit: [{ speaker: 'juniper', text: 'The last lantern is still lit.' }],
        invitation: { speaker: 'juniper', text: 'Would you stay a little longer?' },
        night: [{ text: 'The lantern went out as they went inside.' }, { speaker: 'juniper', text: 'The kettle is already on.' }],
        farewell: [{ speaker: 'juniper', text: 'Take the lane with the lanterns. I’ll see you tomorrow.' }],
        perks: ['I’ll keep you covered.', 'I can see an opening.', 'Follow my lead.', 'Let’s finish this together.'],
      },
      juniper: {
        name: 'Tea at Alder Inn', seat: 'juniper', venues: ['river-inn'], requires: ['river-claim'], consent: { contact: 'juniper' },
        visit: [{ speaker: 'juniper', text: 'I left the trail maps at home today. I wanted this evening just for us.' }],
        invitation: { speaker: 'juniper', text: 'Would you like to stay the night with me?' },
        night: [
          { text: 'Juniper takes your hand and leads you upstairs.' },
          { speaker: 'juniper', text: 'Good morning. I brought tea. Let’s walk back to the green together.' },
        ],
        perks: ['I’ll keep you covered.', 'I can see an opening.', 'Follow my lead.', 'Let’s finish this together.'],
      },
    },
  },
}
