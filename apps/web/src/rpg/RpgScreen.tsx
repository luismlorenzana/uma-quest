// The RPG's own screen, at /next/rpg. Today: whose street it is, then the first fight, as often as it takes. The road, the town
// and the boss follow (docs/rpg/definition.md, milestone 2).
import './rpg.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { STAND_INS, type BattleOrder, type HeroineId } from '@quest/domain/battle'
import { useHost } from './contracts'
import Fight from './Fight'
import { Mark } from './marks'
import { createSounds } from './sound'
import { heroineAtlas, stillOf } from './stage/figures'

interface Try { order: BattleOrder; losses: number }

export default function RpgScreen() {
  const host = useHost(), sounds = useRef<ReturnType<typeof createSounds> | null>(null)
  const [now, setNow] = useState<Try | null>(null), [quick, setQuick] = useState(false), [muted, setMuted] = useState(false)
  // Made on the first tap: phones allow sound only then.
  const sound = () => (sounds.current ??= createSounds())
  useEffect(() => () => { sounds.current?.close(); sounds.current = null }, [])
  const lost = useRef(false)

  const begin = (heroine: HeroineId, losses: number) => {
    lost.current = false
    sound().music(undefined)
    setNow({ losses, order: { party: [heroine], bonds: [], encounter: losses ? 'first.aldenmark.again' : 'first.aldenmark', seed: (Date.now() & 0x7fffffff) + losses } })
  }
  const back = () => { sounds.current?.music('music/street'); setNow(null) }

  return (
    <div className="rpg">
      {now ? (
        <Fight key={now.order.seed} order={now.order} losses={now.losses} sounds={sound()} quick={quick}
          onEnd={(report) => { lost.current = !report.won; host.report(report) }} onAgain={() => begin(now.order.party[0]!, now.losses + (lost.current ? 1 : 0))} onDone={back} />
      ) : <Choose onPick={(id) => begin(id, 0)} />}
      <div className="rpg-corner">
        {now && <button aria-label="Leave the fight" onClick={back}>✕</button>}
        <span />
        <button aria-pressed={muted} aria-label="Mute" onClick={() => { sound().mute(!muted); setMuted(!muted) }}>{muted ? '♪̸' : '♪'}</button>
        {now && <button aria-pressed={quick} aria-label="Twice the speed" onClick={() => setQuick(!quick)}>2×</button>}
      </div>
    </div>
  )
}

/** Until her opening scene leads here, you pick whose street it is. */
function Choose({ onPick }: { onPick(id: HeroineId): void }) {
  const host = useHost()
  const pictures = useMemo(() => STAND_INS.map((s) => stillOf(heroineAtlas(s.way))), [])
  return (
    <div className="rpg-choose">
      <h1>Whose street is it?</h1>
      <p>An orc has just taken the pub’s door off. One of them is about to say something.</p>
      <div>{STAND_INS.map((s, i) => <button key={s.id} onClick={() => onPick(s.id)}><img src={pictures[i]} alt="" /><b>{host.name(s.id)}</b><small><Mark kind={s.arm} /> {s.arm} <Mark kind={s.art} /> {s.art}</small></button>)}</div>
    </div>
  )
}
