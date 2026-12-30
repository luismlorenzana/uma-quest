// A scene's `battle` step: her opening reaches `{ battle: 'opening' }`, and it's this fight, with whoever's scene it is. It's in the
// save from the first move, so it can be left halfway. A loss is tried again right here, with its hint and the Crown lit from the
// start, so the scene only ever hears of the win, and hears it once however fast the button's tapped.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useGame, type StoryBattleProps } from '@luismlorenzana/uma-engine/react'
import { encounterFor, fightOf, reportOf, STAND_INS, type RpgCommand, type RpgState, type Sheet } from '@quest/rules/battle'
import Fight from './Fight'
import { NOTHING_WRITTEN, readLines, type Written } from './lines'

/** A fight, by the word that opened it, and whoever's in it. */
export function Fought({ word, encounter, party, onDone, onLater }: { word: string; encounter?: string; party: readonly string[]; onDone: StoryBattleProps['onDone']; onLater?: () => void }) {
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
      if (!tell({ type: 'rpg/begin', word, encounter: encounter ?? encounterFor(word, home), party, sheets }).ok) setSorry(true)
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
  return (
    <Fight key={`${running.word}:${running.losses}:${running.order.seed}`} running={running} written={written} person={person} pictures={{ art, files }} taught={rpg!.taught} quick={rpg!.quick} still={settings.still}
      onMove={(move) => { tell({ type: 'rpg/move', move }) }} onFelt={(what) => { buzz(what === 'break' ? 'earned' : 'tap') }} onTaught={(what) => { tell({ type: 'rpg/taught', what: [what] }) }} onQuick={(on) => { tell({ type: 'rpg/quick', on }) }}
      onAgain={() => { tell({ type: 'rpg/again' }) }} onLater={onLater}
      onDone={() => { const report = reportOf(running); if (!report || told.current) return; told.current = true; tell({ type: 'rpg/done' }); onDone(report) }} />
  )
}

export default function StoryBattle({ encounter, heroine, onDone }: StoryBattleProps) {
  const { go } = useGame(), [party] = useState(() => [heroine ?? STAND_INS[0]!.id])
  // The day would come straight back here, to the scene that's open. The title's Continue does it when they're ready.
  return <Fought word={encounter} party={party} onDone={onDone} onLater={() => { go('') }} />
}
