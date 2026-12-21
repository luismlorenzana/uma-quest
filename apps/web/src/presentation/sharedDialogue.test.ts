import { createDialoguePortraitResolver } from '@luismlorenzana/uma-stage-dialogue/dialogue'
import { parseConcordArt } from '@quest/domain/quest-art'
import { describe, expect, it } from 'vitest'
import { elarionDialogueInput } from '../elarion/ElarionDialogue'
import { TWO_BANKS } from '../elarion/fixture-releases'
import type { LoadedRelease } from '../elarion/pack'
import { concordDialogueInput } from './ConcordDialogue'

const pin = (name: string, letter: string, width = 64) => ({
  path: 'elarion/art/' + name + '.' + letter.repeat(64) + '.webp',
  sha256: letter.repeat(64), bytes: 1, width, height: 80,
})

describe('Stage dialogue export with Quest adapters', () => {
  it('maps the exact Concord native outfit and signed selector', () => {
    const output = (name: string, char: string, family: string) => ({
      ...pin(name, char), path: 'uma-quest/uma/' + family + '/images/' + name + '.' + char.repeat(16) + '.webp',
    })
    const index = parseConcordArt({ schema: 1, kind: 'quest-standard-base-art', rankerRevision: 1,
      actors: [{ actorId: 'invented', outfitIds: [89001, 89002], slots: { dialogue: 'night-ball', roster: 'spring' },
        looks: {
          spring: { base: output('spring', 'a', 'base-art'), expressions: { neutral: output('spring-neutral', 'b', 'expressions') } },
          'night-ball': { base: output('night', 'c', 'base-art'), expressions: { neutral: output('night-neutral', 'd', 'expressions'),
            warm: output('night-warm', 'e', 'expressions') } },
        } }] })
    const request = concordDialogueInput(index, 'signed-selector', 89002, 'dialogue', 'warm')
    expect(request.request).toMatchObject({ actorId: '89002', outfitId: 'night-ball', consumer: 'dialogue' })
    const resolve = createDialoguePortraitResolver(request.rows)
    expect(resolve(request.request).map(choice => choice.kind)).toEqual(['expression', 'outfit-neutral', 'default-neutral'])
    expect(resolve({ ...request.request, actorId: '89001' })).toEqual([])
  })

  it('uses exact Elarion Story pins and skips a different expression crop', () => {
    const input: LoadedRelease = { ...TWO_BANKS, input: { ...TWO_BANKS.input, presentation: {
      files: { actor: pin('actor', '1'), neutral: pin('neutral', '2'), warm: pin('warm', '3'), different: pin('different', '4', 66) },
      actors: { fern: { portrait: 'actor' } },
      wardrobe: { fern: { actorId: 'fixture-fern', roster: 'spring',
        looks: { spring: { base: 'actor', expressions: { neutral: 'neutral', warm: 'warm', different: 'different' } } } } },
    } } }
    const data = elarionDialogueInput(input, 'fern', 'crownwheel', undefined, 'warm')
    if (!data.request) throw new Error('Expected a heroine portrait request')
    const resolve = createDialoguePortraitResolver(data.rows)
    expect(data.request.release).toBe('two-banks-v1')
    expect(resolve(data.request).map(choice => choice.kind)).toEqual(['expression', 'outfit-neutral', 'default-neutral'])
    expect(resolve({ ...data.request, expressionId: 'different' }).map(choice => choice.kind)).toEqual(['outfit-neutral', 'default-neutral'])
    expect(resolve({ ...data.request, release: 'other-release' })).toEqual([])
  })
})
