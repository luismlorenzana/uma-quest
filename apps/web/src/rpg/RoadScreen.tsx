// Walking the Toll Road: a stick under the left thumb, one button on the right that says what it'll do, and whoever's with you
// talking over your shoulder.
import { useEffect, useMemo, useRef, useState } from 'react'
import { roadStep, STAND_INS, TOLL_ROAD, type FightId, type Opening, type Point, type Road, type SpotId } from '@quest/domain/battle'
import { useHost } from './contracts'
import { loud, still } from './Fight'
import { Buttons, Paper, Stick, useKeys } from './hands'
import type { Sounds } from './sound'
import { faceOf, heroineAtlas, HEROINE_HEIGHT } from './stage/figures'
import { RoadStage } from './stage/RoadStage'
import { Walk } from './walk'
import { CHEST, FIRE, NOTICED, PIE, REMARKS } from './words-road'

const DOES: Readonly<Record<SpotId, string>> = { pie: 'Pie?', chest: 'Open it', fire: 'Sit down' }

export interface RoadScreenProps {
  road: Road
  at: Point
  /** What's already been said on this walk, kept while fights come and go. */
  said: Set<string>
  /** They've just won at the gate, and it opens. */
  opening: boolean
  sounds: Sounds
  onRoad(road: Road): void
  onFight(fight: FightId, opening: Opening): void
  onCamp(): void
  onArrive(): void
}

export default function RoadScreen({ road, at, said, opening, sounds, onRoad, onFight, onCamp, onArrive }: RoadScreenProps) {
  const { name } = useHost(), five = road.party.length === 5
  const ground = useRef<HTMLDivElement>(null), stage = useRef<RoadStage | null>(null), bubble = useRef<HTMLDivElement>(null)
  const walk = useMemo(() => new Walk(road, at), []) // eslint-disable-line react-hooks/exhaustive-deps
  const stick = useRef<Point>({ x: 0, z: 0 }), dash = useRef(false), paused = useRef(false), now = useRef({ onFight, onArrive, onRoad })
  now.current = { onFight, onArrive, onRoad }
  const [near, setNear] = useState<SpotId | null>(null), [talk, setTalk] = useState<{ who: string; text: string } | null>(null), [line, setLine] = useState(''), [paper, setPaper] = useState<'pie' | 'fire' | null>(null)
  const talker = useRef<string | null>(null)
  const faces = useMemo(() => Object.fromEntries(STAND_INS.map((s) => [s.id, faceOf(heroineAtlas(s.way), HEROINE_HEIGHT(s.way))])) as Record<string, string>, [])
  const wayOf = (id: string) => STAND_INS.find((s) => s.id === id)!.way

  useEffect(() => { walk.road = road }, [walk, road])
  useEffect(() => { paused.current = !!paper }, [paper])
  useEffect(() => {
    const box = ground.current!, canvas = document.createElement('canvas')
    box.append(canvas)
    let s: RoadStage
    try { s = new RoadStage({ canvas, road, walk, still: still() }) } catch (e) { console.error(e); setLine('This device can’t draw the road. It needs WebGL.'); return () => canvas.remove() }
    stage.current = s
    if (import.meta.env.DEV) Object.assign(window, { questRoad: walk })
    let steps = walk.walked, over = false, quiet = 0
    const timers: number[] = []
    const speak = (who: string, text: string) => { talker.current = who; setTalk({ who, text }); clearTimeout(quiet); quiet = window.setTimeout(() => { talker.current = null; setTalk(null) }, 2200 + text.length * 48); timers.push(quiet) }
    s.onTick = (dt) => {
      if (over) return
      const happens = paused.current ? [] : walk.tick(dt, stick.current, dash.current)
      if (walk.walked - steps > 0.84) { steps = walk.walked; sounds.play('effect/step.dirt') }
      for (const r of REMARKS) {
        const key = `${r.when}:${r.at}`, { party } = walk.road
        if (walk.her.x < r.at || walk.her.x > r.at + 5 || said.has(key) || r.when !== (party.length === 5 ? 'five' : 'two')) continue
        said.add(key)
        const who = r.who === 'leader' ? party[0]! : party[1]!
        speak(who, r.says[wayOf(who)])
      }
      for (const h of happens) {
        if (h.kind === 'noticed') { sounds.play('effect/foe.sees-you'); setLine(NOTICED[h.fight === 'gate' ? 2 : 0]!); void s.spotted(h.fight); continue }
        over = true
        if (h.opening === 'behind') sounds.play('effect/you.surprise-her')
        setNear(null)
        void s.meets(h.fight).then(() => now.current.onFight(h.fight, h.opening))
      }
      setNear(walk.near())
      if (walk.her.x > TOLL_ROAD.end - 1) { over = true; now.current.onArrive() }
    }
    s.onFrame = () => {
      const p = talker.current && s.place(talker.current)
      if (p && bubble.current) bubble.current.style.transform = `translate(${p.x.toFixed(1)}px, ${p.head.toFixed(1)}px)`
    }
    const watch = new ResizeObserver(() => s.resize())
    watch.observe(box)
    s.start()
    sounds.music(five ? 'music/night' : 'music/road'); sounds.layers(2)
    if (opening) { sounds.play('effect/gate'); void s.gateRises() }
    return () => { over = true; timers.forEach(clearTimeout); clearTimeout(quiet); watch.disconnect(); s.dispose(); canvas.remove(); stage.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const doIt = () => {
    if (!near || paper) return
    if (near === 'chest') { onRoad(roadStep(road, { do: 'open-chest' })); sounds.play('effect/chest'); void stage.current?.opensChest(); setLine(CHEST) }
    else { stick.current = { x: 0, z: 0 }; sounds.play(near === 'fire' ? 'effect/camp' : 'ui/turn.pick'); if (near === 'fire') void stage.current?.sits(); setPaper(near) }
  }
  useKeys(stick, dash, doIt)

  const pie = (take: boolean) => { onRoad(roadStep(road, { do: take ? 'take-pie' : 'leave-pie' })); if (take) { stage.current?.takesPie(); sounds.play('effect/find') } setPaper(null); setLine(take ? PIE.took : PIE.left) }
  const others = STAND_INS.filter((s) => !road.party.includes(s.id))
  return (
    <div className="rf rd">
      <div ref={ground} className="rf-street" />
      <Stick onMove={(p) => { stick.current = p }} off={!!paper} />
      {line && <p className="rf-say" role="status">{loud(line)}</p>}
      <div ref={bubble} className="rf-at">{talk && <p className="rd-bubble"><b>{name(talk.who)}</b>{loud(talk.text)}</p>}</div>
      <p className="rd-purse" aria-label={`${road.gold} gold`}><b>{road.gold}</b> gold{road.pie === 'taken' && ' · a pie'}</p>
      {!paper && <Buttons dash={dash} does={near && DOES[near]} onDo={doIt} />}
      {paper === 'pie' && (
        <Paper title={PIE.title} says={road.party.map((id) => ({ id, text: PIE.votes[wayOf(id)] }))} faces={faces} name={name} text={PIE.text}>
          <button className="main" onClick={() => pie(true)}>{PIE.take}</button><button onClick={() => pie(false)}>{PIE.leave}</button>
        </Paper>
      )}
      {paper === 'fire' && (
        <Paper title={FIRE.title} says={others.map((s) => ({ id: s.id, text: FIRE.says[s.way] }))} faces={faces} name={name} text={FIRE.opens} after={FIRE.closes}>
          <button className="main" onClick={onCamp}>{FIRE.go}</button>
        </Paper>
      )}
    </div>
  )
}
