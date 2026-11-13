// The world map (Q22; the spec's SP1–SP3, SP71): a screen, not a walked field. The disc: the Hub in the middle, the five
// regions as wedges clockwise from the top, five zones a region in rings outward, each tinted by its biome with its town
// and two dungeons marked. Tap a zone for its sheet: its three places, each with its level, biome and weapon kind, what's
// waiting there, and Travel for a built place one tap away (reached, or linked to a reached place; the Hub counts as
// reached). The party picker at the top right shows where each party stands and goes there. Recruit (Q85) lists everyone
// in the cast not on the roster; each town shows how many wait there, and its zone sheet who.
import {
  activeParty, candidates, canTravelTo, chapterState, isBuilt, isTravellable, placeById, placeName, REGIONS, STAND_IN_CHAPTER, waitingAt, waitsAt,
  withPartyAt, ZONE_BIOMES, zonePlaces, type Biome, type CastEntry, type Place, type Region, type Save,
} from '@quest/domain'
import { Button, Sheet } from '@luismlorenzana/uma-kit/ui'
import { TurnedStage, type StageLayout } from '@luismlorenzana/uma-stage'
import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { loadOutfitStats } from '../master/outfits'
import { Bust } from '../roster/Bust'
import { useNames } from '../roster/names'
import { changeSave, useGame } from '../save/game'
import { castOf, loadStoryPack, useStoryPack } from '../story/pack'
import { RecruitPanel } from './RecruitPanel'
import { discLayout, sectorMiddle, sectorPath, sectorPips, zoneAt } from './disc'
import { routeOf, standsAt } from './where'

