// docs/story.md. The offline fixture uses the engine's invented material only. A signed-in pack supplies its own scenes.
import { buildPack, memoryFiles, type Piece, type Scene } from '@luismlorenzana/uma-engine'
import { samplePieces } from '@luismlorenzana/uma-engine/sample'
import { CALENDAR_PIECE, calendarOf, type DateOffer } from '@luismlorenzana/uma-life'
import { GAME } from './settings'
import { sharedAreas } from './world/capitals'

export const FIRST = 'story/first-day/scene'

// Invented offline cards only. The two outings deliberately run backwards.
// A signed pack brings its own bindings and scene numbers.
export const evenings = [
  { n: 1, kind: 'table', dateLook: 'pajama' },
  { n: 2, kind: 'walk', dateLook: 'swimsuit' },
  { n: 3, kind: 'contest', dateLook: 'work' },
  { n: 4, kind: 'dance', dateLook: 'night-out' },
  { n: 5, kind: 'quiet', dateLook: 'day-out' },
  { n: 6, kind: 'hands', dateLook: 'work' },
  { n: 7, kind: 'night-out', dateLook: 'day-out' },
] as const satisfies readonly DateOffer[]

export function openingPieces(): Piece[] {
  const sample = samplePieces(GAME)
  const original = sample.find(p => p.id.endsWith('/met'))!
  const scene = original.data as Scene
  const lead = original.heroine!
  const actor = sample.find(p => p.id === `person/${lead}`)!.data as { name: string }
  const pieces: Piece[] = sample.filter(p => p.kind !== 'scene' && p.id !== `person/${lead}`), fives = new Map<number, string[]>()
  const add = (id: string, steps: Scene['steps'], cast: string[], heroine?: string, title = scene.title) => {
    pieces.push({ id, kind: 'scene', source: 'stand-in', ...(heroine && { heroine }), data: { ...scene, cast, steps, title } })
  }
  const { steps } = scene
  // Offline cards have no private names or book text. Life reads the same slots in a full release.
  const calendar = calendarOf(GAME)
  const year = { ...calendar,
    festivals: [...calendar.festivals.filter(f => !f.small), ...[[1, 6], [2, 8], [2, 26], [3, 12]].map(([season, day], i) =>
      ({ season: season!, day: day!, name: 'Local fair ' + (i + 1), id: 'local-' + (i + 1), small: true as const }))],
  }
  pieces.push({ id: CALENDAR_PIECE, kind: 'calendar', source: 'stand-in', data: year })
  const choice = steps.findIndex(s => 'choice' in s)
  // Let the first press change the very next line, before either part of her chapter.
  add(FIRST, [steps[0]!, { choice: 'first', options: [
    { id: 'her', label: 'Hear her first', then: [steps[2]!, steps[1]!] },
    { id: 'him', label: 'Hear him first', then: [steps[1]!, steps[2]!] },
  ] }], scene.cast)
  pieces.push({ id: 'release/parties', kind: 'release', source: 'stand-in', data: { parties: [1, 2] } })
  for (const number of [1, 2, 3]) {
    const members = Array.from({ length: 5 }, (_, i) => number === 1 && i === 0 ? lead : `visitor-${number}-${i + 1}`)
    // The first two are a pair from one home, as the golden campaign's are (docs/story.md, "The four acts").
    const pair = number < 3 ? { pair: 1, sister: 3 - number, home: 'place/aldenmark' } : {}
    pieces.push({ id: `party/${number}`, kind: 'party', source: 'stand-in', data: { number, members, ...pair } })
    for (const [i, id] of members.entries()) {
      const name = id === lead ? actor.name : `Guest ${(number - 1) * 5 + i + 1}`
      pieces.push({ id: `person/${id}`, kind: 'person', source: 'stand-in', data: { ...actor, name, short: name, party: number } })
      const cast = scene.cast.map(who => who === lead ? id : who)
      const own = (key: string, data: Scene) => add(`heroine/${id}/${key}`, data.steps, data.cast.map(who => who === lead ? id : who), id)
      for (const piece of sample) if (piece.kind === 'scene') own(piece.id.split('/').at(-1)!, piece.data as Scene)
      const beat = (key: string, then: Scene['steps'] = [], title = scene.title) =>
        add(`heroine/${id}/${key}`, [steps[0]!, ...then], cast, id, title)
      beat('friend-2')
      beat('friend-3')
      beat('trusted', [{ earn: 'tier/trusted' }])
      for (const [key, tier, title] of [['courtship', 'dating', 'Dating'], ['true-love', 'true-love', 'Wedding']] as const) {
        beat(key, [{ choice: 'answer', options: [
          { id: 'yes', label: 'Yes', then: [{ earn: `tier/${tier}` }] },
          { id: 'not-yet', label: 'Not yet' },
        ] }], title)
      }
      beat('ending', [{ earn: 'ending' }], 'Her ending')
      for (const n of [1, 2, 3]) beat('after/' + n, [steps[1]!], 'Together ' + n)
      const shared = sharedAreas(), house = shared[(number - 1) % shared.length]!.spots.find(s => s.table)?.id ?? 'here'
      for (const { n, ...activity } of evenings) {
        const at = `date/${n}`
        pieces.push({ id: `heroine/${id}/${at}`, kind: 'date', source: 'stand-in', heroine: id,
          data: { title: 'Evening ' + n, place: house, anyDay: true, ...activity } })
        beat(at + '/together')
        beat(at + '/invite', [steps[1]!, { choice: 'answer', options: [{ id: 'stay', label: 'Stay' }, { id: 'not-tonight', label: 'Not tonight' }] }])
        beat(at + '/night', [{ door: true }])
        beat(at + '/morning')
        beat(at + '/not-tonight')
      }
      add(`heroine/${id}/opening-1`, steps.slice(3, choice + 1), cast, id)
      add(`heroine/${id}/opening-2`, [{ battle: 'opening' }, ...steps.slice(-3)], cast, id)
    }
    add(`heroine/${members[0]}/gathering`, steps.slice(0, 1), members, members[0])
    add(`party/${number}/chat/scene`, steps.slice(2, 3), members)
    fives.set(number, members)
  }
  // The story's chapters for the first pair, its home and the game, in the golden campaign's shape: invented words, real requirements.
  const chapter = (id: string, act: 0 | 1 | 2 | 3 | 4 | 5, fights: boolean, after: string[], cast: string[], title: string) => {
    const parts = fights ? (['hook', 'road', 'choice', 'fight', 'camp', 'end'] as const) : (['scene'] as const)
    for (const part of parts) {
      const battle = part === 'road' ? `${id}/road` : part === 'fight' ? `${id}/objective` : undefined
      add(`${id}/${part}`, battle ? [steps[0]!, { battle }] : steps.slice(0, 1), cast.length ? cast : scene.cast, cast[0], title)
    }
    pieces.push({ id, kind: 'chapter', source: 'stand-in', data: { title, act, steps: parts.map((kind) => ({ kind, scene: `${id}/${kind}` })), after, cast, foes: [], journal: 'It was done.', thread: 'They went home.' } })
  }
  for (const n of [1, 2]) {
    const five = fives.get(n)!, own = (id: string) => `party/${n}/${id}`
    if (!pieces.some((p) => p.id === own('chat') && p.kind === 'chapter')) pieces.push({ id: own('chat'), kind: 'chapter', source: 'stand-in', data: { title: 'Round the fire', act: 0, steps: [{ kind: 'scene', scene: own('chat/scene') }], after: [`heroine/${five[0]}/gathering`], cast: five, foes: [], journal: 'They talked.', thread: 'The road opened.' } })
    chapter(own('road'), 1, true, [own('chat')], five, 'The road out')
    chapter(own('lieutenant'), 1, true, [own('road')], five, 'Somebody with a name')
    chapter(own('training'), 2, false, [own('lieutenant')], five, 'Learning it')
    chapter(own('board-1'), 2, true, [own('training')], five, 'A job off the board')
    chapter(own('board-2'), 2, true, [own('board-1')], five, 'Another job')
  }
  chapter('home/aldenmark/graduation', 2, true, ['party/1/board-2', 'party/2/board-2'], fives.get(1)!, 'The last day')
  chapter('pair/1/herald', 3, true, ['home/aldenmark/graduation'], fives.get(1)!, 'Two roads, one foe')
  for (const n of [1, 2]) chapter(`party/${n}/crowning`, 3, true, ['pair/1/herald'], fives.get(n)!, 'Sworn')
  chapter('home/aldenmark/node', 4, true, ['party/1/crowning', 'party/2/crowning'], fives.get(1)!, 'The stronghold')
  chapter('story/breach', 4, false, ['home/aldenmark/node'], [], 'All at once')
  chapter('story/finale', 4, true, ['story/breach'], [], 'Everybody')
  chapter('story/ending', 5, false, ['story/finale'], [], 'Afterwards')
  chapter('story/true-ending', 5, false, ['story/ending'], [], 'After that')
  return pieces
}

export async function openingPack() {
  const { ref, files } = await buildPack({ game: GAME, source: 'stand-in', release: 'first-1', pieces: openingPieces() })
  return { ref, files, read: memoryFiles(files) }
}
