// Shows the extension the way the shared shell will: its first screen, in a frame that turns on an upright phone.
import { lazy, StrictMode, Suspense, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { HostProvider, useHost } from '../contracts'
import extension from '../extension'

const Screen = lazy(extension.screens[0]!.load)
const StoryBattle = lazy(extension.battle.load)
const px = (s: string) => Number.parseFloat(s) || 0

/** `?battle=opening&heroine=anyone` opens a fight the way a story scene does. */
function Shown() {
  const asked = new URLSearchParams(location.search), word = asked.get('battle'), [done, setDone] = useState('')
  if (!word) return <Screen />
  if (done) return <pre id="report" style={{ color: '#fbefd6', padding: 20 }}>{done}</pre>
  const { fights } = extension.battle
  return <StoryBattle encounter={(fights as Record<string, string>)[word] ?? word} heroine={asked.get('heroine') ?? 'anyone'} onDone={(r) => setDone((was) => was + JSON.stringify(r))} />
}

/** `?start=road`, `?start=gate`, `?start=town`, `?start=cellar` or `?start=eel` opens further in, to look at one piece without playing up to it. */
function Start({ children }: { children: ReactNode }) {
  const host = useHost(), start = (['road', 'gate', 'town', 'cellar', 'eel'] as const).find((s) => s === new URLSearchParams(location.search).get('start'))
  return <HostProvider value={{ ...host, ...(start && { start }) }}>{children}</HostProvider>
}

/** uma-engine's frame, in short: the game is wide, and a phone held upright turns it. */
function Frame({ children }: { children: ReactNode }) {
  const probe = useRef<HTMLDivElement>(null), [style, setStyle] = useState<CSSProperties & { turned?: boolean }>({})
  useLayoutEffect(() => {
    const measure = () => {
      const w = innerWidth, h = innerHeight, turned = h > w, s = getComputedStyle(probe.current!), v = { top: px(s.paddingTop), right: px(s.paddingRight), bottom: px(s.paddingBottom), left: px(s.paddingLeft) }
      const i = turned ? { top: v.right, right: v.bottom, bottom: v.left, left: v.top } : v
      setStyle({ turned, width: Math.max(w, h), height: Math.min(w, h), transform: turned ? `translate(${w}px, 0) rotate(90deg)` : 'none', '--inset-top': `${i.top}px`, '--inset-right': `${i.right}px`, '--inset-bottom': `${i.bottom}px`, '--inset-left': `${i.left}px` } as never)
    }
    measure()
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  }, [])
  const { turned, ...rest } = style
  return (
    <>
      <div ref={probe} aria-hidden style={{ position: 'fixed', visibility: 'hidden', padding: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)' }} />
      <div data-turned={turned || undefined} style={{ position: 'fixed', left: 0, top: 0, transformOrigin: '0 0', ...rest }}>{children}</div>
    </>
  )
}

document.body.style.cssText = 'margin:0;background:#20140f;overflow:hidden;overscroll-behavior:none'
createRoot(document.getElementById('root')!).render(<StrictMode><Start><Frame><Suspense fallback={null}><Shown /></Suspense></Frame></Start></StrictMode>)
