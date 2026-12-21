import { applyCommand, campaignPosition, newCampaign, parseCampaignInput, TWO_BANKS_V1 } from '@quest/domain/elarion'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { artFrame } from './art'
import { BattleView } from './BattleView'
import { DistrictMapView } from './DistrictMapView'
import { TWO_BANKS } from './fixture-releases'
import { KEY_POSES } from '../sprites/keys'

const noop = () => {}

describe('Elarion district and battle presentation', () => {
  const input = TWO_BANKS.input

  it('opens the sister maps and accepts the pre-presentation campaign', () => {
    const river = newCampaign(input)
    const ridge = applyCommand(input, river, { kind: 'select-district', district: 'ridge' })
    const render = (campaign: typeof river) => renderToStaticMarkup(<DistrictMapView input={input} campaign={campaign}
      position={campaignPosition(input, campaign)} send={noop} openVenue={noop} />)
    expect(render(river)).toContain('Alder Ford district map')
    expect(render(river)).toContain('aria-label="Alder Inn"')
    expect(render(ridge)).toContain('Stonebank district map')
    expect(render(ridge)).toContain('aria-label="East Lock Gate"')
    const old = parseCampaignInput(TWO_BANKS_V1)
    expect(campaignPosition(old, newCampaign(old))).toMatchObject({ district: 'river', place: 'village' })
  })

  it('opens the native walking entry at a district start and its separate inn', () => {
    const current = { ...newCampaign(input), read: ['river-plan'], completed: ['river-claim'] }
    const view = (initialSelection: string) => renderToStaticMarkup(<DistrictMapView input={input} campaign={current}
      position={campaignPosition(input, current)} send={noop} openVenue={noop} initialSelection={initialSelection} />)
    expect(view('mill-green')).toContain('Walk Mill Green')
    expect(view('alder-inn')).toContain('Walk Alder Inn')
    expect(view('lower-ford')).not.toContain('Walk Lower Ford')
  })

  it('uses the actual encounter place for both the resume and combat screens', () => {
    let campaign = newCampaign(input)
    campaign = applyCommand(input, { ...campaign, read: ['river-plan'], choices: { 'river-plan': 'supplies' } },
      { kind: 'chapter', id: 'river-field' })
    campaign = applyCommand(input, campaign, { kind: 'start' })
    const position = campaignPosition(input, campaign)
    expect(position).toMatchObject({ place: 'mill-green', encounter: 'river-stores' })
    expect(position.map.chapters['river-field']).toBe('lower-ford')
    const map = renderToStaticMarkup(<DistrictMapView input={input} campaign={campaign} position={position}
      send={noop} openVenue={noop} resumeBattle={noop} />)
    expect(map).toContain('Fight · Mill Green')
    expect(map).toContain('Resume battle')
    const battle = campaign.battle!
    const view = (data: typeof battle) => renderToStaticMarkup(<BattleView battle={data} canFallBack={false}
      location={position.map.places[position.place]!.name} send={noop} />)
    expect(view(battle)).toContain('1 shield')
    expect(view({ ...battle, foes: [{ ...battle.foes[0]!, shield: 0 }] })).toContain('Broken')
  })

  it('validates connected maps, exact consumer IDs and pinned media paths', () => {
    const presentation = input.presentation!
    const river = presentation.maps!.river!
    const withMap = (map: typeof river) => parseCampaignInput({ ...input, presentation: {
      ...presentation, maps: { ...presentation.maps, river: map },
    } })
    expect(() => withMap({ ...river, roads: [] })).toThrow('disconnected place')
    const point = river.places[river.start]!
    const placeArt = { ...river, places: { ...river.places, [river.start]: { ...point, image: 'watch' } } }
    expect(withMap(placeArt).presentation!.maps!.river!.places[river.start]!.image).toBe('watch')
    expect(() => withMap({ ...placeArt, places: {
      ...placeArt.places, [river.start]: { ...point, image: 'unregistered-place' },
    } })).toThrow('unregistered-place')
    expect(() => withMap({ ...river, encounters: { 'ridge-lock': 'west-lock' } })).toThrow('encounter belongs to another map')
    expect(() => parseCampaignInput({ ...input, presentation: { ...presentation,
      encounters: { 'river-lock': { foes: { 'another-foe': 'watch' } } },
    } })).toThrow('foe outside the encounter')
  })
})

