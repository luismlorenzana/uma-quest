// The few buttons over everything, top left: the shell keeps its own menu top right.
import { SOUND_ON, type Sounds } from './sound'
import { useState } from 'react'

export function Corner({ onLeave, quick, onQuick, sounds }: { onLeave?: (() => void) | undefined; quick?: boolean; onQuick?: (() => void) | undefined; sounds: () => Sounds }) {
  const [muted, setMuted] = useState(false)
  return (
    <div className="rpg-corner">
      {onLeave && <button aria-label="Leave" onClick={onLeave}>✕</button>}
      {onQuick && <button aria-pressed={!!quick} aria-label="Twice the speed" onClick={onQuick}>2×</button>}
      {SOUND_ON && <button aria-pressed={muted} aria-label="Mute" onClick={() => { sounds().mute(!muted); setMuted(!muted) }}>♪</button>}
    </div>
  )
}
