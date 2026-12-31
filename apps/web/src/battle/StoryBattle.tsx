// A scene's `battle` step: her opening reaches `{ battle: 'opening' }`, and it's this fight, with whoever's scene it is. It's in the
// save from the first move, so it can be left halfway. A loss is tried again right here, with its hint and the Crown lit from the
// start, so the scene only ever hears of the win, and hears it once however fast the button's tapped.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useGame, type StoryBattleProps } from '@luismlorenzana/uma-engine/react'
import { chapterBattle, encounterFor, fightOf, isCastleFight, isCellarFight, isDefenceFight, kingdomOfTrip, reportOf, ROADS, STAND_INS, tripFightOf, type RpgCommand, type RpgState, type Sheet } from '@quest/rules/battle'
import { setFor } from './stage/sets'
import type { FightSet } from './stage/street'
import Fight from './Fight'
import { NOTHING_WRITTEN, readLines, type Written } from './lines'
import { chapterFight } from '../chapters/routes'

/** Where "Come back to it later" goes after a loss (docs/rpg/definition.md, "Big moves"): from a story's fight, the title, whose Continue
 * comes back to it; from a road's, the hub, the save's place to come back to, whose road comes back to it. */
export const laterFor = (word: string): '' | 'home' => (tripFightOf(word) ? 'home' : '')

/** A fight, by the word that opened it, and whoever's in it. */
export function Fought({ word, encounter, party, partners, allies, onDone, onLater, onCamp, where }: { word: string; encounter?: string; party: readonly string[]; partners?: Readonly<Record<string, string>>; allies?: readonly string[]; onDone: StoryBattleProps['onDone']; onLater?: () => void; onCamp?: () => void; where?: (() => FightSet) | undefined }) {
  const { library, person, send, state, settings, buzz, art, files } = useGame(), rpg = state<RpgState>('rpg'), running = rpg?.fight?.word === word ? rpg.fight : null
  const [written, setWritten] = useState<Written | null>(null), [sorry, setSorry] = useState(false), told = useRef(false), begun = useRef(false)
  const tell = useCallback((command: RpgCommand) => send(command), [send])

  useEffect(() => {
    if (begun.current) return
    begun.current = true
    void (async () => {
      // Her sheet, and which kingdom's street it is.
      const sheets = (await Promise.all(party.map(async (id): Promise<Sheet | null> => { const found = await library.find(`sheet/${id}`, 'sheet').catch(() => undefined); return found ? { id, ...found.data } : null }))).filter((s): s is Sheet => !!s)
      const number = person(party[0]!)?.party, home = number === undefined ? undefined : (await library.find(`party/${number}`, 'party').catch(() => undefined))?.data.home
      if (!tell({ type: 'rpg/begin', word, encounter: encounter ?? encounterFor(word, home), party, sheets, ...(partners && { partners }), ...(allies && { allies }) }).ok) setSorry(true)
    })()
  }, [library, person, tell, word, encounter, party])
  // Everybody's lines, once it's known who's there.
  const who = running?.order.encounter
  useEffect(() => {
    if (!running) return
    let live = true
    void readLines(library, fightOf(running)).catch(() => NOTHING_WRITTEN).then((all) => { if (live) setWritten(all) })
    return () => { live = false }
  }, [library, who]) // eslint-disable-line react-hooks/exhaustive-deps -- the same people, whatever they've done since

  if (sorry) return <div className="ue-center"><p>There’s nobody to fight here after all.</p><button type="button" className="ue-button" data-main onClick={() => { onDone({ encounter: word, won: true, fought: [...party], barSpent: {}, moments: [] }) }}>Go on</button></div>
  if (!running || !written) return <div className="ue-wait" role="status" aria-label="Nearly there"><i /></div>
  // A fight on a road is fought where it is, in its kingdom's colours (QR28). Anything else is on her street.
  const road = tripFightOf(running.word), trip = road && rpg?.trips?.[road.id], kingdom = trip && kingdomOfTrip(trip)
  const place = where ?? (kingdom && setFor(road.fight === 'bout' ? 'town' : isCellarFight(road.fight) ? 'dungeon' : isCastleFight(road.fight) || isDefenceFight(road.fight) ? 'castle' : 'road', kingdom, ROADS[kingdom].trick))
  return (
    <Fight key={`${running.word}:${running.losses}:${running.order.seed}`} running={running} written={written} person={person} pictures={{ art, files }} taught={rpg!.taught} quick={rpg!.quick} still={settings.still} place={place || undefined}
      onMove={(move) => { tell({ type: 'rpg/move', move }) }} onFelt={(what) => { buzz(what === 'break' ? 'earned' : 'tap') }} onTaught={(what) => { tell({ type: 'rpg/taught', what: [what] }) }} onQuick={(on) => { tell({ type: 'rpg/quick', on }) }}
      onAgain={() => { tell({ type: 'rpg/again' }) }} onLater={onLater} onCamp={onCamp}
      onDone={() => { const report = reportOf(running); if (!report || told.current) return; told.current = true; tell({ type: 'rpg/done' }); onDone(report) }} />
  )
}

export default function StoryBattle({ encounter, heroine, onDone }: StoryBattleProps) {
  const { go, library } = useGame()
  // A chapter's fight is its five's, with the fight its foes ask for (docs/story.md); anything else is whoever's scene it is.
  const [fight, setFight] = useState<{ encounter?: string; party: string[]; partners?: Record<string, string> } | null>(() => (chapterBattle(encounter) ? null : { party: [heroine ?? STAND_INS[0]!.id] }))
  useEffect(() => {
    if (fight) return
    let live = true
    void chapterFight(library, encounter, heroine).catch(() => undefined).then((found) => { if (live) setFight(found ?? { party: [heroine ?? STAND_INS[0]!.id] }) })
    return () => { live = false }
  }, [fight, library, encounter, heroine])
  if (!fight) return <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
  // The day would come straight back here, to the scene that's open. The title's Continue does it when they're ready.
  return <Fought word={encounter} {...(fight.encounter && { encounter: fight.encounter })} party={fight.party} {...(fight.partners && { partners: fight.partners })} onDone={onDone} onLater={() => { go(laterFor(encounter)) }} />
}
