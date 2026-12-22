// The RPG's own screen, at /next/rpg: whose street it is, the first fight, then the Toll Road with its two, then the town by the
// bridge and the brewery under it. The boss follows (docs/rpg/definition.md, milestone 2).
import './rpg.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { boutOrder, CELLAR_MAPS, cellarOrder, cellarStep, fightOrder, PEOPLE, roadStep, STAND_INS, startRoad, startCellar, startTown, TOLL_ROAD, TOWN, townStep, vitalsAfter, type Below, type CellarFight, type Fight as FightState, type FightId, type HeroineId, type Opening, type Point, type QuestOrder, type Road, type Town } from '@quest/domain/battle'
import CellarScreen, { wayIn } from './CellarScreen'
import { useHost } from './contracts'
import { Corner } from './Corner'
import Fight from './Fight'
import { Mark } from './marks'
import RoadScreen from './RoadScreen'
import { createSounds } from './sound'
import { heroineAtlas, stillOf } from './stage/figures'
import TownScreen from './TownScreen'
import { DOOR, DOWN_AGAIN } from './words-cellar'
import { CRACK } from './words-town'

type Scene =
  | { at: 'choose' }
  | { at: 'street'; heroine: HeroineId; losses: number; seed: number }
  | { at: 'road'; from: Point; opening: boolean; key: number }
  | { at: 'fight'; fight: FightId; opening: Opening; key: number }
  | { at: 'town'; from: Point; key: number }
  | { at: 'bout'; her: HeroineId; losses: number; key: number }
  | { at: 'cellar'; from: Point; key: number; first?: string }
  | { at: 'cellar-fight'; fight: CellarFight; opening: Opening; key: number }
  | { at: 'door' }

const now = () => Date.now() & 0x7fffffff

