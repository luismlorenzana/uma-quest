// The world map (Q12, R15, CM24): a screen, not a walked field. The slice's corner of it: the Warrior region's inner town
// and its forest. Tap a place you've reached, or one next to a place you've reached, to travel there. The forest shows the
// active party's open run and the chapter waiting there.
import { activeParty, chapterState, FOREST_DUNGEON, HOME_TOWN, STAND_IN_CHAPTER } from '@quest/domain'
import { useNavigate } from 'react-router'
import { useGame } from '../save/game'
import { TurnedStage } from '../stage/TurnedStage'
import type { StageLayout } from '../stage/turn'

/** The places of the slice, where they sit on the map (0–1 of its width and height), and the roads between them. */
export const PLACES = [
  { id: HOME_TOWN, name: 'Warrior town', kind: 'town', x: 0.3, y: 0.58, to: '/town' },
  { id: FOREST_DUNGEON.id, name: `${FOREST_DUNGEON.name} · Lv ${FOREST_DUNGEON.level}`, kind: 'dungeon', x: 0.72, y: 0.38, to: '/dungeon' },
] as const
export const ROADS: readonly [string, string][] = [[HOME_TOWN, FOREST_DUNGEON.id]]

/** Whether a place can be travelled to: reached, or next to a reached place (CM24). */
export function canTravel(id: string, reached: readonly string[]): boolean {
  return reached.includes(id) || ROADS.some(([a, b]) => (a === id && reached.includes(b)) || (b === id && reached.includes(a)))
}

export default function WorldMap() {
  const save = useGame((g) => g.save)
  if (!save) return <div className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Loading</div>
  return <TurnedStage>{(layout) => <MapView layout={layout} />}</TurnedStage>
}

function MapView({ layout }: { layout: StageLayout }) {
  const navigate = useNavigate()
  const save = useGame((g) => g.save)!
  const inset = layout.insets
  const reached = save.story.places
  const waiting = chapterState(STAND_IN_CHAPTER, save.story) === 'open' && !save.story.flags.includes(STAND_IN_CHAPTER.bossFlag)
  const run = activeParty(save)?.run ?? null
  const w = layout.width, h = layout.height
  const at = (p: (typeof PLACES)[number]) => ({ x: p.x * w, y: p.y * h })
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: 'radial-gradient(ellipse at 40% 60%, #4f7a45, #2c4a33 55%, #1b2b24)' }} data-testid="world-map">
      <svg className="pointer-events-none absolute inset-0" width={w} height={h} aria-hidden>
        <ellipse cx={w * 0.74} cy={h * 0.36} rx={w * 0.17} ry={h * 0.2} fill="#24452c" opacity="0.9" />
        {ROADS.map(([a, b]) => {
          const pa = at(PLACES.find((p) => p.id === a)!), pb = at(PLACES.find((p) => p.id === b)!)
          return <path key={`${a}-${b}`} d={`M${pa.x},${pa.y} Q${(pa.x + pb.x) / 2},${pa.y} ${pb.x},${pb.y}`} stroke="#d9c79a" strokeWidth="5" strokeDasharray="10 8" fill="none" opacity="0.8" />
        })}
      </svg>
      <p className="font-display absolute text-lg font-bold text-white" style={{ left: inset.left + 64, top: inset.top + 16 }}>World map</p>
      <button type="button" onClick={() => void navigate('/')} className="absolute min-h-11 rounded-full bg-black/45 px-4 text-sm font-bold text-white"
        style={{ right: inset.right + 12, top: inset.top + 10 }}>Home</button>
      {PLACES.map((p) => {
        const open = canTravel(p.id, reached)
        const forest = p.id === FOREST_DUNGEON.id
        const note = forest && run?.dungeonId === p.id ? `Run · floor ${run.waystone}` : forest && waiting ? STAND_IN_CHAPTER.title : !reached.includes(p.id) ? 'New' : null
        const { x, y } = at(p)
        return (
          <button key={p.id} type="button" disabled={!open} onClick={() => void navigate(p.to)} data-testid={`place-${p.id}`}
            className="absolute flex min-h-11 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-lg bg-black/55 px-4 py-2 text-white shadow-2 disabled:opacity-40"
            style={{ left: x, top: y }}>
            <span className={`flex size-9 items-center justify-center rounded-full text-lg ${p.kind === 'town' ? 'bg-accent text-accent-ink' : 'bg-emerald-700'}`} aria-hidden>{p.kind === 'town' ? '⌂' : '♣'}</span>
            <span className="text-sm font-bold">{p.name}</span>
            {note && <span className="text-xs text-white/75">{note}</span>}
          </button>
        )
      })}
    </div>
  )
}