/** Each biome's tint on the disc. */
export const BIOME_TINT: Readonly<Record<Biome, string>> = {
  forest: '#2f6b3a', meadow: '#7fae4c', ruins: '#9a8f7a', marsh: '#4f6b52', coast: '#3f8fb0', cavern: '#5a5560',
  highlands: '#8c7a4f', snowfield: '#c9d6de', desert: '#d2b071', volcano: '#8a3b2c', sky: '#8fb8e0',
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const KIND_WORD: Record<string, string> = {
  greatsword: 'greatsword', axe: 'axe', katana: 'katana', bow: 'bow', lance: 'lance',
  'tome-fire': 'fire tome', 'tome-ice': 'ice tome', 'tome-lightning': 'lightning tome', 'tome-dark': 'dark tome', 'tome-light': 'light tome',
}

export default function WorldMap() {
  const save = useGame((g) => g.save)
  if (!save) return <div className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Loading</div>
  // A save with no party yet (a new game, Q64) starts at the title.
  if (!save.parties.length) return <Navigate to="/" replace />
  return <TurnedStage>{(layout) => <MapView layout={layout} />}</TurnedStage>
}

type Open = { kind: 'hub' } | { kind: 'zone'; region: Region; band: number } | null

function MapView({ layout }: { layout: StageLayout }) {
  const navigate = useNavigate()
  const save = useGame((g) => g.save)!
  const [open, setOpen] = useState<Open>(null)
  const [recruiting, setRecruiting] = useState<{ focus: number | null } | null>(null)
  useEffect(() => { void loadStoryPack(); void loadOutfitStats() }, [])
  const cast = castOf(useStoryPack())
  const waiting = useMemo(() => candidates(save, cast), [save, cast])
  const counts = useMemo(() => waitingAt(save, cast), [save, cast])
  const names = useNames(waiting.map((e) => e.outfitId))
  const waitingHere = (id: string) => waiting.filter((e) => waitsAt(e) === id)
  const inset = layout.insets
  const w = layout.width, h = layout.height
  const disc = useMemo(() => discLayout(w - inset.left - inset.right, h - inset.top - inset.bottom, 12), [w, h, inset.left, inset.right, inset.top, inset.bottom])
  const reached = save.story.places
  const party = activeParty(save)
  const standing = party?.run?.dungeonId ?? party?.at ?? 'warrior-1'
  const standPlace = placeById(standing)
  const tap = (ev: React.PointerEvent<SVGSVGElement>) => {
    const box = ev.currentTarget.getBoundingClientRect()
    // The stage may be turned: map the tap back into the stage's own px through the SVG's screen matrix.
    const m = ev.currentTarget.getScreenCTM()
    const pt = m ? new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse()) : { x: ev.clientX - box.left, y: ev.clientY - box.top }
    const hit = zoneAt(disc, pt.x, pt.y)
    if (hit) setOpen(hit)
  }
  const travel = async (p: Place) => {
    if (!party) return
    // A party with a run open still stands in its run (SP36): the town is reached, the party isn't moved.
    if (p.kind === 'town') {
      await changeSave((s) => (party.run ? (s.story.places.includes(p.id) ? s : { ...s, story: { ...s.story, places: [...s.story.places, p.id] } }) : withPartyAt(s, party.id, p.id)))
      void navigate(`/town/${p.id}`)
    }
    else void navigate(`/dungeon/${p.id}`)
  }
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: 'radial-gradient(ellipse at 25% 50%, #2c4a33, #1b2b24 60%, #121c18)' }} data-testid="world-map">
      <svg className="absolute" style={{ left: inset.left, top: inset.top }} width={w - inset.left - inset.right} height={h - inset.top - inset.bottom}
        onPointerUp={tap} role="img" aria-label="The world map: the Hub and five regions of five zones">
        {REGIONS.map((region) => [1, 2, 3, 4, 5].map((band) => {
          const z = zonePlaces(region, band)
          const travellable = isTravellable(z.town.id, reached) || isTravellable(z.a.id, reached) || isTravellable(z.b.id, reached)
          const built = isBuilt(z.town.id) || isBuilt(z.a.id) || isBuilt(z.b.id)
          const isReached = [z.town.id, z.a.id, z.b.id].some((id) => reached.includes(id))
          const m = sectorMiddle(disc, region, band), pips = sectorPips(disc, region, band)
          const small = band > 1
          return (
            <g key={`${region}-${band}`} data-testid={`zone-${region}-${band}`} opacity={built && travellable ? 1 : travellable ? 0.62 : 0.32}>
              <path d={sectorPath(disc, region, band)} fill={BIOME_TINT[ZONE_BIOMES[region][band - 1]!]} stroke={isReached ? '#f2d58a' : '#0e1712'} strokeWidth={isReached ? 2 : 1} />
              <circle cx={m.x} cy={m.y} r={small ? 3.5 : 7} fill={isBuilt(z.town.id) ? '#f2d58a' : '#e9eef4'} stroke="#0e1712" strokeWidth="1" />
              {(counts.get(z.town.id) ?? 0) > 0 && (
                <g pointerEvents="none" data-testid={`waiting-${z.town.id}`}>
                  <circle cx={m.x + 14} cy={m.y + 1} r={small ? 6 : 8} fill="#ffffff" stroke="#0e1712" strokeWidth="1" />
                  <text x={m.x + 14} y={m.y + 4} textAnchor="middle" fontSize={small ? 7 : 9} fontWeight="700" fill="#1b1406">{counts.get(z.town.id)}</text>
                </g>
              )}
              {pips.map((p, i) => {
                const d = i === 0 ? z.a : z.b
                const claimed = save.dungeons[d.id]?.claimedBy
                return (
                  <g key={d.id}>
                    <circle cx={p.x} cy={p.y} r={small ? 2.2 : 4.5} fill={isBuilt(d.id) ? '#9fd6a6' : '#cfd6dc'} stroke="#0e1712" strokeWidth="0.8" />
                    {claimed && <path d={`M${p.x},${p.y - 5} l0,-9 l7,3 l-7,3`} fill="#e0645c" stroke="#5a1a16" strokeWidth="0.6" />}
                  </g>
                )
              })}
            </g>
          )
        }))}
        <circle cx={disc.cx} cy={disc.cy} r={disc.radii[0]} fill="#d6a23e" stroke="#2b2312" strokeWidth="2" data-testid="zone-hub" />
        <text x={disc.cx} y={disc.cy + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#1b1406">Hub</text>
        {(counts.get('hub') ?? 0) > 0 && (() => {
          const r = disc.radii[0] ?? 40
          return (
            <g pointerEvents="none" data-testid="waiting-hub">
              <circle cx={disc.cx + r - 4} cy={disc.cy - r + 6} r="8" fill="#ffffff" stroke="#0e1712" strokeWidth="1" />
              <text x={disc.cx + r - 4} y={disc.cy - r + 9} textAnchor="middle" fontSize="9" fontWeight="700" fill="#1b1406">{counts.get('hub')}</text>
            </g>
          )
        })()}
        {standPlace && (() => {
          const spot = standPlace.kind === 'hub' || !standPlace.region ? { x: disc.cx, y: disc.cy - 14 }
            : standPlace.kind === 'town' ? sectorMiddle(disc, standPlace.region, standPlace.band)
              : sectorPips(disc, standPlace.region, standPlace.band)[standPlace.id.endsWith('a') ? 0 : 1]
          return <g pointerEvents="none" data-testid="party-marker"><circle cx={spot.x} cy={spot.y - 12} r="7" fill="#5b8def" stroke="#fff" strokeWidth="1.5" /><text x={spot.x} y={spot.y - 9} textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">{party?.id}</text></g>
        })()}
      </svg>

      <div className="absolute flex flex-col items-end gap-2" style={{ right: inset.right + 12, top: inset.top + 10 }}>
        <div className="flex gap-2">
          <p className="font-display self-center text-lg font-bold text-white">World map</p>
          <button type="button" onClick={() => void navigate('/')} className="min-h-11 rounded-full bg-black/45 px-4 text-sm font-bold text-white">Title</button>
        </div>
        {/* The party picker (SP71): each party and where it stands; one tap makes it the active one and goes there. */}
        <div className="flex flex-col items-end gap-1.5" data-testid="party-picker">
          {save.parties.map((p) => (
            <button key={p.id} type="button" onClick={() => void (async () => {
              if (save.active !== p.id) await changeSave((s) => ({ ...s, active: p.id }))
              void navigate(routeOf(useGame.getState().save ?? save, p.id))
            })()} className={`flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold ${save.active === p.id ? 'bg-accent text-accent-ink' : 'bg-black/45 text-white'}`}>
              <span className="font-bold">{p.id}</span><span className="opacity-85">{standsAt(save, p.id)}</span>
            </button>
          ))}
        </div>
        {waiting.length > 0 && (
          <button type="button" onClick={() => setRecruiting({ focus: null })} data-testid="recruit-button"
            className="flex min-h-11 items-center gap-2 rounded-full bg-white/15 px-4 text-sm font-semibold text-white">Recruit · {waiting.length}</button>
        )}
        <p className="max-w-56 text-right text-xs text-white/70">Tap a zone. Band 1 opens as it's built; bands 2–5 later.</p>
      </div>

      <Sheet open={open !== null} onClose={() => setOpen(null)} title={open?.kind === 'zone' ? `${cap(open.region)} · zone ${open.band}` : 'The Hub'}>
        {open?.kind === 'hub' && <ZoneRow save={save} place={placeById('hub')!} onTravel={travel} waiting={waitingHere('hub')} names={names} onWaiting={(id) => { setOpen(null); setRecruiting({ focus: id }) }} />}
        {open?.kind === 'zone' && (() => {
          const z = zonePlaces(open.region, open.band)
          return (
            <div className="flex flex-col gap-2 pb-2">
              <p className="text-sm text-ink-soft">{cap(ZONE_BIOMES[open.region][open.band - 1]!)} · band {open.band}</p>
              {[z.town, z.a, z.b].map((p) => <ZoneRow key={p.id} save={save} place={p} onTravel={travel} waiting={waitingHere(p.id)} names={names}
                onWaiting={(id) => { setOpen(null); setRecruiting({ focus: id }) }} />)}
              <div className="flex justify-between gap-2">
                <Button variant="secondary" size="sm" disabled={open.band === 1} onClick={() => setOpen({ ...open, band: open.band - 1 })}>‹ Zone {open.band - 1 || ''}</Button>
                <Button variant="secondary" size="sm" disabled={open.band === 5} onClick={() => setOpen({ ...open, band: open.band + 1 })}>Zone {open.band === 5 ? '' : open.band + 1} ›</Button>
              </div>
            </div>
          )
        })()}
      </Sheet>

      {recruiting && <RecruitPanel save={save} cast={cast} focus={recruiting.focus} insets={inset} onClose={() => setRecruiting(null)} />}
    </div>
  )
}

