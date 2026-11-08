// The stage screens' shared controls (Q4, Q11): battery saver's default, pointer capture, and the slice's own menu rows
// drawn over the canvas (SL10).
import { readPref } from '@luismlorenzana/uma-kit/ui'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

/** Battery saver: on by default on a touch phone (DN27), remembered on this device, never in the save. */
export function initialSaver(): boolean {
  const stored = readPref('saver')
  if (stored === 'on' || stored === 'off') return stored === 'on'
  return window.matchMedia?.('(pointer: coarse)').matches ?? false
}

/** Keeps a pointer's moves coming to this element; a capture that fails (an unknown pointer) never drops the touch. */
export function capture(el: Element, id: number): void {
  try { el.setPointerCapture(id) } catch { /* the touch still works without it */ }
}

export const standalone = (): boolean => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export function MenuButton({ children, primary, ...rest }: { children: ReactNode; primary?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest}
      className={`min-h-11 rounded-sm px-3 font-semibold disabled:opacity-40 ${primary ? 'bg-accent text-accent-ink' : 'bg-sunken text-ink'}`}>
      {children}
    </button>
  )
}

export function ToggleRow({ label, on, onChange, value }: { label: string; on: boolean; onChange: (on: boolean) => void; value?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className="flex min-h-11 items-center justify-between rounded-sm bg-sunken px-3 text-ink">
      <span>{label}</span>
      <span className={`font-semibold ${on ? 'text-accent' : 'text-ink-soft'}`}>{value ?? (on ? 'On' : 'Off')}</span>
    </button>
  )
}
