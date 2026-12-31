// The sixth day's tourney (docs/life.md, "Vow, on Quest's own pace"): ride it with one of the women Life offers where you are. It's an
// outing with her, the whole morning or afternoon, and restores what an outing does in Quest; its five marks, low to high, are the ride.
// It gives no tier, starts no battle and keeps no score. Once a rest day, read from Life's save (ride.ts).
import type { LifeCommand, LifeState } from '@luismlorenzana/uma-life'
import { useState } from 'react'
import { ride, ridersOf, riddenToday, wholePart } from './ride'
import { marksOn } from './year'

type Reply = { ok: true } | { ok: false; reason: string }

export function Tourney({ life, send, name }: { life: LifeState; send: (command: LifeCommand) => Reply; name: (id: string) => string }) {
  const marks = marksOn(life.day)
  const [rider, rode] = useState<string | null>(null)
  const [why, refused] = useState('')
  const [taken, take] = useState(0)
  const [miss, missed] = useState(false)
  if (!rider) {
    if (riddenToday(life)) return <section className="qd-ring" aria-label="Tourney" data-ridden>
      <b role="status">Today’s ride is done. The next one is on the next rest day.</b>
    </section>
    const riders = ridersOf(life), whole = wholePart(life)
    const status = !riders.length ? (life.at ? 'Nobody you know is free to ride here today.' : 'Nobody you know is free to ride here. Set out, and ride where you go.')
      : !whole ? (life.part === 'first' ? 'A ride takes the whole morning. Ride this afternoon.' : 'A ride takes the whole afternoon. The next one is on the next rest day.')
      : 'Who rides with you?'
    return <section className="qd-ring" aria-label="Tourney">
      <b role="status">{status}</b>
      {whole && riders.map((id) => <button key={id} type="button" data-rider={id} onClick={() => {
        const reply = send(ride(id))
        if (reply.ok) rode(id); else refused(reply.reason)
      }}>{name(id)}</button>)}
      {why && <p role="alert">{why}</p>}
    </section>
  }
  return <section className="qd-ring" aria-label="Tourney" data-riding={rider}>
    <b role="status">{taken === marks.length ? `Won, with ${name(rider)}` : miss ? 'Try again' : 'Low to high'}</b>
    {marks.map((n) => <button key={n} type="button" data-mark={n} aria-pressed={n <= taken} disabled={n <= taken}
      onClick={() => { const hit = n === taken + 1; take(hit ? n : 0); missed(!hit) }}>{n}</button>)}
  </section>
}
