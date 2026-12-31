// What's laid over the road while something happens (docs/road.md): a paper with everybody's lines and a choice on it, a try acted
// out line by line, and picking who steps up for somebody in town. Three lines at most, and a tap moves it on.
import { useEffect, useState, type ReactNode } from 'react'
import { ACTIONS, oddsOf, peopleOf, sheetOf, talks, TELLINGS, volunteers, type HeroineId, type How, type PersonId, type Telling as TellingId, type Town, type Way } from '@quest/rules/battle'
import { loud } from '../battle/Overlay'
import { DOES, folkOf, prizeName } from './words-town'

export function Paper({ title, text, says = [], after, children, onClose }: { title: string; text?: string; says?: readonly { who: string; text: string }[]; after?: string; children?: ReactNode; onClose?: () => void }) {
  return (
    <div className="qr-shade">
      <div role="dialog" aria-label={title} className="qr-paper">
        <h2>{title}</h2>
        {text && <p>{loud(text)}</p>}
        {says.length > 0 && <ul>{says.map((s, i) => <li key={i}><b>{s.who}</b> {loud(s.text)}</li>)}</ul>}
        {after && <p className="qr-after">{loud(after)}</p>}
        <div className="qr-choices">{children}{onClose && <button type="button" className="ue-button" onClick={onClose}>Back</button>}</div>
      </div>
    </div>
  )
}

/** How the fights are told (QR27), changed at any campfire: numbers and tricks, never the story or what you get. */
export const TELLING_WORDS = {
  title: 'How it’s told',
  kindly: { name: 'Kindly', does: 'Foes hit a third softer' },
  'as-it-happened': { name: 'As it happened', does: 'Just as it was' },
  'how-she-tells-it': { name: 'How she tells it', does: 'Bosses have a second trick' },
} as const
export function Telling({ now, onTell }: { now: TellingId; onTell: (t: TellingId) => void }) {
  return (
    <div className="qr-telling" role="group" aria-label={TELLING_WORDS.title}>
      <b>{TELLING_WORDS.title}</b>
      {(Object.keys(TELLINGS) as TellingId[]).map((t) => <button key={t} type="button" className="ue-button" aria-pressed={now === t} onClick={() => onTell(t)}>{TELLING_WORDS[t].name}<small>{TELLING_WORDS[t].does}</small></button>)}
    </div>
  )
}

/** A try, acted out: each line until a tap, and what it won on a ticket after the last. */
export function Acted({ lines, ticket, bad, onDone }: { lines: readonly string[]; ticket?: string | null; bad?: boolean; onDone: () => void }) {
  const [at, setAt] = useState(0), last = at >= lines.length - 1
  useEffect(() => { setAt(0) }, [lines])
  const next = () => (last ? onDone() : setAt(at + 1))
  return (
    <div className="qr-shade" onClick={next}>
      <div role="dialog" aria-label="What happened" className={`qr-paper qr-acted${bad ? ' bad' : ''}`}>
        <p aria-live="polite">{loud(lines[at] ?? '')}</p>
        {last && ticket && <p className="qr-ticket">{ticket}</p>}
        <div className="qr-choices"><button type="button" className="ue-button" data-main onClick={(e) => { e.stopPropagation(); next() }}>{last ? 'Go on' : 'Next'}</button></div>
      </div>
    </div>
  )
}

/** Somebody in town: what she's like, what she still has, and who in the five could try for it, properly or cheekily. */
export function Townswoman({ town, who, name, greeting, onTry, onClose }: { town: Town; who: PersonId; name: (id: HeroineId) => string; greeting?: string; onTry: (her: HeroineId, way: Way, how: How) => void; onClose: () => void }) {
  const words = folkOf(town.kingdom, town.wave)[who], person = peopleOf(town)[who], open = talks(town, who), offers = open ? volunteers(town, who) : []
  const known = town.known.includes(who)
  return (
    <Paper title={words.name} text={open ? words.hint : words.shy ?? words.hint} onClose={onClose}>
      {greeting && <p className="qr-note" data-greeting>{greeting}</p>}
      {open && !offers.length && <p className="qr-note">{loud(words.done)}</p>}
      {offers.map(({ her, way }) => {
        const deal = person.deals[way]!, blown = town.blown.includes(`${who}:${way}`), odds = oddsOf(town, who, her)
        const cost = deal.properly === 'bout' ? 'a fair bout' : deal.properly === 'favour' ? 'a favour first' : `${deal.properly} gold`
        const cheeky = blown ? 'She won’t fall for it twice' : town.scandal >= 3 ? 'Not at Scandal' : known ? `${odds}%` : '?%'
        return (
          <div key={`${her}:${way}`} className="qr-offer">
            <p><b>{name(her)}</b> · {DOES[ACTIONS[way]]}{sheetOf(her, town.sheets).way !== way && ' (sash)'} · {prizeName(deal.prize)}</p>
            <button type="button" className="ue-button" disabled={typeof deal.properly === 'number' && town.gold < deal.properly} onClick={() => onTry(her, way, 'properly')}>Properly · {cost}</button>
            <button type="button" className="ue-button" disabled={blown || town.scandal >= 3} onClick={() => onTry(her, way, 'cheekily')}>Cheekily · {cheeky}</button>
          </div>
        )
      })}
    </Paper>
  )
}