/** One place on a zone's sheet: its name and facts, what's waiting there, and what the active party can do. */
function ZoneRow({ save, place, onTravel, waiting = [], names = {}, onWaiting }: {
  save: Save; place: Place; onTravel: (p: Place) => void
  /** Who waits here to be recruited (Q85), and opening her card. */
  waiting?: CastEntry[]; names?: Record<number, string>; onWaiting?: (outfitId: number) => void
}) {
  const navigate = useNavigate()
  const party = activeParty(save)
  const run = party?.run ?? null
  const reached = save.story.places
  const facts = place.kind === 'dungeon' ? `Lv ${place.level} · ${place.biome} · ${KIND_WORD[place.weapon!] ?? place.weapon}` : place.kind === 'hub' ? 'The lodge and the register board' : 'Town'
  const notes: string[] = []
  if (run?.dungeonId === place.id) notes.push(`${party!.id}'s run · floor ${run.waystone}`)
  if (place.id === 'warrior-1a' && chapterState(STAND_IN_CHAPTER, save.story) === 'open' && !save.story.flags.includes(STAND_IN_CHAPTER.bossFlag)) notes.push(STAND_IN_CHAPTER.title)
  const claimed = save.dungeons[place.id]?.claimedBy
  if (claimed) notes.push(`Claimed by ${claimed}`)
  const here = !run && party?.at === place.id
  let action: React.ReactNode
  if (!isBuilt(place.id)) action = <span className="text-xs text-ink-soft">Not open yet</span>
  else if (!canTravelTo(place.id, reached)) action = <span className="text-xs text-ink-soft">Too far</span>
  else if (place.kind === 'dungeon' && run && run.dungeonId !== place.id) action = (
    <span className="flex flex-col items-end gap-1 text-right text-xs text-ink-soft">Run open in {placeName(run.dungeonId)}
      <Button size="sm" onClick={() => void navigate(`/dungeon/${run.dungeonId}`)}>Continue it</Button></span>)
  else if (run?.dungeonId === place.id) action = <Button size="sm" onClick={() => void navigate(`/dungeon/${place.id}`)}>Continue</Button>
  else action = <Button size="sm" onClick={() => onTravel(place)}>{here ? 'Enter' : 'Travel'}</Button>
  return (
    <div className="flex flex-col gap-1.5 rounded-md bg-sunken px-3 py-2" data-testid={`place-${place.id}`}>
      <div className="flex min-h-10 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{placeName(place.id)}</p>
          <p className="truncate text-xs text-ink-soft">{facts}{notes.length ? ` · ${notes.join(' · ')}` : ''}</p>
        </div>
        {action}
      </div>
      {waiting.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5" data-testid={`waiting-strip-${place.id}`}>
          <span className="shrink-0 text-xs text-ink-soft">Waiting {waiting.length}:</span>
          {waiting.map((e) => (
            <button key={e.outfitId} type="button" className="shrink-0" aria-label={`Recruit ${e.name ?? names[e.outfitId] ?? 'her'}`} onClick={() => onWaiting?.(e.outfitId)}>
              <Bust id={e.outfitId} way={e.way} size={30} initial={(e.name ?? names[e.outfitId] ?? '?').slice(0, 1)} />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
