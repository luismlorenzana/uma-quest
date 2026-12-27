// docs/story.md. One source of progress, including on older saves: receipts for finished scenes.
import { hasPlayed, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'

export const firstDay = 'story/first-day/scene'
export const opening = (id: string, part: 1 | 2) => `heroine/${id}/opening-${part}`
export const complete = (story: StoryState, id: string) => hasPlayed(story, opening(id, 2))

export async function partiesOf(library: Library): Promise<Party[]> {
  const names = await library.list('party')
  const parties = await Promise.all(names.filter(p => p.kind === 'party').map(async p => (await library.find(p.id, 'party'))?.data))
  return parties.filter((p): p is Party => !!p).sort((a, b) => a.number - b.number)
}

/** The book can supply the shared gathering. The golden road lends it through the lead instead. */
export async function finale(library: Library, story: StoryState, party: Party) {
  if (party.members.length !== 5 || !party.members.every(id => complete(story, id))) return
  const group = `party/${party.number}`
  const lead = party.members[0]!
  const shared = `${group}/gathering/scene`
  const borrowed = `heroine/${lead}/gathering`
  if (!hasPlayed(story, shared) && !hasPlayed(story, borrowed)) {
    return { scene: await library.find(shared, 'scene') ? shared : borrowed, heroine: lead }
  }
  const chat = `${group}/chat/scene`
  if (!hasPlayed(story, chat)) return { scene: chat, heroine: lead }
}

/** The shell chains the two scenes of a new opening. Resume the second directly if the first is in the journal. */
export function nextPart(story: StoryState, id: string) {
  return opening(id, hasPlayed(story, opening(id, 1)) && !complete(story, id) ? 2 : 1)
}