describe('pinned standard sprite readers', () => {
  const sha256 = 'b'.repeat(64)
  const manifest = { path: 'elarion/art/set.' + 'a'.repeat(64) + '.json', bytes: 1, sha256: 'a'.repeat(64) }
  const page = { path: 'elarion/art/page.' + sha256 + '.webp', bytes: 29, sha256 }
  const presentation = { files: { set: manifest, page } }
  const source = (value: unknown) => async (file: typeof manifest) => {
    expect(file).toEqual(manifest)
    return new TextEncoder().encode(JSON.stringify(value))
  }
  const box = { x: 1, y: 2, w: 6, h: 8 }
  const cell = { ...box, page: 0 }
  const art = { set: 'set', outfit: 77, pages: ['page'] }

  it('reads traveler-key poses and rejects a mismatched outfit or atlas', async () => {
    const binding = { kind: 'traveler-keys' as const, ...art }
    const pose = { cell, foot: { x: 2, y: 7 } }
    const atlas = { ...page, width: 32, height: 16 }
    const keySet = { schema: 1, outfitId: 77, pages: [atlas], poses: Object.fromEntries(
      KEY_POSES.map(key => [key, key === 'down' ? { ...pose, cell: { ...cell, x: 17 } } : pose]),
    ) }
    await expect(artFrame(presentation, binding, 'down', source(keySet)))
      .resolves.toEqual({ file: page, rect: { ...cell, x: 17, width: 32, height: 16 } })
    await expect(artFrame(presentation, { ...binding, outfit: 78 }, 'ready', source(keySet))).rejects.toThrow('outfit does not match')
    await expect(artFrame(presentation, binding, 'ready', source({ ...keySet, pages: [{ ...atlas, bytes: 30 }] })))
      .rejects.toThrow('atlas does not match')
  })

  it('orders the pinned weapon, face and hand for an exact traveler pose', async () => {
    const weapon = { ...page, path: 'elarion/art/weapon.' + 'c'.repeat(64) + '.webp', sha256: 'c'.repeat(64) }
    const armSet = { ...manifest, path: 'elarion/art/weapon-set.' + 'd'.repeat(64) + '.json' }
    const files = { ...presentation.files, weapon, armSet }
    const atlas = { ...page, width: 32, height: 16 }
    const grip = { x: 2, y: 7 }
    const pose = { cell, foot: grip, locked: true, hold: 'before', weapon: { state: 'shown', grip, angle: 0.5 },
      hand: { cell, at: grip }, faces: { at: { x: 3, y: 1 }, cells: { focus: cell } } }
    const keySet = { schema: 1, outfitId: 77, archetype: 'serious', weapon: 'katana', pages: [atlas],
      poses: Object.fromEntries(KEY_POSES.map(key => [key, pose])) }
    const weapons = { schema: 1, pages: [{ ...atlas, ...weapon }], weapons: { katana: { cell, grip } } }
    const read = (arms: unknown) => async (file: typeof manifest) =>
      new TextEncoder().encode(JSON.stringify(file === armSet ? arms : keySet))
    const binding = { kind: 'traveler-keys' as const, ...art, weapons: { set: 'armSet', pages: ['weapon'] } }
    const frame = await artFrame({ files }, binding, 'guard', read(weapons))
    expect(frame.layers?.map(layer => layer.file)).toEqual([page, page, weapon, page])
    expect(frame.layers?.[2]).toMatchObject({ at: grip, turn: { angle: 0.5, grip } })
    const bow = await artFrame({ files }, binding, 'guard', file => {
      if (file === armSet) throw new Error('The mismatched weapon atlas must not be requested')
      return read(weapons)(file)
    }, 'bow')
    expect(bow.layers?.map(layer => layer.file)).toEqual([page, page])
    await expect(artFrame({ files }, binding, 'guard', read({ ...weapons, pages: [atlas] })))
      .rejects.toThrow('atlas does not match')
  })

  it('blocks a retired field descriptor before reading any of its bytes', async () => {
    const digest = '3dc5526a4630da7e7b6fc2a1b872e981640583066970274155bdc3772f9c0c63'
    const set = { ...manifest, path: 'elarion/art/old-field.' + digest + '.json', sha256: digest }
    const read = async () => { throw new Error('A blocked descriptor must never be requested') }
    await expect(artFrame({ files: { page, set } }, { kind: 'field', ...art }, 'idle', read))
      .rejects.toThrow('Retired Elarion presentation asset')
  })

  it('reads a Platform field frame with the atlas hash pinned by the set', async () => {
    const binding = { kind: 'field' as const, ...art }
    const atlas = { path: 'sprites/invented.' + sha256.slice(0, 16) + '.webp', width: 32, height: 16 }
    const fieldSet = { outfitId: 77, revision: 1, profile: 'invented', cell: 16, logicalCell: 16,
      foot: { x: 3, y: 9 }, headBox: box, faceBox: box, hit: { x: 2, y: 2 }, pages: [atlas], faces: {},
      actions: { idle: { loop: true, events: {}, frames: [{ ...cell, dx: 0, dy: 0, headLocked: false,
        hold: 'behind', air: false, hit: { x: 2, y: 2 }, bounds: { left: 1, top: 0, right: 6, bottom: 7, width: 6, height: 8 },
      }] } },
    }
    const result = await artFrame(presentation, binding, 'ready', source(fieldSet))
    expect(result).toMatchObject({ file: page, rect: { ...cell, width: 32, height: 16 } })
    await expect(artFrame(presentation, binding, 'ready', source({ ...fieldSet, pages: [{ ...atlas, path: 'sprites/invented.11111111.webp' }] })))
      .rejects.toThrow('atlas does not match')
  })
})
