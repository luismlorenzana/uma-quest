import type { ReactNode } from 'react'
import './dialogue.css'

export function resolvePortraitResponse<T, Line extends { id: number; info: T | null }>(current: Line | null, id: number, info: T) {
  return current?.id === id ? { ...current, info } : current
}

export function DialoguePortrait({ label, src, children }: { label: string; src?: string; children?: ReactNode }) {
  return <span role="img" aria-label={label} className="q-portrait-frame">
    {src ? <img src={src} alt="" className="q-portrait-image" draggable={false} /> : children}
  </span>
}
