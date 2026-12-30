// docs/life.md. Life owns the offers, the preview, the numbered activity and the invitation.
import type { HeroineId } from '@luismlorenzana/uma-engine'
import { datesWith, TUNINGS } from '@luismlorenzana/uma-life'
import { DatePicker, useLife } from '@luismlorenzana/uma-life/react'
import './date.css'

export default function DateVisit({ heroine }: { heroine: HeroineId }) {
  const it = useLife()
  const { state, game, go } = it
  if (!state) return null
  if (state.evening || state.part !== 'second' || state.visitsLeft !== TUNINGS[game].visits) {
    return <p>Come back before the first afternoon visit.</p>
  }
  if (!datesWith(state, game, heroine, 1).length) return <p>No date available today.</p>
  return <div className="ul-card qw-date" data-on="true">
    <DatePicker key={heroine} it={it} her={heroine} early onBegin={() => go('home')} />
  </div>
}
