import { describe, expect, it } from 'vitest'
import { JUNIPER_ROUTE_V1 } from './juniper-fixture'
import { adoptionOf, type LoadedRelease } from './pack'
import {
  applyCommand, availableDistricts, compileCampaignRelease, districtChapters, districtRoster, formationOptions, newCampaign,
  parseCampaignInput, resumeCampaign, type CampaignWave,
} from '@quest/domain/elarion'
import { createHash } from 'node:crypto'

if (JUNIPER_ROUTE_V1.schema !== 2) throw new Error('Expected a sister campaign')
const previous = JUNIPER_ROUTE_V1
const { presentation: _presentation, ...input } = previous
const measure = (value: string) => ({ bytes: Buffer.byteLength(value), sha256: createHash('sha256').update(value).digest('hex') })

function kingdom() {
  const waves: CampaignWave[] = [{ districts: ['river', 'ridge'], after: [] }]
  const candidate = structuredClone({ ...input, waves, actors: { ...input.actors },
    seats: { ...input.seats }, chapters: { ...input.chapters }, districts: { ...input.districts },
    scenes: { ...input.scenes }, encounters: { ...input.encounters },
  })
  const tables = ['actors', 'seats', 'chapters', 'districts', 'scenes', 'encounters'] as const
  const ids = new Set(tables.flatMap(table => Object.keys(input[table])))
  ids.delete('juniper')
  ids.add('river-plan')
  for (const seat of Object.keys(input.seats)) ids.add(seat + '-court')
  function copy(value: unknown, prefix: string): unknown {
    if (typeof value === 'string') return ids.has(value) ? prefix + value : value
    if (Array.isArray(value)) return value.map(item => copy(item, prefix))
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value)
      .map(([key, item]) => [copy(key, prefix), copy(item, prefix)]))
    return value
  }
  let last = ''
  for (let i = 2; i <= 4; i++) {
    const prefix = 'wave' + i + '-'
    candidate.waves.push({ districts: [prefix + 'river', prefix + 'ridge'], after: [last + 'river-return', last + 'ridge-return'] })
    for (const table of tables) {
      const rows = Object.fromEntries(Object.entries(input[table]).filter(([key]) => key !== 'juniper'))
      Object.assign(candidate[table], copy(rows, prefix))
    }
    last = prefix
  }
  const homeSeat = 'wave2-ginger'
  // The home role uses the same actor. The old host place remains the generic map's neighbor.
  Object.assign(candidate.seats, { [homeSeat]: {
    actor: 'juniper', battle: { maxHp: 25, weapon: 'blade', gift: 'shelter', technique: 'ward' },
  } })
  const host = { ...candidate.contacts!.juniper!, place: 'neighbor', homeSeat }
  const { contacts: _contacts, ...built } = candidate
  return { ...built, contacts: { juniper: host } }
}

describe('authored kingdom runway', () => {
  it('unlocks four pairs in order and carries an existing guest into her fixed seat once', () => {
    const authored = kingdom()
    const base = parseCampaignInput({ ...input, contacts: { juniper: { ...input.contacts!.juniper!, place: 'neighbor' } } })
    const next = parseCampaignInput(authored)
    const prior: LoadedRelease = { ref: compileCampaignRelease('test-banks', base, measure).pointer.selected, input: base }
    const adoptFrom = { ref: prior.ref as ReturnType<typeof compileCampaignRelease>['pointer']['selected'], mapping: 'append-only-v1' as const }
    const successor: LoadedRelease = { ref: compileCampaignRelease('test-kingdom', next, measure, adoptFrom).pointer.selected, input: next, adoptFrom }
    const fresh = newCampaign(base)
    if (!fresh.sister) throw new Error('Expected sister progress')
    const campaign = { ...fresh, sister: { ...fresh.sister,
      bonds: { juniper: { rank: 2, vow: 3 } },
      contacts: { active: null, formations: { river: { lock: { opal: 'juniper' } } }, records: {
        juniper: { recruitment: { outcome: 'accepted' as const, choices: {} }, courtship: { outcome: 'accepted' as const, choices: {} } },
      } },
    } }
    expect(adoptionOf(campaign, prior, successor)).toBe('compatible')
    const carried = resumeCampaign(next, campaign)
    expect(Object.keys(carried.sister!.ledgers)).toHaveLength(8)
    expect(availableDistricts(next, carried)).toEqual(['river', 'ridge'])
    expect(applyCommand(next, carried, { kind: 'select-district', district: 'wave2-ridge' })).toBe(carried)
    expect(districtRoster(next, carried, 'river').find(actor => actor.id === 'juniper')).toMatchObject({ maxHp: 20, technique: 'lunge' })
    expect(formationOptions(next, carried, 'lock', 'river')).toMatchObject([{ selected: true }])

    const oneReturn = { ...carried, read: ['river-return'] }
    expect(availableDistricts(next, oneReturn)).toEqual(['river', 'ridge'])
    const both = { ...oneReturn, read: ['river-return', 'ridge-return'] }
    const home = applyCommand(next, both, { kind: 'select-district', district: 'wave2-ridge' })
    expect(home.sister?.district).toBe('wave2-ridge')
    const fixed = districtRoster(next, home, 'wave2-ridge').filter(actor => actor.id === 'juniper')
    expect(fixed).toMatchObject([{ maxHp: 25, technique: 'ward' }])
    expect(districtRoster(next, home, 'river').some(actor => actor.id === 'juniper')).toBe(false)
    expect(formationOptions(next, home, 'lock', 'river')).toEqual([])
    expect(home.sister?.bonds).toEqual(campaign.sister.bonds)
    expect(home.sister?.contacts?.records).toEqual(campaign.sister.contacts.records)

    const beforeLock = { ...home, completed: ['river-assault', 'ridge-assault', 'wave2-river-assault', 'wave2-ridge-assault'] }
    expect(districtChapters(next, beforeLock)).toContain('wave2-lock')
    expect(districtChapters(next, beforeLock)).not.toContain('lock')
    expect(applyCommand(next, beforeLock, { kind: 'select-district', district: 'wave4-river' })).toBe(beforeLock)
    const third = { ...home, read: [...home.read, 'wave2-river-return', 'wave2-ridge-return'] }
    expect(availableDistricts(next, third)).toHaveLength(6)
    const fourth = { ...third, read: [...third.read, 'wave3-river-return', 'wave3-ridge-return'] }
    expect(availableDistricts(next, fourth)).toHaveLength(8)
  })

  it('rejects a compiled kingdom volume above the campaign byte cap', () => {
    const raw = kingdom()
    const copies = Array.from({ length: 80 }, () => ({ text: 'x'.repeat(2000) }))
    const scenes = Object.fromEntries(Object.entries(raw.scenes).map(([id, scene]) => [id, {
      ...scene, steps: [...scene.steps, ...copies],
    }]))
    expect(() => compileCampaignRelease('test-volume', { ...raw, scenes }, measure)).toThrow('file reference')
  })

  it('rejects cross-pair return gates and a fixed seat in the host wave', () => {
    const raw = kingdom()
    const waves = raw.waves.map((wave, i) => i === 1 ? { ...wave, after: ['river-return', 'wave2-ridge-return'] } : wave)
    expect(() => parseCampaignInput({ ...raw, waves })).toThrow('needs both return chapters')
    expect(() => parseCampaignInput({ ...raw, contacts: { juniper: { ...raw.contacts.juniper, homeSeat: 'briar' } } }))
      .toThrow('same actor in a later wave')
  })
})
