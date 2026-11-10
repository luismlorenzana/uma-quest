// The Album (Q52, D46): every character's pictures in one place, on the phone, behind the owner's sign-in. Two tabs:
// the adult travelers (Q44, Q46), each with all twelve battle keys put together as the fight draws them and her ten
// standard expressions; and every Uma in master data (272 outfits), each with her portrait, bust, face, glass window,
// chibis, and her character's face and dresses. Everything is read at run time from the private releases (/api/master,
// /api/content), hash-checked and cached on the device; nothing of it is in git.
import { Button } from '@luismlorenzana/uma-kit/ui'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { CONTENT } from '../content/client'
import { KEY_SETS } from '../sprites/keySets'
import { KEY_POSES, type KeyPage, type LoadedKeys } from '../sprites/keys'
import { loadAlbum, picturesOf, tileOf, type AlbumData, type AlbumEntry } from './data'
import { drawKeyFace, drawKeyPose } from './keyCanvas'

type Keys = LoadedKeys<HTMLImageElement>
const EXPRESSIONS = ['default', 'blink-half', 'blink-closed', 'focus', 'shout', 'hurt', 'weary', 'smile', 'surprise', 'worried'] as const
const POSE_LABEL: Record<string, string> = { 'cast-charge': 'cast · charge', 'cast-release': 'cast · release' }

/** A master data picture, fetched when it scrolls near the screen and held while shown. */
function ArtImg({ path, alt, className, box }: { path: string; alt: string; className?: string; box?: string }) {
  const [src, setSrc] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    const release = CONTENT.hold(path)
    const start = () => { CONTENT.artUrl(path).then((u) => { if (live) setSrc(u) }, () => undefined) }
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') start()
    else {
      const io = new IntersectionObserver((seen) => { if (seen.some((s) => s.isIntersecting)) { io.disconnect(); start() } }, { rootMargin: '400px' })
      io.observe(el)
      return () => { live = false; io.disconnect(); release() }
    }
    return () => { live = false; release() }
  }, [path])
  return <div ref={ref} className={box}>{src && <img src={src} alt={alt} className={className} />}</div>
}

const stillUrls = new Map<string, Promise<string>>()
/** A baseline still from the key pack (Q53), hash-checked, as an object URL kept for the session. */
function stillUrl(still: KeyPage): Promise<string> {
  let url = stillUrls.get(still.path)
  if (!url) {
    url = CONTENT.pack(still.path, still).then((b) => URL.createObjectURL(new Blob([b as BlobPart], { type: 'image/webp' })))
    url.catch(() => stillUrls.delete(still.path))
    stillUrls.set(still.path, url)
  }
  return url
}

function StillImg({ still, alt, className }: { still: KeyPage; alt: string; className?: string }) {
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => { let live = true; stillUrl(still).then((u) => { if (live) setSrc(u) }, () => undefined); return () => { live = false } }, [still])
  return src ? <img src={src} alt={alt} className={className} /> : <div className={className} />
}

/** A traveler's adult keys while she's on screen. */
function useKeys(outfitId: number | null): Keys | null {
  const [keys, setKeys] = useState<Keys | null>(null)
  useEffect(() => {
    if (!outfitId) return
    let live = true
    void KEY_SETS.hold(outfitId).then((k) => { if (live) setKeys(k) }, () => undefined)
    return () => { live = false; setKeys(null); KEY_SETS.release(outfitId, performance.now()) }
  }, [outfitId])
  return keys
}

function PoseCanvas({ keys, pose, expression, className }: { keys: Keys; pose: string; expression?: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { if (ref.current) drawKeyPose(ref.current, keys, pose, expression ?? null) }, [keys, pose, expression])
  return <canvas ref={ref} className={className} aria-label={pose} />
}

function FaceCanvas({ keys, expression }: { keys: Keys; expression: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => { if (ref.current) drawKeyFace(ref.current, keys, expression) }, [keys, expression])
  return <canvas ref={ref} className="h-20 w-auto" aria-label={expression} />
}

