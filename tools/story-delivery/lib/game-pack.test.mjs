import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { describe, it } from 'node:test'
import { buildIndex, castFromSandbox, chapterProblems, chaptersFromBundles, openingProblems, packFile, triggerOf } from './game-pack.mjs'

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

  it('writes a scripted chapter as the game reads it (Q89): her outfit, its places, triggers, and named others', () => {
    const bundle = {
      hero: '1001', extras: [{ id: 'x-elder', name: 'An elder' }],
      bosses: [{ id: 'boss-1', chapter: 1, epithet: 'the keeper of the gate' }],
      chapters: [{ n: 1, title: 'A first chapter', city: 'warrior-1', boss: 'boss-1', scripted: true }, { n: 2, title: 'Not yet', scripted: false }],
      scenes: [
        { id: 'c1-square', chapter: 1, place: 'warrior-1', cast: ['1001', 'x-elder'], steps: [
          { t: 'title', text: 'Chapter 1' },
          { t: 'line', speaker: 'x-elder', text: 'You came.' },
          { t: 'emote', actor: '1001', bubble: '!' },
          { t: 'line', speaker: '1001', text: 'I did.' },
        ] },
        { id: 'c1-gate', chapter: 1, place: 'warrior-1b', cast: ['1001', 'boss-1'], steps: [{ t: 'boss', id: 'boss-1' }, { t: 'line', speaker: 'boss-1', text: 'Turn back.' }] },
        { id: 'c1-home', chapter: 1, place: 'warrior-1', cast: ['1001', '1002'], steps: [{ t: 'line', speaker: '1002', text: 'Welcome back.' }] },
        { id: 'c2-later', chapter: 2, place: 'warrior-2', cast: ['1001'], steps: [{ t: 'narrate', text: 'Later.' }] },
      ],
    }
    const { chapters, issues } = chaptersFromBundles([bundle], pack)
    assert.deepEqual(issues, [])
    assert.equal(chapters.length, 1)
    const [ch] = chapters
    assert.deepEqual({ ...ch, scenes: undefined }, { id: '1001-1', lead: 100101, order: 1, title: 'A first chapter', town: 'warrior-1', dungeon: 'warrior-1b',
      boss: 'boss-1', bossEpithet: 'the keeper of the gate', scenes: undefined })
    assert.deepEqual(ch.scenes.map((s) => [s.id, s.trigger.kind]), [['c1-square', 'talk'], ['c1-gate', 'boss'], ['c1-home', 'arrive']])
    assert.deepEqual(ch.scenes[0].cast, [{ outfitId: 100101 }, { id: 'x-elder', name: 'An elder' }])
    assert.deepEqual(ch.scenes[0].steps[1], { t: 'line', text: 'You came.', speakerId: 'x-elder', speakerName: 'An elder' })
    assert.deepEqual(ch.scenes[0].steps[2], { t: 'emote', actor: 100101, bubble: 'exclaim' })
    assert.deepEqual(ch.scenes[2].steps[0], { t: 'line', speaker: 100201, text: 'Welcome back.' })
    assert.equal(ch.scenes[1].steps[0].text, 'the keeper of the gate')
    assert.deepEqual(chapterProblems(ch), [])
  })

  it('keeps a chapter out when it can\'t play, and says why', () => {
    const noPlace = { hero: '1001', chapters: [{ n: 1, scripted: true }], scenes: [{ id: 'a', chapter: 1, place: 'nowhere', steps: [] }] }
    const noOutfit = { hero: 'ghost', chapters: [{ n: 1, scripted: true }], scenes: [{ id: 'a', chapter: 1, place: 'hub', steps: [] }] }
    const { chapters, issues } = chaptersFromBundles([noPlace, noOutfit], pack)
    assert.equal(chapters.length, 0)
    assert.match(issues.join('\n'), /1001 chapter 1: scene a has no place in the game/)
    assert.match(issues.join('\n'), /ghost chapter 1: her outfit isn't in the cast pack/)
    assert.deepEqual(triggerOf({ place: 'mage-2a', steps: [] }, false), { kind: 'arrive' })
    assert.deepEqual(triggerOf({ place: 'mage-2', trigger: { kind: 'talk', marker: 'inn' } }, true), { kind: 'talk', marker: 'inn' })
  })
})

