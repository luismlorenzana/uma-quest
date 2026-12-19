import { describe, expect, it } from 'vitest'
import { applyCommand, battleFor, newCampaign, currentEncounter, usesFord, type Campaign, type Command } from './campaign'
import { effectOf, OBJECTIVE, replayBattle, targetsOf, type Action } from './battle'
import { FLINTMERE_V1 } from './data'
import { sceneOf, type Company, type Project } from './input'
import { parseCampaignInput } from './validate'
import { resolveDialogue, type Dialogue } from './dialogue'

const input = parseCampaignInput(FLINTMERE_V1)
const OPENINGS = ['vesper', 'reed', 'ember', 'rowan', 'linden']

function act(campaign: Campaign, command: Command) {
  const next = applyCommand(input, campaign, command)
  expect(next.revision).toBe(campaign.revision + 1)
  return next
}

function scene(campaign: Campaign) {
  return act(campaign, { kind: 'skip' })
}

function finishBattle(c: Campaign, abandonDefense = false): Campaign {
  for (let step = 0; step < 80 && c.battle && !c.battle.result; step++) {
    const battle = c.battle
    const candidates: { action: Action; score: number }[] = []
    for (const ally of battle.input.allies) {
      for (const kind of ['strike', 'gift', 'guard', 'technique'] as const) {
        const effect = effectOf(ally, kind)
        for (const target of targetsOf(battle, ally.id, kind)) {
          let score = 0
          if (effect.kind === 'hit') {
            const enemy = battle.foes.find(f => f.id === target)!
            const spec = battle.input.foes.find(f => f.id === target)!
            score = effect.amount + (enemy.hp <= effect.amount ? 16 : 0)
              + (enemy.shield === 0 ? 5 : spec.weak === effect.weapon ? 12 + (enemy.shield === 1 ? 8 : 0) : 0)
              - (kind === 'technique' ? 1 : 0)
          }
          if (effect.kind === 'cover' && target === OBJECTIVE && battle.objectiveCover < 4) score = 9
          if (effect.kind === 'heal' && battle.allies.some(a => a.id === target && a.hp < 8)) score = 20
          candidates.push({ action: { actor: ally.id, kind, target }, score })
        }
      }
    }
    const choice = abandonDefense
      ? candidates.find(x => x.action.kind === 'guard' && x.action.actor === x.action.target)
      : candidates.sort((a, b) => b.score - a.score)[0]
    expect(choice).toBeDefined()
    c = act(c, { kind: 'fight', action: choice!.action })
  }
  expect(c.battle?.result).toBe(abandonDefense ? 'defeat' : 'victory')
  if (!c.battle) throw new Error('missing battle')
  expect(replayBattle(c.battle.input, c.battle.actions)).toEqual(c.battle)
  return c
}

function prepare(choice: 'stores' | 'ford') {
  let c = newCampaign(input)
  for (const id of [...OPENINGS].reverse()) c = scene(act(c, { kind: 'opening', id }))
  expect(c.scene).toBe('meet')
  c = scene(c)
  expect(currentEncounter(input, c)?.rule).toBe('road')
  c = act(finishBattle(act(c, { kind: 'start' })), { kind: 'resolve' })
  expect(c.scene).toBe('academy')
  c = scene(c)
  expect(c.cursor).toBe(2)
  expect(applyCommand(input, c, { kind: 'skip' })).toBe(c)
  const revision = c.revision
  c = act(c, { kind: 'choose', id: 'district', option: choice })
  expect(applyCommand(input, c, { kind: 'choose', id: 'district', option: 'stores' }, revision)).toBe(c)
  const steps = sceneOf(input, 'academy').steps
  const prompt = steps[2]
  if (!prompt || !('choice' in prompt)) throw new Error('missing academy choice')
  expect(resolveDialogue(steps, c.choices)[c.cursor]).toEqual(prompt.options.find(o => o.id === choice)?.then[0])
  c = scene(c)
  expect(c.phase).toBe('district')
  c = act(c, { kind: 'loadout', id: 'ember', loadout: { weapon: 'bow', technique: 'mend' } })
  c = act(finishBattle(act(c, { kind: 'start' })), { kind: 'resolve' })
  expect(c.scene).toBe('reckon')
  c = scene(c)
  c = act(finishBattle(act(c, { kind: 'start' })), { kind: 'resolve' })
  c = scene(scene(c))
  expect(c.phase).toBe('castle')
  expect(c.castle).toBe(true)
  return c
}

