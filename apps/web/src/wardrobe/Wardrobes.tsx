import { TurnedStage } from '@luismlorenzana/uma-stage'
import { FullFramePortrait } from '@luismlorenzana/uma-stage-dialogue/dialogue'
import { QUEST_OUTFITS, questOutfit, type QuestOutfit } from '@quest/domain/quest-art'
import { WARDROBE_BOARDS, type WardrobeActor, type WardrobeBoard, type WardrobeIndex } from '@quest/domain/quest-wardrobe'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { CHARACTER_ART_URL } from '../app/characterArt'
import { CONTENT } from '../content/client'
import { readWardrobes, visibleWardrobes, wardrobeFrame } from './catalog'

const BOARD_NAMES: Record<WardrobeBoard, string> = { uma: 'Uma Musume', gen: 'General', hsr: 'Star Rail', wuwa: 'Wuthering Waves', zzz: 'Zenless Zone Zero' }
const OUTFIT_NAMES: Record<QuestOutfit, string> = {
  spring: 'Spring', summer: 'Summer', fall: 'Fall', winter: 'Winter', sleepwear: 'Pajamas', swimwear: 'Swimwear',
  'work-outfit': 'Mining Work', 'night-ball': 'Night Ball', 'knight-armor': 'Knight Armor', 'knight-armor-arcane-wings': 'Knight Awakened',
}
const control = 'min-h-11 min-w-0 rounded-md border border-hairline bg-panel px-3 text-sm'
const readFrame = (file: ReturnType<typeof wardrobeFrame>) => CONTENT.pack(file.path, file)

function WardrobeLook({ actor, outfit, onOutfit }: { actor: WardrobeActor; outfit: QuestOutfit; onOutfit: (key: QuestOutfit) => void }) {
  const art = actor.looks[outfit]
  const choices = useMemo(() => [{ kind: 'outfit-neutral' as const, frame: wardrobeFrame(art) }], [art])
  const label = actor.name + ' · ' + OUTFIT_NAMES[outfit]
  return <section className="flex min-h-0 min-w-0 flex-col gap-2" aria-label={actor.name + ' wardrobe'}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="min-w-0 font-display text-lg font-semibold">{actor.name}</h2>
      <select aria-label="Outfit" className={control} value={outfit} onChange={event => {
        const key = event.currentTarget.value
        if (questOutfit(key)) onOutfit(key)
      }}>
        {QUEST_OUTFITS.map(key => <option key={key} value={key}>{OUTFIT_NAMES[key]}</option>)}
      </select>
    </div>
    <FullFramePortrait identity={art.sha256} label={label} choices={choices} read={readFrame}
      className="grid min-h-0 flex-1 place-items-center overflow-hidden rounded-md bg-sunken"
      fallback={<span className="text-sm text-ink-soft">{OUTFIT_NAMES[outfit]}</span>} />
  </section>
}

export function WardrobeGallery({ catalog }: { catalog: WardrobeIndex }) {
  const [board, setBoard] = useState<WardrobeBoard | ''>('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState('')
  const [outfit, setOutfit] = useState<QuestOutfit>('spring')
  const actors = visibleWardrobes(catalog.actors, board, search)
  const actor = actors.find(row => row.id === selected) ?? actors[0]
  return <div className="grid min-h-0 flex-1 grid-cols-[minmax(12rem,2fr)_minmax(0,3fr)] gap-3">
    <section className="flex min-h-0 min-w-0 flex-col gap-2" aria-label="Wardrobe list">
      <div className="grid grid-cols-2 gap-2">
        <input className={control} type="search" aria-label="Find a wardrobe" placeholder="Find" value={search}
          onChange={event => setSearch(event.currentTarget.value)} />
        <select className={control} aria-label="Franchise" value={board} onChange={event => {
          const value = event.currentTarget.value
          setBoard(WARDROBE_BOARDS.find(key => key === value) ?? '')
        }}>
          <option value="">All franchises</option>
          {WARDROBE_BOARDS.map(key => <option key={key} value={key}>{BOARD_NAMES[key]}</option>)}
        </select>
      </div>
      <p aria-live="polite" className="text-sm text-ink-soft">{actors.length} of {catalog.actors.length} wardrobes</p>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {actors.map(row => <li key={row.id} className="border-b border-hairline">
          <button type="button" className="min-h-11 w-full px-3 text-left text-sm aria-pressed:bg-accent-wash"
            aria-pressed={row.id === actor?.id} onClick={() => setSelected(row.id)}>{row.name}</button>
        </li>)}
      </ul>
    </section>
    {actor ? <WardrobeLook actor={actor} outfit={outfit} onOutfit={setOutfit} /> : <p className="text-ink-soft">No matches</p>}
  </div>
}

export function WardrobeContent() {
  const [attempt, retry] = useState(0)
  const [catalog, setCatalog] = useState<WardrobeIndex>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    void readWardrobes().then(index => { if (active) setCatalog(index) }, () => { if (active) setFailed(true) })
    return () => { active = false }
  }, [attempt])
  return catalog ? <WardrobeGallery catalog={catalog} /> : failed ? <div className="flex items-center gap-3">
    <p role="status">Wardrobes unavailable</p>
    <button type="button" className={control} onClick={() => { setFailed(false); retry(attempt + 1) }}>Retry</button>
  </div> : <p role="status">Loading wardrobes</p>
}

export default function Wardrobes() {
  return <TurnedStage>{({ insets }) =>
    <main className="flex h-full flex-col gap-2 overflow-hidden bg-page text-ink"
      style={{ paddingTop: Math.max(8, insets.top), paddingBottom: Math.max(8, insets.bottom),
        paddingLeft: Math.max(12, insets.left), paddingRight: Math.max(12, insets.right) }}>
    <header className="flex shrink-0 items-center gap-3">
      <Link to="/account" className={control + ' flex items-center'}>‹ Settings</Link>
      <h1 className="font-display text-xl font-semibold">Wardrobes</h1>
      <a className={control + ' ml-auto flex items-center'} href={CHARACTER_ART_URL}>Platform Album</a>
    </header>
    <WardrobeContent />
    </main>
  }</TurnedStage>
}