export default function RpgScreen() {
  const host = useHost(), sounds = useRef<ReturnType<typeof createSounds> | null>(null)
  const [scene, setScene] = useState<Scene>({ at: 'choose' }), [road, setRoad] = useState<Road | null>(null), [town, setTown] = useState<Town | null>(null), [below, setBelow] = useState<Below | null>(null), [shut, setShut] = useState(false)
  const [quick, setQuick] = useState(false)
  const said = useRef(new Set<string>()), won = useRef(false), ended = useRef<FightState | null>(null), turning = useRef(false)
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
  const arrive = (r: Road) => go({ at: 'town', from: TOWN.start, key: now() }, () => setTown(startTown(r)))
  /** Down the hatch. Whoever's been up to town has had a night at the inn. */
  const down = (t: Town) => go({ at: 'cellar', from: below ? { x: 2.4, z: 0.2 } : CELLAR_MAPS[1].start, key: now(), ...(below && { first: DOWN_AGAIN }) }, () => { const fresh = startCellar(t); setBelow(below ? { town: t, cellar: { ...below.cellar, floor: 1, vitals: fresh.cellar.vitals } } : fresh) })
  const pick = (heroine: HeroineId) => {
    if (host.start === 'road') { sound(); return setOut(heroine) }
    if (host.start === 'gate') { sound(); said.current = new Set(); const r = roadStep(roadStep(startRoad(heroine, now()), { do: 'won', fight: 'hands' }), { do: 'sit-down' }); return go({ at: 'road', from: { x: 57, z: 0.6 }, opening: false, key: now() }, () => setRoad(r)) }
    if (host.start === 'cellar' || host.start === 'eel') {
      const deep = host.start === 'eel'
      said.current = new Set()
      const r = (['hands', 'gate'] as const).reduce<Road>((x, fight) => roadStep(fight === 'gate' ? roadStep(x, { do: 'sit-down' }) : x, { do: 'won', fight }), startRoad(heroine, now())), t: Town = { ...startTown(r), key: true, guest: true, cracks: ['clause'], bag: deep ? ['packed-lunch', 'garter'] : ['packed-lunch'], sashes: deep ? { 'stand-in-spellblade': 'warrior', 'stand-in-summoner': 'healer' } : {} }, b = startCellar(t)
      return go({ at: 'cellar', from: CELLAR_MAPS[deep ? 2 : 1].start, key: now() }, () => { setTown(t); setBelow(deep ? { ...b, cellar: { ...b.cellar, floor: 2, won: ['shift', 'nap'] } } : b) })
    }
    if (host.start === 'town') { said.current = new Set(); const r = [{ do: 'leave-pie' }, { do: 'open-chest' }, { do: 'won', fight: 'hands' }, { do: 'sit-down' }, { do: 'won', fight: 'gate' }] as const; return arrive(r.reduce<Road>(roadStep, startRoad(heroine, now()))) }
    street(heroine, 0)
  }
  const back = () => { sounds.current?.music('music/street'); go({ at: 'choose' }, () => { setRoad(null); setTown(null); setBelow(null) }) }
  /** Out of the bout, one way or the other, and back beside the porter. */
  const toPorter = (won: boolean) => { const { x, z } = PEOPLE.porter.at; go({ at: 'town', from: { x: x + 1.1, z: z + 1 }, key: now() }, () => { if (scene.at === 'bout') setTown((t) => t && townStep(t, { do: 'bout', her: scene.her, won })) }) }
  const fighting = scene.at === 'street' || scene.at === 'fight' || scene.at === 'bout' || scene.at === 'cellar-fight'

  const order: QuestOrder | null = useMemo(() => {
    if (scene.at === 'street') return { party: [scene.heroine], bonds: [], encounter: scene.losses ? 'first.aldenmark.again' : 'first.aldenmark', seed: scene.seed }
    if (scene.at === 'bout') return town && boutOrder(town, scene.her)
    if (scene.at === 'cellar-fight') return below && cellarOrder(below, scene.fight, scene.opening)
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
          onArrive={() => { sound().music('music/street'); arrive(road) }} />
      )}
      {scene.at === 'fight' && road && order && (
        <Fight key={`fight-${scene.key}`} order={order} script={scene.fight} place={{ kind: 'road', x: TOLL_ROAD.fights[scene.fight].x, night: road.party.length === 5, road }} losses={road.losses[scene.fight] ?? 0} sounds={sound()} quick={quick}
          onEnd={(r) => { won.current = r.won; host.report(r) }}
          onAgain={() => go({ ...scene, key: now() }, () => setRoad(roadStep(road, { do: 'lost', fight: scene.fight })))}
          onDone={() => { const f = TOLL_ROAD.fights[scene.fight], gate = scene.fight === 'gate'; if (gate) sound().play('effect/coin'); go({ at: 'road', from: { x: gate ? f.bars - 2 : f.x + 0.8, z: 0.4 }, opening: gate, key: now() }, () => setRoad(roadStep(road, { do: 'won', fight: scene.fight }))) }} />
      )}
      {scene.at === 'town' && town && (
        <TownScreen key={scene.key} town={town} at={scene.from} said={said.current} onTown={setTown} onCellar={() => down(town)}
          onBout={(her) => go({ at: 'bout', her, losses: 0, key: now() })} />
      )}
      {scene.at === 'bout' && town && order && (
        <Fight key={`bout-${scene.key}`} order={order} script="bout" place={{ kind: 'town' }} losses={scene.losses} sounds={sound()} quick={quick}
          onEnd={(r) => { won.current = r.won; host.report(r) }} onDone={() => toPorter(true)}
          onAgain={() => go({ ...scene, losses: scene.losses + 1, key: now() }, () => setTown((t) => t && townStep(t, { do: 'bout', her: scene.her, won: false })))} />
      )}
      {scene.at === 'cellar' && below && (
        <CellarScreen key={scene.key} below={below} at={scene.from} said={said.current} {...(scene.first && { first: scene.first })} onBelow={setBelow}
          onFight={(fight, opening) => go({ at: 'cellar-fight', fight, opening, key: now() })}
          onFloor={(floor, up) => go({ at: 'cellar', from: wayIn(floor, up), key: now() }, () => setBelow(cellarStep(below, { do: 'go', floor })))}
          onTown={() => go({ at: 'town', from: { x: TOWN.cellar.x, z: -0.8 }, key: now() }, () => setTown(below.town))} onDoor={() => go({ at: 'door' })} />
      )}
      {scene.at === 'cellar-fight' && below && order && (
        <Fight key={`cellar-${scene.key}`} order={order} script={scene.fight} place={{ kind: 'cellar', x: CELLAR_MAPS[below.cellar.floor].posts[scene.fight]!.x, cellar: below.cellar }} losses={below.cellar.losses[scene.fight] ?? 0} sounds={sound()} quick={quick}
          onEnd={(r, f) => { ended.current = f; host.report(r) }}
          onAgain={() => go({ ...scene, key: now() }, () => setBelow(cellarStep(below, { do: 'lost', fight: scene.fight })))}
          onDone={() => { const post = CELLAR_MAPS[below.cellar.floor].posts[scene.fight]!; go({ at: 'cellar', from: { x: post.x + 0.6, z: post.z }, key: now() }, () => setBelow(cellarStep(below, { do: 'won', fight: scene.fight, vitals: ended.current ? vitalsAfter(ended.current) : below.cellar.vitals }))) }} />
      )}
      {scene.at === 'door' && below && (
        <div className="rpg-choose rpg-below">
          <h1>{DOOR.title}</h1><p>{DOOR.text}</p>
          <p><b>{below.town.cracks.length}</b> of 3 cracks open{below.town.cracks.length ? `: ${below.town.cracks.map((c) => CRACK[c].name).join(', ')}` : ''}. <b>{below.town.gold}</b> gold.</p>
          <button className="rpg-again" onClick={back}>{DOOR.again}</button>
        </div>
      )}
      <div className={`rpg-curtain ${shut ? 'shut' : ''}`} aria-hidden />
      <Corner sounds={sound} quick={quick} onLeave={scene.at === 'choose' || scene.at === 'door' ? undefined : scene.at === 'bout' ? () => toPorter(false) : back} onQuick={fighting ? () => setQuick(!quick) : undefined} />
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
