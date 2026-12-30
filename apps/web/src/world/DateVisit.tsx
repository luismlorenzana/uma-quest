// docs/life.md. Life owns the offers, the preview, the numbered activity and the invitation.
import type { HeroineId } from '@luismlorenzana/uma-engine'
import { datesWith, mayCallOn, TUNINGS, type LifeState } from '@luismlorenzana/uma-life'
import { DatePicker, useLife, type Life } from '@luismlorenzana/uma-life/react'
import { useState, type ReactNode } from 'react'
import './date.css'

export function earlyOffer(state: LifeState, heroine: HeroineId, town?: string) {
  return state.part === 'second' && state.visitsLeft === TUNINGS.quest.visits &&
    !state.morning && !state.evening && !state.fair && mayCallOn(state, 'quest', heroine, town) &&
    datesWith(state, 'quest', heroine, 1).length > 0
}

function Choice({ it, heroine }: { it: Life; heroine: HeroineId }) {
  return <>
    <div className="ul-card qw-date" data-on="true">
      <DatePicker key={heroine} it={it} her={heroine} early onBegin={() => it.go('home')} />
    </div>
    {it.trouble && <p role="alert">{it.trouble}</p>}
  </>
}

export default function DateVisit({ heroine }: { heroine: HeroineId }) {
  const it = useLife()
  const { state, game } = it
  if (!state) return null
  if (state.evening || state.part !== 'second' || state.visitsLeft !== TUNINGS[game].visits) {
    return <p>Come back before the first afternoon visit.</p>
  }
  if (!datesWith(state, game, heroine, 1).length) return <p>No date available today.</p>
  return <Choice it={it} heroine={heroine} />
}

/** Day routes from both the town and the week end here. A normal visit still uses the original destination. */
export function FirstVisit({ children }: { children: ReactNode }) {
  const it = useLife()
  const { path, state, story, view } = it
  const [ordinary, visit] = useState(false)
  const [, , her, town] = path.split('/')
  if (ordinary || !view.ready || !state || story?.run || !her || !path.startsWith('life/visit/') ||
      !earlyOffer(state, her, town)) return children
  return <section className="qw-first-visit">
    <header>
      <button className="ue-button" onClick={() => it.go('home')}>Back</button>
      <button className="ue-button" onClick={() => visit(true)}>Just visit</button>
    </header>
    <Choice it={it} heroine={her} />
  </section>
}