function AdultTile({ entry, onOpen }: { entry: AlbumEntry; onOpen: () => void }) {
  const keys = useKeys(entry.outfitId)
  return (
    <button type="button" onClick={onOpen} className="flex flex-col items-center gap-1 rounded-lg bg-panel p-2 text-center shadow-1">
      <div className="flex h-44 items-end justify-center">
        {keys?.set.stills ? <StillImg still={keys.set.stills.stand} alt={entry.name} className="max-h-44 w-auto" />
          : keys ? <PoseCanvas keys={keys} pose="ready" className="max-h-44 w-auto" /> : <span className="text-sm text-ink-soft">Loading</span>}
      </div>
      <span className="text-sm font-semibold leading-tight">{entry.name}</span>
      <span className="text-[11px] leading-tight text-ink-soft">{entry.title}</span>
    </button>
  )
}

function UmaTile({ entry, path, onOpen }: { entry: AlbumEntry; path: string | null; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="relative flex flex-col items-center gap-1 rounded-lg bg-panel p-1.5 text-center">
      {path ? <ArtImg path={path} alt={entry.name} box="size-16" className="size-16 rounded-md object-cover" /> : <div className="size-16 rounded-md bg-sunken" />}
      {entry.adult && <span className="absolute right-1 top-1 rounded-full bg-accent px-1.5 text-[10px] font-bold text-accent-ink">Adult</span>}
      <span className="line-clamp-2 text-[11px] font-semibold leading-tight">{entry.name}</span>
    </button>
  )
}

