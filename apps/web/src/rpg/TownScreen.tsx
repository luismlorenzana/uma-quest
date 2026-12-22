// The town by the bridge: you walk it, somebody has something, and you pick who steps up and how. Then it's acted out on the
// street, three lines at most, and the town makes up its mind about you.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ACTIONS, CRACKS, GOODS, oddsOf, PEOPLE, PERSON_IDS, priceOf, roundPrice, SASHES, sheetOf, STAND_INS, STASH_GOLD, talks, townDeed, townRefusal, townStep, volunteers, waysLeft,
  type GoodId, type HeroineId, type How, type PersonId, type Point, type Prize, type Town, type TownCommand, type Way,
} from '@quest/domain/battle'
import { useHost } from './contracts'
import { loud, still } from './Fight'
import { Buttons, Stick, useKeys } from './hands'
import { faceOf, folkAtlas, folkHeight, heroineAtlas, HEROINE_HEIGHT } from './stage/figures'
import { TownStage } from './stage/TownStage'
import { TownWalk, type Nearby } from './town-walk'
import { CRACK, DOES, DUG, FOLK, got, HANDED, INN, prizeName, SCANDAL, SHOP, SHOP_TITLE, TALK, TOWN_REMARKS, WINDOWSILL } from './words-town'

export interface TownScreenProps {
  town: Town
  at: Point
  said: Set<string>
  onTown(town: Town): void
  onBout(her: HeroineId): void
  onCellar(): void
}
/** What's being acted out: its lines, the one on show, and what it won. */
interface Scene { lines: readonly string[]; at: number; ticket: string | null; bad?: boolean }
type Paper = { on: 'person'; who: PersonId } | { on: 'inn' } | { on: 'shop' }

const labelOf = (n: Nearby, town: Town): string => (n.kind === 'stash' ? 'Look' : n.kind === 'cellar' ? 'Go down' : town.errand && n.who === 'guard' ? 'Hand it over' : 'Talk')

