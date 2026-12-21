import { districtMap, TWO_BANKS_V1, type CampaignInput } from '@quest/domain/elarion'

if (TWO_BANKS_V1.schema !== 2) throw new Error('An invented sister pair is required')
export const base = TWO_BANKS_V1
export const opening = 'market-door'
export const district = 'test-hub'
export const input = {
  ...base, name: 'The Market Door', startDistrict: district,
  speakers: { ...base.speakers, porter: 'Hall Porter' },
  canon: { opening, hub: { district, place: 'hall', venue: 'hub', road: 'road' } },
  districts: { ...base.districts, [district]: {
    ...base.districts.river!, name: 'Market Square', seats: [],
  } },
  chapters: { ...base.chapters, [opening]: { kind: 'scene', scene: opening, district, requires: [] } },
  scenes: { ...base.scenes, [opening]: { name: 'At the door', steps: [
    { speaker: 'porter', text: 'The porter waves to {name}. They leave room for {them}.' },
    { choice: 'cup', prompt: 'Hold the door?', options: [
      { id: 'hold', label: 'Hold the door', then: [{ speaker: 'fern', text: 'I saved {their} cup.' }] },
      { id: 'wait', label: 'Wait by the door', then: [{ text: 'The latch clicks.' }] },
    ] },
  ] } },
  presentation: { maps: { [district]: {
    start: 'hall', roads: [['hall', 'inn'], ['hall', 'road']], chapters: { [opening]: 'hall' }, venues: { hub: 'inn' },
    places: { hall: { name: 'Market Hall', x: 24, y: 30 }, inn: { name: 'Market Inn', x: 68, y: 71 },
      road: { name: 'Market Road', x: 75, y: 40 } },
  }, river: districtMap(base, 'river') } },
} satisfies CampaignInput
