// docs/road.md, "Each five's own road" and "The town": a town's people have the first town's own words only there; every other town has
// plain names; every paper's clue is to her type as this five's town has her; the talker's tip and lines are her own; and the odds
// show as ?% until you know her type.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PERSON_IDS, STAND_INS, startTown, townOf } from '@quest/rules/battle'
import { talkerLine } from './lines'
import { Townswoman } from './Panels'
import { TALKER } from './words-road'
import { CLUE, folkOf } from './words-town'

describe('the town’s people', () => {
  it('have the first town’s own names only there, and plain ones in every other kingdom', () => {
    const first = folkOf('aldenmark'), later = folkOf('corvenna')
    expect(PERSON_IDS.map((who) => later[who].name)).toEqual(['The porter', 'The barkeep', 'The clerk', 'The smith', 'The washerwoman', 'The pie seller', 'The artist', 'The guard'])
    expect([first.clerk.name, first.mum.name]).not.toEqual([later.clerk.name, later.mum.name])
    for (const kingdom of ['sunreach', 'northmarch', 'sylvane'] as const) expect(folkOf(kingdom, 1).clerk.name).toBe('The clerk')
  })
  it('give a clue to her type as this five’s town has her, turned by kingdom and wave', () => {
    for (const [kingdom, wave] of [['corvenna', 0], ['corvenna', 1], ['aldenmark', 1], ['sylvane', 2]] as const) {
      const people = townOf(kingdom, wave), folk = folkOf(kingdom, wave)
      for (const who of PERSON_IDS) expect(folk[who].hint).toContain(CLUE[people[who].likes])
    }
    // The first town as its first wave finds it keeps its own.
    expect(folkOf('aldenmark', 0)).toBe(folkOf('aldenmark'))
  })
})

describe('the talker', () => {
  it('names the porter’s type in her tip, whichever it is in this town', () => {
    const type = townOf('northmarch', 1).porter.likes
    expect(TALKER.paid(type)).toContain(`*${type}*`)
    expect(TALKER.charmed(type)).toContain(`*${type}*`)
  })
  it('reads her power’s own lines before the plain ones, and has her power’s label', () => {
    const lines = { 'road/talker/offer': ['plain'], 'road/talker/ember/offer': ['hers'] }
    expect(talkerLine(lines, 'ember', 'offer')).toBe('hers')
    expect(talkerLine(lines, 'horde', 'offer')).toBe('plain')
    expect(talkerLine({}, 'horde', 'offer')).toBeUndefined()
    expect(TALKER.titleOf('horde')).toBe(TALKER.title)
    expect(TALKER.titleOf('ember')).not.toBe(TALKER.title)
  })
})

describe('the odds on her paper', () => {
  let root: Root | undefined, host: HTMLElement
  beforeEach(() => { vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); host = document.body.appendChild(document.createElement('div')) })
  afterEach(async () => { await act(async () => root?.unmount()); host.remove(); vi.unstubAllGlobals() })
  const ids = STAND_INS.map((s) => s.id)
  const show = async (known: boolean) => {
    const town = { ...startTown({ seed: 1, leader: ids[0]!, party: ids, gold: 60, pie: 'there' }), known: known ? ['smith' as const] : [] }
    root ??= createRoot(host)
    await act(async () => { root!.render(<Townswoman town={town} who="smith" name={(id) => id} onTry={() => {}} onClose={() => {}} />) })
    return [...host.querySelectorAll('button')].map((b) => b.textContent ?? '').filter((t) => t.startsWith('Cheekily'))
  }
  it('show ?% until you know her type, and the number once you do', async () => {
    const before = await show(false), after = await show(true)
    expect(before.length).toBeGreaterThan(0)
    expect(before.every((t) => t.endsWith('?%'))).toBe(true)
    expect(after.every((t) => /\d+%$/.test(t))).toBe(true)
  })
})
