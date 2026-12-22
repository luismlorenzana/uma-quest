// The RPG's own screen, at /next/rpg: whose street it is, the first fight, then the Toll Road with its two. The town, the cellar
// and the boss follow (docs/rpg/definition.md, milestone 2).
import './rpg.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { fightOrder, roadStep, STAND_INS, startRoad, TOLL_ROAD, type BattleOrder, type FightId, type HeroineId, type Opening, type Point, type Road } from '@quest/domain/battle'
import { useHost } from './contracts'
import Fight from './Fight'
import { Mark } from './marks'
import RoadScreen from './RoadScreen'
import { createSounds } from './sound'
import { heroineAtlas, stillOf } from './stage/figures'
import { ARRIVED } from './words-road'

type Scene =
  | { at: 'choose' }
  | { at: 'street'; heroine: HeroineId; losses: number; seed: number }
  | { at: 'road'; from: Point; opening: boolean; key: number }
  | { at: 'fight'; fight: FightId; opening: Opening; key: number }
  | { at: 'arrived' }

const now = () => Date.now() & 0x7fffffff

export default function RpgScreen() {
  const host = useHost(), sounds = useRef<ReturnType<typeof createSounds> | null>(null)
  const [scene, setScene] = useState<Scene>({ at: 'choose' }), [road, setRoad] = useState<Road | null>(null), [shut, setShut] = useState(false)
  const [quick, setQuick] = useState(false), [muted, setMuted] = useState(false)
  const said = useRef(new Set<string>()), won = useRef(false), turning = useRef(false)
  // Made on the first tap: phones allow sound only then.
  const sound = () => (sounds.current ??= createSounds())
  useEffect(() => () => { sounds.current?.close(); sounds.current = null }, [])

  /** The curtain falls, the next scene is built behind it, and it lifts. */
  const go = (next: Scene, more?: () => void) => {
    if (turning.current) return
    turning.current = true
    setShut(true)
    setTimeout(() => { more?.(); setScene(next); setTimeout(() => { setShut(false); turning.current = false }, 420) }, 300)
  }
  const street = (heroine: HeroineId, losses: number) => { won.current = false; sound().music(undefined); go({ at: 'street', heroine, losses, seed: now() + losses }) }
  const setOut = (heroine: HeroineId) => { said.current = new Set(); go({ at: 'road', from: TOLL_ROAD.start, opening: false, key: now() }, () => setRoad(startRoad(heroine, now()))) }
  const pick = (heroine: HeroineId) => {
    if (host.start === 'road') { sound(); return setOut(heroine) }
    if (host.start === 'gate') { sound(); said.current = new Set(); const r = roadStep(roadStep(startRoad(heroine, now()), { do: 'won', fight: 'hands' }), { do: 'sit-down' }); return go({ at: 'road', from: { x: 57, z: 0.6 }, opening: false, key: now() }, () => setRoad(r)) }
    street(heroine, 0)
  }
  const back = () => { sounds.current?.music('music/street'); go({ at: 'choose' }, () => setRoad(null)) }
  const fighting = scene.at === 'street' || scene.at === 'fight'

  const order: BattleOrder | null = useMemo(() => {
    if (scene.at === 'street') return { party: [scene.heroine], bonds: [], encounter: scene.losses ? 'first.aldenmark.again' : 'first.aldenmark', seed: scene.seed }
    return scene.at === 'fight' && road ? fightOrder(road, scene.fight, scene.opening) : null
  }, [scene]) // eslint-disable-line react-hooks/exhaustive-deps -- a fight is made once, from the road as it was

  return (
    <div className="rpg">
      {scene.at === 'choose' && <Choose onPick={pick} />}
      {scene.at === 'street' && order && (
        <Fight key={`street-${scene.seed}`} order={order} script="street" place={{ kind: 'street' }} losses={scene.losses} sounds={sound()} quick={quick}
          onEnd={(r) => { won.current = r.won; host.report(r) }} onAgain={() => street(scene.heroine, scene.losses + 1)} onDone={() => setOut(scene.heroine)} />
      )}
      {scene.at === 'road' && road && (
        <RoadScreen key={scene.key} road={road} at={scene.from} said={said.current} opening={scene.opening} sounds={sound()} onRoad={setRoad}
          onFight={(fight, opening) => go({ at: 'fight', fight, opening, key: now() })}
          onCamp={() => go({ at: 'road', from: { x: 57, z: 0.6 }, opening: false, key: now() }, () => setRoad(roadStep(road, { do: 'sit-down' })))}
          onArrive={() => { sound().music('music/street'); go({ at: 'arrived' }) }} />
      )}
      {scene.at === 'fight' && road && order && (
        <Fight key={`fight-${scene.key}`} order={order} script={scene.fight} place={{ kind: 'road', x: TOLL_ROAD.fights[scene.fight].x, night: road.party.length === 5, road }} losses={road.losses[scene.fight] ?? 0} sounds={sound()} quick={quick}
          onEnd={(r) => { won.current = r.won; host.report(r) }}
          onAgain={() => go({ ...scene, key: now() }, () => setRoad(roadStep(road, { do: 'lost', fight: scene.fight })))}
          onDone={() => { const f = TOLL_ROAD.fights[scene.fight], gate = scene.fight === 'gate'; if (gate) sound().play('effect/coin'); go({ at: 'road', from: { x: gate ? f.bars - 2 : f.x + 0.8, z: 0.4 }, opening: gate, key: now() }, () => setRoad(roadStep(road, { do: 'won', fight: scene.fight }))) }} />
      )}
      {scene.at === 'arrived' && (
        <div className="rpg-choose"><h1>{ARRIVED.title}</h1><p>{ARRIVED.text}</p>{road && <p><b>{road.gold}</b> gold.</p>}<button className="rpg-again" onClick={back}>{ARRIVED.again}</button></div>
      )}
      <div className={`rpg-curtain ${shut ? 'shut' : ''}`} aria-hidden />
      <div className="rpg-corner">
        {scene.at !== 'choose' && scene.at !== 'arrived' && <button aria-label="Leave" onClick={back}>✕</button>}
        <span />
        <button aria-pressed={muted} aria-label="Mute" onClick={() => { sound().mute(!muted); setMuted(!muted) }}>{muted ? '♪̸' : '♪'}</button>
        {fighting && <button aria-pressed={quick} aria-label="Twice the speed" onClick={() => setQuick(!quick)}>2×</button>}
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
