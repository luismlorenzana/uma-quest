import { TWO_BANKS_V1, type DistrictMap, type Presentation } from '@quest/domain/elarion'
import wayfarer from './fixture-art/wayfarer.png'
import watch from './fixture-art/watch.png'
import portrait from './fixture-art/portrait.png'
import ford from './fixture-art/ford.png'
import ridge from './fixture-art/ridge.png'

const fixture = {
  wayfarer: { url: wayfarer, bytes: 216, sha256: '87f63fe83bdb100755fe14fec6efd01112f8f4b07d957a2f52ceae3c78be8717' },
  watch: { url: watch, bytes: 208, sha256: '9456d8864de2adacfe0b19acb5d712a339b03d407d142e161d2cc071284045b5' },
  portrait: { url: portrait, bytes: 163, sha256: 'e50d6a0447a71c67b1d378e954a6b92b222412c30aaac9e476385bb7b4efdf38' },
  ford: { url: ford, bytes: 1949, sha256: '20b6593e0f4aa98675fa5ff8c368e82b6f54b04d962d5e73256fb2c7a7c9880e' },
  ridge: { url: ridge, bytes: 1829, sha256: 'db614959fb376b51d415f8ce53bb943d99327d4cf4a183782458430a86e348f1' },
}

const urlByPath = new Map<string, string>()
const files = Object.fromEntries(Object.entries(fixture).map(([name, { url, bytes, sha256 }]) => {
  const path = 'elarion/art/' + name + '.' + sha256 + '.png'
  urlByPath.set(path, url)
  return [name, { path, bytes, sha256 }]
}))

export function fixtureArtUrl(path: string) { return urlByPath.get(path) }

const river: DistrictMap = {
  start: 'mill-green',
  places: {
    'mill-green': { name: 'Mill Green', x: 13, y: 72 },
    'alder-inn': { name: 'Alder Inn', x: 24, y: 37 },
    'lower-ford': { name: 'Lower Ford', x: 44, y: 66 },
    'high-watch': { name: 'High Watch', x: 57, y: 23 },
    'willow-outpost': { name: 'Willow Outpost', x: 78, y: 26 },
    'west-lock': { name: 'West Lock Gate', x: 84, y: 64 },
    'river-hub': { name: 'Hub Road', x: 55, y: 83 },
  },
  roads: [['mill-green', 'alder-inn'], ['mill-green', 'lower-ford'], ['lower-ford', 'high-watch'],
    ['high-watch', 'willow-outpost'], ['willow-outpost', 'west-lock'], ['lower-ford', 'river-hub'], ['river-hub', 'west-lock']],
  chapters: { 'river-plan': 'mill-green', 'river-field': 'lower-ford', 'river-claim': 'high-watch',
    'river-defense': 'high-watch', 'river-recovery': 'lower-ford', 'river-assault': 'willow-outpost',
    'river-return': 'mill-green', lock: 'west-lock' },
  encounters: { 'river-stores': 'mill-green', 'river-ford': 'lower-ford', 'river-escort': 'lower-ford' },
  venues: { 'river-inn': 'alder-inn', hub: 'river-hub' },
  backdrop: 'ford',
}

const banksRidge: DistrictMap = {
  start: 'quarry-green',
  places: {
    'quarry-green': { name: 'Quarry Green', x: 16, y: 34 },
    'stone-inn': { name: 'Stone Inn', x: 24, y: 76 },
    'quarry-ford': { name: 'Quarry Ford', x: 47, y: 51 },
    'stone-watch': { name: 'Stone Watch', x: 57, y: 20 },
    'ridge-outpost': { name: 'Ridge Outpost', x: 70, y: 76 },
    'east-lock': { name: 'East Lock Gate', x: 86, y: 32 },
    'ridge-hub': { name: 'Hub Road', x: 46, y: 83 },
  },
  roads: [['quarry-green', 'stone-inn'], ['quarry-green', 'quarry-ford'], ['quarry-ford', 'stone-watch'],
    ['stone-watch', 'east-lock'], ['quarry-ford', 'ridge-outpost'], ['ridge-outpost', 'east-lock'],
    ['stone-inn', 'ridge-hub'], ['ridge-hub', 'ridge-outpost']],
  chapters: { 'ridge-plan': 'quarry-green', 'ridge-field': 'quarry-ford', 'ridge-claim': 'stone-watch',
    'ridge-defense': 'stone-watch', 'ridge-recovery': 'quarry-ford', 'ridge-assault': 'ridge-outpost',
    'ridge-return': 'quarry-green', lock: 'east-lock' },
  encounters: { 'ridge-stores': 'quarry-green', 'ridge-ford': 'quarry-ford', 'ridge-escort': 'quarry-ford' },
  venues: { 'ridge-inn': 'stone-inn', hub: 'ridge-hub' },
  backdrop: 'ridge',
}

export const TWO_BANKS_PRESENTATION: Presentation = {
  files, maps: { river, ridge: banksRidge },
  actors: Object.fromEntries(Object.keys(TWO_BANKS_V1.actors).map(id => [id, {
    field: { kind: 'image', image: 'wayfarer' }, combat: { kind: 'image', image: 'wayfarer' }, portrait: 'portrait',
  }])),
  encounters: Object.fromEntries(Object.entries(TWO_BANKS_V1.encounters).map(([id, encounter]) => [id, {
    backdrop: id.startsWith('river-') ? 'ford' : 'ridge',
    foes: Object.fromEntries(encounter.foes.map(foe => [foe.id, 'watch'])),
  }])),
  venues: { 'river-inn': 'ford', 'ridge-inn': 'ridge', hub: 'ford' },
}
