// The few buttons over everything, top left: the shell keeps its own menu top right.
export function Corner({ onLeave, quick, onQuick }: { onLeave?: (() => void) | undefined; quick?: boolean; onQuick?: (() => void) | undefined }) {
  return (
    <div className="rpg-corner">
      {onLeave && <button aria-label="Leave" onClick={onLeave}>✕</button>}
      {onQuick && <button aria-pressed={!!quick} aria-label="Twice the speed" onClick={onQuick}>2×</button>}
    </div>
  )
}
