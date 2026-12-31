// docs/story.md, "The two sides of the shared record". Read the current save without changing it.
import type { Sides } from '@luismlorenzana/uma-kit/game'
import { closestShare, isFree, type LifeState } from '@luismlorenzana/uma-life'
import { deedOf, type RpgState } from '@quest/rules/battle'

export default {
  heart: ({ state }) => closestShare(state.life as LifeState, 1),
  // Battles, dungeons and crownings, a third each (the canon's `pages/soul.md`).
  deed: ({ state }) => { const { won, trips } = state.rpg as RpgState; return deedOf(won, trips) },
  free: ({ state }) => isFree(state.life as LifeState) && !(state.rpg as RpgState).fight,
} satisfies Sides