function builds(c: Campaign, project: Project, a: Company, b: Company) {
  c = act(c, { kind: 'build', project })
  expect(applyCommand(input, c, { kind: 'build', project })).toBe(c)
  c = act(c, { kind: 'muster', company: a })
  expect(applyCommand(input, c, { kind: 'muster', company: a })).toBe(c)
  c = act(c, { kind: 'muster', company: b })
  return c
}

describe('Elarion campaign', () => {
  it('plays the four acts, holds the castle and closes the source with no second payout', () => {
    let c = builds(prepare('stores'), 'infirmary', 'watch', 'wardens')
    expect(c.provisions).toBe(2)
    expect(applyCommand(input, c, { kind: 'start' })).toBe(c)
    c = act(c, { kind: 'defenseOrder', order: 'hold', company: 'watch' })
    expect(battleFor(input, c, 'defense', currentEncounter(input, c)!).objective).toEqual({ kind: 'hold', name: 'Castle gate', hp: 24, rounds: 3 })
    c = act(finishBattle(act(c, { kind: 'start' })), { kind: 'resolve' })
    expect(c.defense).toBe('held')
    c = act(c, { kind: 'assaultOrder', company: 'wardens' })
    expect(battleFor(input, c, 'assault', currentEncounter(input, c)!).focus).toBe(3)
    expect(battleFor(input, c, 'assault', currentEncounter(input, c)!).foes).toHaveLength(3)
    c = act(finishBattle(act(c, { kind: 'start' })), { kind: 'resolve' })
    expect(c.sourceStopped).toBe(true)
    expect(applyCommand(input, c, { kind: 'resolve' })).toBe(c)
    expect(scene(c).phase).toBe('complete')
  })

  it('holds a convoy with a second composition and recovers from accepting a defeat', () => {
    const built = builds(prepare('ford'), 'bridge', 'riders', 'watch')
    expect(built.provisions).toBe(0)
    const orders = act(built, { kind: 'defenseOrder', order: 'escort', company: 'riders' })
    expect(battleFor(input, orders, 'defense', currentEncounter(input, orders)!).objective).toEqual({ kind: 'hold', name: 'Village convoy', hp: 21, rounds: 2 })
    const fresh = act(orders, { kind: 'start' })
    const defended = act(finishBattle(fresh), { kind: 'resolve' })
    expect(defended.defense).toBe('evacuated')

    const defeat = finishBattle(fresh, true)
    const retried = act(defeat, { kind: 'retry' })
    expect(retried.battle).toEqual(fresh.battle)
    let c = act(defeat, { kind: 'resolve' })
    expect(c.phase).toBe('recovery')
    c = act(finishBattle(act(c, { kind: 'start' })), { kind: 'resolve' })
    expect(c.recovered).toBe(true)
    c = act(c, { kind: 'assaultOrder', company: 'riders' })
    expect(usesFord(input, c)).toBe(true)
    expect(battleFor(input, c, 'assault', currentEncounter(input, c)!).foes).toHaveLength(2)
    c = act(finishBattle(act(c, { kind: 'start' })), { kind: 'resolve' })
    expect(scene(c).phase).toBe('complete')
  })

  it('holds the continuation at a nested choice and plays only the selected replies', () => {
    const nested: Dialogue[] = [
      { when: 'path', is: 'yes', then: [{ choice: 'nested', prompt: 'Ready?', options: [{ id: 'ok', label: 'Ready', then: [{ text: 'Go.' }] }] }] },
      { text: 'At the gate.' },
    ]
    expect(resolveDialogue(nested, { path: 'yes' })).toHaveLength(1)
    expect(resolveDialogue(nested, { path: 'yes', nested: 'ok' }).slice(1)).toEqual([{ text: 'Go.' }, { text: 'At the gate.' }])
  })
});