export default function TownScreen({ town, at, said, onTown, onBout, onCellar }: TownScreenProps) {
  const { name } = useHost()
  const ground = useRef<HTMLDivElement>(null), stage = useRef<TownStage | null>(null), bubble = useRef<HTMLDivElement>(null), marks = useRef(new Map<PersonId, HTMLElement>())
  const walk = useMemo(() => new TownWalk(town, at), []) // eslint-disable-line react-hooks/exhaustive-deps
  const stick = useRef<Point>({ x: 0, z: 0 }), dash = useRef(false), paused = useRef(false), talker = useRef<string | null>(null), next = useRef<(() => void) | null>(null)
  const [near, setNear] = useState<Nearby | null>(null), [paper, setPaper] = useState<Paper | null>(null), [scene, setScene] = useState<Scene | null>(null)
  const [talk, setTalk] = useState<{ who: string; text: string } | null>(null), [broken, setBroken] = useState(false)
  const faces = useMemo(() => Object.fromEntries([...STAND_INS.map((s) => [s.id, faceOf(heroineAtlas(s.way), HEROINE_HEIGHT(s.way))]), ...PERSON_IDS.map((id) => [id, faceOf(folkAtlas(id), folkHeight(id))])]) as Record<string, string>, [])

  useEffect(() => { walk.town = town; stage.current?.gossip(town.scandal) }, [walk, town])
  useEffect(() => { paused.current = !!paper || !!scene }, [paper, scene])
  useEffect(() => {
    const box = ground.current!, canvas = document.createElement('canvas')
    box.append(canvas)
    let s: TownStage
    try { s = new TownStage({ canvas, town, walk, still: still() }) } catch (e) { console.error(e); setBroken(true); return () => canvas.remove() }
    stage.current = s
    if (import.meta.env.DEV) Object.assign(window, { questTown: walk })
    let quiet = 0, key = ''
    s.onTick = (dt) => {
      if (!paused.current) walk.tick(dt, stick.current, dash.current)
      else walk.moving = false
      if (!paused.current) for (const r of TOWN_REMARKS) {
        const id = `town:${r.at}`
        if (walk.her.x < r.at || walk.her.x > r.at + 5 || said.has(id)) continue
        said.add(id)
        const who = r.who === 'leader' ? walk.town.party[0]! : walk.town.party[1]!, text = r.says[sheetOf(who).way]
        talker.current = who; setTalk({ who, text }); clearTimeout(quiet); quiet = window.setTimeout(() => { talker.current = null; setTalk(null) }, 2200 + text.length * 48)
      }
      const n = walk.near(), k = n ? `${n.kind}:${'who' in n ? n.who : ''}` : ''
      if (k !== key) { key = k; setNear(n) }
    }
    s.onFrame = () => {
      const p = talker.current && s.place(talker.current)
      if (p && bubble.current) bubble.current.style.transform = `translate(${p.x.toFixed(1)}px, ${p.head.toFixed(1)}px)`
      for (const [id, el] of marks.current) { const m = s.place(id); if (m) el.style.transform = `translate(${m.x.toFixed(1)}px, ${m.head.toFixed(1)}px)` }
    }
    const watch = new ResizeObserver(() => s.resize())
    watch.observe(box)
    s.start()
    return () => { clearTimeout(quiet); next.current?.(); watch.disconnect(); s.dispose(); canvas.remove(); stage.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /** A line stays up for as long as it takes to read, or until a tap. */
  const reads = useCallback((text: string) => new Promise<void>((done) => {
    const t = setTimeout(() => next.current?.(), 1500 + text.length * 52)
    next.current = () => { clearTimeout(t); next.current = null; done() }
  }), [])
  const plays = async (lines: readonly string[], ticket: string | null, o: { bad?: boolean; before?: (i: number) => unknown } = {}) => {
    talker.current = null; setTalk(null)
    for (let i = 0; i < lines.length; i++) {
      const last = i === lines.length - 1
      setScene({ lines, at: i, ticket: last ? ticket : null, ...(o.bad && { bad: true }) })
      void o.before?.(i)
      await reads(lines[i]!)
      if (!stage.current) return
    }
  }
  const act = (c: TownCommand): Town => { const after = townStep(town, c); onTown(after); walk.town = after; return after }

  const attempt = async (who: PersonId, her: HeroineId, way: Way, how: How) => {
    if (how === 'properly' && PEOPLE[who].deals[way]!.properly === 'bout') { setPaper(null); onBout(her); return }
    const c: TownCommand = { do: 'try', who, her, way, how }, s = stage.current
    if (!s || townRefusal(town, c)) return
    const after = townStep(town, c), words = FOLK[who].ways[way]!, { prize, properly } = PEOPLE[who].deals[way]!
    const worked = how === 'properly' || after.done.includes(townDeed(who, way)), errand = how === 'properly' && properly === 'favour'
    const lines = (how === 'properly' ? [...words.properly] : [...words.cheekily, worked ? words.works : words.fails]).map((l) => l.replaceAll('{her}', name(her)))
    paused.current = true
    setPaper(null)
    const ticket = errand ? 'A hot pie, for the guard' : worked ? got(prize) : after.scandal > town.scandal ? `Scandal +1 · ${SCANDAL[after.scandal]}` : null
    await plays(lines, ticket, { bad: !worked, before: (i) => (i === 0 ? s.stepsUp(her, who) : i === 1 ? s.tries(her, who, way, how === 'cheekily') : s.lands(her, who, worked)) })
    if (!stage.current) return
    act(c)
    if (!worked && after.scandal > town.scandal) await plays([TALK[after.scandal]!], null)
    if (!stage.current) return
    setScene(null)
    await s.goesBack()
  }
  const handsOver = async () => {
    await plays(HANDED, got({ kind: 'crack', crack: 'mum' }), { before: (i) => { if (i === 1) void stage.current?.comesAlong('mum') } })
    if (!stage.current) return
    act({ do: 'hand-over' }); setScene(null)
  }
  const digs = async () => { stage.current?.digs(); act({ do: 'dig' }); await plays([DUG], `+${STASH_GOLD} gold`); if (stage.current) setScene(null) }
  const says = async (line: string) => { setPaper(null); await plays([line], null); if (stage.current) setScene(null) }

  const doIt = () => {
    if (!near || paper || scene) return
    stick.current = { x: 0, z: 0 }
    if (near.kind === 'cellar') return onCellar()
    if (near.kind === 'stash') return void digs()
    if (town.errand && near.who === 'guard') return void handsOver()
    if (talks(town, near.who)) act({ do: 'meet', who: near.who })
    setPaper({ on: 'person', who: near.who })
  }
  useKeys(stick, dash, () => (scene ? next.current?.() : doIt()))

  const mood = SCANDAL[town.scandal]
  return (
    <div className="rf rd tn">
      <div ref={ground} className="rf-street" />
      {broken && <p className="rf-sorry">This device can’t draw the town. It needs WebGL.</p>}
      <Stick onMove={(p) => { stick.current = p }} off={!!paper || !!scene} />
      {!scene && !paper && PERSON_IDS.map((id) => {
        const left = talks(town, id) && waysLeft(town, id).length, wanted = town.errand && id === 'guard', here = near?.kind === 'person' && near.who === id
        return (left || wanted) && (
          <div key={id} ref={(el) => { if (el) marks.current.set(id, el); else marks.current.delete(id) }} className="rf-at">
            <span className={`tn-mark ${here ? 'here' : ''} ${wanted ? 'wanted' : ''}`}>{here && !wanted ? [...new Set(volunteers(town, id).map((v) => v.her))].map((h) => <img key={h} src={faces[h]} alt="" />) : wanted ? 'pie' : ''}</span>
          </div>
        )
      })}
      <div ref={bubble} className="rf-at">{talk && !scene && !paper && <p className="rd-bubble"><b>{name(talk.who)}</b>{loud(talk.text)}</p>}</div>
      <p className="rd-purse" aria-label={`${town.gold} gold, ${mood}`}><b>{town.gold}</b> gold{town.key && ' · key'}{town.errand && ' · hot pie'}<span className={`tn-mood s${town.scandal}`}>{mood}<i>{[1, 2, 3].map((n) => <u key={n} className={n <= town.scandal ? 'on' : ''} />)}</i></span></p>
      {!paper && !scene && <Buttons dash={dash} does={near && labelOf(near, town)} onDo={doIt} />}
      {scene && (
        <button className="tn-scene" aria-label="Go on" onClick={() => next.current?.()}>
          <span role="status">{loud(scene.lines[scene.at]!)}</span>
          {scene.ticket && <b className={scene.bad ? 'bad' : ''}>{scene.ticket}</b>}
        </button>
      )}
      {paper?.on === 'person' && <PersonPaper town={town} who={paper.who} faces={faces} name={name} onTry={(her, way, how) => void attempt(paper.who, her, way, how)} onOpen={(on) => setPaper({ on })} onClose={() => setPaper(null)} />}
      {paper?.on === 'inn' && <InnPaper town={town} faces={faces} name={name} act={act} says={(l) => void says(l)} onClose={() => setPaper(null)} />}
      {paper?.on === 'shop' && <ShopPaper town={town} act={act} onClose={() => setPaper(null)} />}
    </div>
  )
}

interface PaperProps { town: Town; faces: Record<string, string>; name(id: string): string; onClose(): void }

/** Who could step up, what she'd get, and what it costs either way. */
function PersonPaper({ town, who, faces, name, onTry, onOpen, onClose }: PaperProps & { who: PersonId; onTry(her: HeroineId, way: Way, how: How): void; onOpen(on: 'inn' | 'shop'): void }) {
  const words = FOLK[who], person = PEOPLE[who], shy = !talks(town, who), rows = shy ? [] : volunteers(town, who), knows = town.known.includes(who)
  const costs = (p: number | 'bout' | 'favour') => (p === 'bout' ? 'a fair bout' : p === 'favour' ? 'a favour' : `${p} gold`)
  return (
    <div className="rf-end">
      <div role="dialog" aria-label={words.name} className="rd-paper tn-paper">
        <header><img src={faces[who]} alt="" /><div><h2>{words.name}</h2><p>{loud(shy ? words.shy ?? '' : rows.length ? words.hint : words.done)}{who === 'mum' && !!rows.length && WINDOWSILL[town.pie] && <> {loud(WINDOWSILL[town.pie])}</>}</p></div></header>
        {!!rows.length && (
          <ul className="tn-tries">
            {rows.map(({ her, way }) => {
              const { properly, prize } = person.deals[way]!, why = (how: How) => townRefusal(town, { do: 'try', who, her, way, how }), no = why('cheekily'), short = why('properly')
              return (
                <li key={`${her}:${way}`}>
                  <img src={faces[her]} alt="" />
                  <span><b>{name(her)}</b><small>{DOES[ACTIONS[way]]} · {prizeName(prize as Prize)}</small></span>
                  <button className="proper" disabled={!!short && short !== 'bout'} onClick={() => onTry(her, way, 'properly')}>Properly<small>{short === 'busy' ? 'you’re on it' : costs(properly)}</small></button>
                  <button className="cheeky" disabled={!!no} onClick={() => onTry(her, way, 'cheekily')}>Cheekily<small>{no === 'blown' ? 'not again' : no === 'scandal' ? 'too much Scandal' : knows ? `${oddsOf(town, who, her)}%` : '? %'}</small></button>
                </li>
              )
            })}
          </ul>
        )}
        <div><button onClick={onClose}>{rows.length ? 'Not now' : 'Walk on'}</button>{who === 'barkeep' && <button className="main" onClick={() => onOpen('inn')}>{INN.inn}</button>}{who === 'smith' && <button className="main" onClick={() => onOpen('shop')}>{INN.shop}</button>}</div>
      </div>
    </div>
  )
}

function InnPaper({ town, faces, name, act, says, onClose }: PaperProps & { act(c: TownCommand): Town; says(line: string): void }) {
  const price = roundPrice(town)
  return (
    <div className="rf-end">
      <div role="dialog" aria-label={INN.title} className="rd-paper tn-paper tn-inn">
        <h2>{INN.title}</h2>
        <p>{INN.text}</p>
        <ul className="tn-cracks">{CRACKS.map((id) => {
          const open = town.cracks.includes(id), holder = PERSON_IDS.find((p) => Object.values(PEOPLE[p].deals).some((d) => d.prize.kind === 'crack' && d.prize.crack === id))!, heard = open || town.met.includes(holder)
          return <li key={id} className={open ? 'open' : ''}><b>{open ? '✓' : heard ? '…' : '?'}</b><span><b>{open || heard ? CRACK[id].name : 'Somebody knows something'}</b><small>{open ? CRACK[id].does : heard ? CRACK[id].heard : 'Ask around.'}</small></span></li>
        })}</ul>
        <p className="small">{INN.sashes}</p>
        {SASHES.map((way) => (
          <div key={way} className="tn-sash"><b>{way}</b>{town.party.map((her) => {
            const on = town.sashes[her] === way, own = sheetOf(her).way === way
            return <button key={her} disabled={own} aria-pressed={on} aria-label={`${name(her)} wears the ${way}’s sash`} onClick={() => act({ do: 'sash', way, her: on ? null : her })}><img src={faces[her]} alt="" /></button>
          })}</div>
        ))}
        <div>
          <button onClick={onClose}>Back down</button>
          {town.scandal >= 3 && <button onClick={() => { act({ do: 'wash-up' }); says(INN.washed) }}>{INN.wash}</button>}
          {town.scandal > 0 && <button className="main" disabled={!!townRefusal(town, { do: 'round' })} onClick={() => { act({ do: 'round' }); says(INN.rounded) }}>{INN.round}<small> · {price ? `${price} gold` : 'free'}</small></button>}
        </div>
      </div>
    </div>
  )
}

function ShopPaper({ town, act, onClose }: { town: Town; act(c: TownCommand): Town; onClose(): void }) {
  return (
    <div className="rf-end">
      <div role="dialog" aria-label={SHOP_TITLE.title} className="rd-paper tn-paper">
        <h2>{SHOP_TITLE.title}</h2>
        <p>{loud(SHOP_TITLE.text)}</p>
        <ul className="tn-tries tn-goods">{(Object.keys(GOODS) as GoodId[]).map((good) => {
          const why = townRefusal(town, { do: 'buy', good })
          return <li key={good}><span><b>{SHOP[good].name}</b><small>{SHOP[good].does}</small></span><button className="proper" disabled={!!why} onClick={() => act({ do: 'buy', good })}>{why === 'no-need' ? 'Yours' : `${priceOf(town, good)} gold`}</button></li>
        })}</ul>
        <div><button onClick={onClose}>Walk on</button></div>
      </div>
    </div>
  )
}
