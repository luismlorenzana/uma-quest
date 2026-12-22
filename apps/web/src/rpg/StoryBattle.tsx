// A story scene's `battle` step: her opening reaches `{ battle: 'opening' }`, and it's this fight, with whoever's scene it is. A
// loss is tried again here, with its hint and the Crown there from the start, so the scene only ever hears of the win, and hears
// it once however fast the button's tapped.
import './rpg.css'
import { useEffect, useRef, useState } from 'react'
import { STAND_INS, type BattleReport } from '@quest/domain/battle'
import type { StoryBattleProps } from './contracts'
import { Corner } from './Corner'
import Fight from './Fight'
import { createSounds } from './sound'

export default function StoryBattle({ encounter, heroine, onDone }: StoryBattleProps) {
  const [sounds] = useState(() => createSounds()), [quick, setQuick] = useState(false), report = useRef<BattleReport | null>(null)
  const [now, setNow] = useState(() => ({ losses: 0, seed: Date.now() & 0x7fffffff })), her = heroine ?? STAND_INS[0]!.id
  useEffect(() => () => sounds.close(), [sounds])
  return (
    <div className="rpg">
      <Fight key={now.seed} script="street" place={{ kind: 'street' }} losses={now.losses} sounds={sounds} quick={quick} goOn="Go on"
        order={{ party: [her], bonds: [], encounter: now.losses ? `${encounter}.again` : encounter, seed: now.seed }}
        onEnd={(r) => { report.current = r }} onAgain={() => setNow((n) => ({ losses: n.losses + 1, seed: n.seed + 1 }))}
        onDone={() => { const r = report.current; report.current = null; if (r) onDone({ ...r, encounter }) }} />
      <Corner quick={quick} onQuick={() => setQuick(!quick)} sounds={() => sounds} />
    </div>
  )
}
