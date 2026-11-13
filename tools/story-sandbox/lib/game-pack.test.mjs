import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { describe, it } from 'node:test'
import { buildIndex, castFromSandbox, chapterProblems, openingProblems, packFile } from './game-pack.mjs'

const pack = { characters: [
  { id: '1002', role: 'hero', place: 2, outfit: { id: 100201 } },
  { id: '1001', role: 'hero', place: 1, outfit: { id: 100101 } },
  { id: 's100301', role: 'hero', place: 3, outfit: { id: 100301 }, name: 'A sister', sister: { of: '1003' } },
  { id: 'boss-1', role: 'boss' },
] }
const tags = { vocabularies: { classes: [{ id: 'knight', way: 'warrior', start: 'Brawler' }, { id: 'oracle', way: 'healer', start: 'Paladin' }] },
  umas: { 1001: { class: { id: 'knight' } }, 1002: { class: { id: 'oracle' } }, s100301: { class: { id: 'knight' } } } }

describe('the game pack export (Q62)', () => {
  it('builds the cast from the cast pack and tags, in order, with the story session\'s extras', () => {
    const { cast, issues } = castFromSandbox(pack, tags, { 1001: { intro: 'Hello.', waitsAt: 'hub', sameAs: '1002', mood: 'x' }, 100201: { recruit: 'Hi.' } })
    assert.deepEqual(cast, [
      { outfitId: 100101, way: 'warrior', startClass: 'Brawler', intro: 'Hello.', waitsAt: 'hub', sameAs: 100201 },
      { outfitId: 100201, way: 'healer', startClass: 'Paladin', recruit: 'Hi.' },
      { outfitId: 100301, way: 'warrior', name: 'A sister', startClass: 'Brawler' },
    ])
    assert.deepEqual(issues, [])
    assert.match(castFromSandbox({ characters: [{ id: 'x', role: 'hero', outfit: { id: 1 } }] }, tags).issues.join(), /x: no story class/)
  })

  it('hash-names files and builds the index the game reads', () => {
    const f = packFile('cast', [{ outfitId: 1, way: 'mage' }])
    assert.equal(f.sha256, createHash('sha256').update(f.body).digest('hex'))
    assert.match(f.path, /^story\/cast\.[a-f0-9]{16}\.json$/)
    const c = packFile('chapters/1001-1', { id: '1001-1' })
    const index = buildIndex({ cast: f, chapters: { '1001-1': c } }, '2026-11-13T00:00:00Z')
    assert.deepEqual(Object.keys(index), ['schema', 'builtAt', 'cast', 'chapters'])
    assert.equal(index.cast.bytes, f.body.length)
    assert.equal(index.chapters['1001-1'].path, c.path)
  })

  it('keeps out only what the game couldn\'t use', () => {
    assert.deepEqual(openingProblems({ scenes: [{ steps: [{ t: 'narrate', text: 'x' }] }] }), [])
    assert.equal(openingProblems({ scenes: [] }).length, 1)
    assert.deepEqual(chapterProblems({ id: '1001-1', lead: 100101, order: 1, scenes: [{}] }), [])
    assert.equal(chapterProblems({ id: 'Bad Id', scenes: [] }).length, 4)
  })
})
