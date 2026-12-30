// docs/road.md, "Setting out". The battle half opens with the party chat (canon `pages/bonds.md`, "Her opening"): a five's road is
// open once its chat's been played. Their sheets are the pack's, and anyone without one is dealt one by the rules.
import { hasPlayed, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'
import type { Sheet } from '@quest/rules/battle'
import { partiesOf } from '../chapters/routes'

export const chatOf = (party: Pick<Party, 'number'>) => `party/${party.number}/chat/scene`
export const roadOf = (party: Pick<Party, 'number'>) => `party/${party.number}`

/** Every five whose party chat you've had, in the pack's order. */
export async function fivesReady(library: Library, story: StoryState | undefined): Promise<Party[]> {
  if (!story) return []
  return (await partiesOf(library).catch(() => [])).filter((party) => party.members.length === 5 && hasPlayed(story, chatOf(party)))
}

/** The five's sheets, as the pack has them. */
export async function sheetsOf(library: Library, five: readonly string[]): Promise<Sheet[]> {
  const found = await Promise.all(five.map(async (id): Promise<Sheet | null> => { const row = await library.find(`sheet/${id}`, 'sheet').catch(() => undefined); return row ? { id, ...row.data } : null }))
  return found.filter((s): s is Sheet => !!s)
}
