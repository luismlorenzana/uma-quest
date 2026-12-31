// docs/world.md, "The capitals and their academies". Life keeps Quest's own areas: placed once as the game starts, before anything
// reads the map, and opened as the roads open them. The roads' trips say what's open (`placesOpen`), so an older save catches up the
// first time it's looked at.
import { useEffect } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { isOpen, MAPS, mayOpen, placeLife, type LifeCommand, type LifeState } from '@luismlorenzana/uma-life'
import { CAPITAL_AREAS, placesOpen, type RpgState } from '@quest/rules/battle'

placeLife('quest', {}, { areas: CAPITAL_AREAS })

/** What to tell Life: each place the roads have opened that it hasn't. */
export const opensFor = (trips: RpgState['trips'], opened: readonly string[] | undefined): LifeCommand[] =>
  placesOpen(trips).filter((place) => !opened?.includes(place) && mayOpen('quest', place)).map((place) => ({ type: 'life/open', place }))
/** Tells Life whatever the roads have opened and it hasn't: the walk, the map and the week each do. */
export function useOpenedByRoads(): void {
  const { state, send } = useGame(), trips = state<RpgState>('rpg')?.trips, opened = state<LifeState>('life')?.opened
  useEffect(() => { for (const opens of opensFor(trips, opened)) send(opens) }, [trips, opened, send])
}
/** The areas you can go to today: the shared ones, and whichever of Quest's own are open. */
export const openAreas = (opened: readonly string[] | undefined) => MAPS.quest.areas.filter((a) => isOpen('quest', a.id, opened ? [...opened] : []))
/** A place that starts shut and is still shut, such as a castle home before its crowning. */
export const stillShut = (place: string, opened: readonly string[] | undefined): boolean => mayOpen('quest', place) && !isOpen('quest', place, opened ? [...opened] : [])
/** The shared areas only: what the opening's stand-ins are dealt from. */
export const sharedAreas = () => MAPS.quest.areas.filter((a) => !a.own)
