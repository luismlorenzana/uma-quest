// Scenes on a field screen (Q12, R14): plays a scene with the runner on the stage engine, and draws the slice's own
// overlay for it (SL10): the text box with the speaker's portrait and name from master data, her bubble over her head
// (uma-art, one texel a device pixel), and Skip. A tap anywhere moves the line on; Space or Enter too.
import type { Bubble, Scene } from '@quest/domain'
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { type StageEngine, type StageLayout } from '@luismlorenzana/uma-stage'
import { BUBBLE_ATLAS, bubbleFrame } from './bubbles'
import { resolvePortraitResponse } from '../presentation/DialoguePortrait'
import { ConcordDialogue } from '../presentation/ConcordDialogue'
import { castInfo, castPortrait, type CastInfo } from './cast'
import { NARRATOR, playScene, type SceneUi } from './runner'

/** How long a bubble stays up. */
const BUBBLE_SHOW_MS = 1400

export function useScenes(engine: RefObject<StageEngine | null>, layout: StageLayout, fallbackName: (outfitId: number) => string) {
  const [line, setLine] = useState<{ id: number; speaker: number; text: string; expression?: string; info: CastInfo | null } | null>(null)
  const [bubbles, setBubbles] = useState<{ key: number; actor: number; bubble: Bubble }[]>([])
  const [playing, setPlaying] = useState(false)
  const [, tick] = useState(0)
  const next = useRef<(() => void) | null>(null)
  const skipping = useRef(false)
  const key = useRef(0)

  const advance = useCallback(() => { const go = next.current; next.current = null; go?.() }, [])
  const skip = useCallback(() => { skipping.current = true; advance() }, [advance])

  const play = useCallback(async (scene: Scene, flag: (flag: string, set: boolean) => void): Promise<void> => {
    const e = engine.current
    if (!e) return
    skipping.current = false
    setPlaying(true)
    const ui: SceneUi = {
      line: (speaker, text, expression, preload) => new Promise<void>((done) => {
        const id = ++key.current
        setLine({ id, speaker, text, expression, info: null })
        if (speaker !== NARRATOR) void castInfo(speaker, 'dialogue', expression).then(info => setLine(current => resolvePortraitResponse(current, id, info)))
        if (preload) void castPortrait(preload.speaker, 'dialogue', preload.expression)
        next.current = () => { setLine(null); done() }
      }),
      bubble: (actor, bubble) => {
        const k = ++key.current
        setBubbles((b) => [...b, { key: k, actor, bubble }])
        window.setTimeout(() => setBubbles((b) => b.filter((x) => x.key !== k)), BUBBLE_SHOW_MS)
      },
      flag,
      wait: (ms) => new Promise((done) => window.setTimeout(done, skipping.current ? 0 : ms)),
    }
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    try {
      await playScene(scene, e, ui, { reducedMotion, skipping: () => skipping.current })
    } finally {
      setLine(null)
      setBubbles([])
      setPlaying(false)
    }
  }, [engine])

  // Bubbles follow the head they're over.
  useEffect(() => {
    if (!bubbles.length) return
    const timer = window.setInterval(() => tick((n) => n + 1), 50)
    return () => window.clearInterval(timer)
  }, [bubbles.length])
  // Space or Enter moves a line on.
  useEffect(() => {
    if (!playing) return
    const down = (ev: KeyboardEvent) => { if (ev.code === 'Space' || ev.code === 'Enter') { ev.preventDefault(); advance() } }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [playing, advance])

  const inset = layout.insets
  const ratio = window.devicePixelRatio || 1
  const layer: ReactNode = playing ? (
    <div className="absolute inset-0" data-testid="scene" onPointerDown={(ev) => { ev.stopPropagation(); advance() }}>
      {bubbles.map((b) => {
        const head = engine.current?.headOf(b.actor)
        if (!head) return null
        const f = bubbleFrame(b.bubble)
        return (
          <div key={b.key} aria-label={b.bubble} role="img" className="pointer-events-none absolute" data-testid="bubble"
            style={{ left: head.x - f.anchor.x / ratio, top: head.y - f.anchor.y / ratio, width: f.w / ratio, height: f.h / ratio,
              backgroundImage: `url(${BUBBLE_ATLAS.url})`, backgroundSize: `${BUBBLE_ATLAS.width / ratio}px ${BUBBLE_ATLAS.height / ratio}px`,
              backgroundPosition: `${-f.x / ratio}px ${-f.y / ratio}px`, imageRendering: 'pixelated' }} />
        )
      })}
      <button type="button" onPointerDown={(ev) => ev.stopPropagation()} onClick={skip}
        className="absolute min-h-11 rounded-full bg-black/45 px-4 text-sm font-bold text-white" style={{ top: inset.top + 10, right: inset.right + 10 }}>Skip</button>
      {line && (
        <div className="absolute flex items-start gap-3 rounded-lg bg-black/75 p-3 text-white shadow-2" role="dialog" aria-label="Line" data-testid="line"
          style={{ left: inset.left + 16, right: inset.right + 16, bottom: inset.bottom + 14, minHeight: 96 }}>
          {line.speaker !== NARRATOR && (
            <ConcordDialogue nativeOutfit={line.speaker} consumer="dialogue" identity={String(line.id)} expression={line.expression}
              label={line.info?.name ?? fallbackName(line.speaker)} src={line.info?.portrait ?? undefined} />
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {line.speaker !== NARRATOR && <span className="text-sm font-bold text-accent" data-testid="speaker">{line.info?.name ?? fallbackName(line.speaker)}</span>}
            <p className="text-base leading-snug">{line.text}</p>
          </div>
          <span aria-hidden className="self-end text-xs text-white/60">▼</span>
        </div>
      )}
    </div>
  ) : null

  return { play, playing, layer }
}