function Detail({ entry, data, onClose }: { entry: AlbumEntry; data: AlbumData; onClose: () => void }) {
  const keys = useKeys(entry.adult ? entry.outfitId : null)
  const pictures = useMemo(() => picturesOf(data.art, entry), [data.art, entry])
  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-page pb-safe" role="dialog" aria-label={entry.name}>
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-hairline bg-page/95 px-4 py-3 backdrop-blur">
        <Button variant="secondary" size="sm" onClick={onClose}>Back</Button>
        <div className="min-w-0">
          <h2 className="truncate font-display text-lg font-bold leading-tight">{entry.name}</h2>
          <p className="truncate text-xs text-ink-soft">{entry.title} · {entry.outfitId}</p>
        </div>
      </header>
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-4">
        {entry.adult && (
          <section className="flex flex-col gap-3">
            {keys && <p className="text-xs text-ink-soft">Adult set {keys.set.revision} · {keys.set.archetype} · {keys.set.weapon}</p>}
            {!keys && <p className="text-sm text-ink-soft">Loading her keys</p>}
            {keys?.set.stills && (
              <>
                <h3 className="font-display text-base font-bold">Baseline</h3>
                <p className="-mt-2 text-xs text-ink-soft">Her approved ready key as you approved it: no weapon, her default face and ears. For menus and other places outside fights.</p>
                <div className="grid grid-cols-3 gap-2">
                  {([['stand', 'Standing'], ['head', 'Head'], ['face', 'Face']] as const).map(([k, label]) => {
                    const st = keys.set.stills![k]
                    return (
                      <figure key={k} className="flex flex-col items-center justify-end gap-1 rounded-lg bg-panel p-2">
                        <StillImg still={st} alt={`${entry.name}: ${label}`} className={k === 'stand' ? 'max-h-72 w-auto' : 'w-full max-w-40'} />
                        <figcaption className="text-xs font-semibold">{label} <span className="font-normal text-ink-soft">{st.width}×{st.height}</span></figcaption>
                      </figure>
                    )
                  })}
                </div>
              </>
            )}
            {keys && (
              <>
                <h3 className="font-display text-base font-bold">Battle keys</h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {KEY_POSES.map((p) => (
                    <figure key={p} className="flex flex-col items-center gap-1 rounded-lg bg-panel p-2">
                      <div className="flex h-56 items-end"><PoseCanvas keys={keys} pose={p} className="max-h-56 max-w-full" /></div>
                      <figcaption className="text-xs font-semibold">{POSE_LABEL[p] ?? p}</figcaption>
                    </figure>
                  ))}
                </div>
                <h3 className="font-display text-base font-bold">Faces</h3>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                  {EXPRESSIONS.map((e) => (
                    <figure key={e} className="flex flex-col items-center gap-1 rounded-lg bg-panel p-1">
                      <FaceCanvas keys={keys} expression={e} />
                      <figcaption className="text-[10px]">{e}</figcaption>
                    </figure>
                  ))}
                </div>
              </>
            )}
          </section>
        )}
        <section className="flex flex-col gap-3">
          <h3 className="font-display text-base font-bold">Master data</h3>
          {pictures.length === 0 && <p className="text-sm text-ink-soft">No pictures in this release.</p>}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {pictures.map((p) => (
              <figure key={p.path} className="flex flex-col items-center gap-1 rounded-lg bg-panel p-2">
                <ArtImg path={p.path} alt={`${entry.name}: ${p.label}`} box="flex min-h-24 items-center" className="max-h-64 max-w-full object-contain" />
                <figcaption className="text-xs font-semibold">{p.label} <span className="font-normal text-ink-soft">{p.width}×{p.height}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

export default function AlbumScreen() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState<AlbumData | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  useEffect(() => { loadAlbum().then(setData, () => setFailed(true)) }, [])
  const tab = params.get('tab') === 'all' ? 'all' : 'adult'
  const openId = Number(params.get('o')) || null
  const adults = useMemo(() => data?.entries.filter((e) => e.adult) ?? [], [data])
  const all = useMemo(() => {
    const q = query.trim().toLowerCase()
    return (data?.entries ?? []).filter((e) => !q || e.name.toLowerCase().includes(q) || e.title.toLowerCase().includes(q) || String(e.outfitId).includes(q))
  }, [data, query])
  const open = openId ? data?.entries.find((e) => e.outfitId === openId) ?? null : null
  const go = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(next)) { if (v === null) p.delete(k); else p.set(k, v) }
    setParams(p)
  }
  return (
    <main className="h-full overflow-y-auto bg-page pb-safe" data-testid="album">
      <header className="sticky top-0 z-10 flex flex-col gap-2 border-b border-hairline bg-page/95 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => void navigate('/')}>Home</Button>
          <h1 className="font-display text-xl font-bold">Album</h1>
        </div>
        <div className="flex gap-2" role="tablist">
          {(['adult', 'all'] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => go({ tab: t === 'all' ? 'all' : null })}
              className={`min-h-10 rounded-full px-4 text-sm font-semibold ${tab === t ? 'bg-accent text-accent-ink' : 'bg-sunken text-ink'}`}>
              {t === 'adult' ? `Adult travelers${data ? ` · ${adults.length}` : ''}` : `Every Uma${data ? ` · ${data.entries.length}` : ''}`}
            </button>
          ))}
        </div>
        {tab === 'all' && (
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, outfit or id" aria-label="Search"
            className="min-h-10 rounded-sm bg-sunken px-3 text-sm text-ink outline-none ring-accent focus:ring-2" />
        )}
      </header>
      <div className="mx-auto max-w-4xl px-4 py-4">
        {!data && !failed && <p className="text-center text-ink-soft">Loading the Album</p>}
        {failed && <p className="text-center text-ink-soft">Master data didn't answer. Check you're signed in and online.</p>}
        {data && tab === 'adult' && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {adults.map((e) => <AdultTile key={e.outfitId} entry={e} onOpen={() => go({ o: String(e.outfitId) })} />)}
            {adults.length === 0 && <p className="col-span-full text-center text-ink-soft">No adult keys reached this device.</p>}
          </div>
        )}
        {data && tab === 'all' && (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {all.map((e) => <UmaTile key={e.outfitId} entry={e} path={tileOf(data.art, e.outfitId)} onOpen={() => go({ o: String(e.outfitId) })} />)}
          </div>
        )}
      </div>
      {open && data && <Detail entry={open} data={data} onClose={() => go({ o: null })} />}
    </main>
  )
}
