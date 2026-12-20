// Her bust from master data, loaded when it scrolls near; her Way's silhouette with her initial until then, or when
// there's none (Choose five, the Recruit panel).
import type { PortraitUse } from '@quest/domain/quest-art'
import type { Way } from '@quest/domain'
import { useEffect, useRef, useState } from 'react'
import { WAY_COLOR } from '../start/ways'
import { castPortrait } from '../story/cast'

export /** Her bust, loaded when its card scrolls near; her Way's silhouette until then, or when there's none. */
function Bust({ id, way, size, initial, use = 'roster' }: { id: number; way: Way; size: number; initial: string; use?: PortraitUse }) {
  const ref = useRef<HTMLDivElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let live = true
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      io.disconnect()
      void castPortrait(id, use).then((url) => { if (live) setSrc(url) })
    }, { rootMargin: '240px' })
    io.observe(el)
    return () => { live = false; io.disconnect() }
  }, [id, use])
  return (
    <div ref={ref} className="flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-white"
      style={{ width: size, height: size, background: `${WAY_COLOR[way]}66`, fontSize: size * 0.4 }}>
      {src ? <img src={src} alt="" className="size-full object-cover object-top" /> : initial}
    </div>
  )
}
