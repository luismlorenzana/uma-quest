// The title (Q64): the game's name over the Hub at dusk, Continue for a save with a party or New game for one without,
// and Settings (the account, the save's sync and the build, at /account until Q66's Settings screen). Small, in the
// main bundle; New game's screens load on demand.
import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { useNavigate } from 'react-router'
import { routeOf } from '../map/where'
import { useGame } from '../save/game'

export function Title() {
  const save = useGame((g) => g.save)
  const auth = useAuth()
  const navigate = useNavigate()
  const party = save ? save.parties.find((p) => p.id === save.active) ?? save.parties[0] ?? null : null
  const who = auth.user?.email ?? auth.user?.name ?? 'Local'
  const run = party?.run ?? null
  return (
    <main className="relative flex h-dvh flex-col items-center justify-center gap-6 overflow-hidden px-6 text-white"
      style={{ background: 'linear-gradient(180deg, #2a2140 0%, #4a3a63 55%, #8a5a4a 82%, #3b2f52 100%)' }} data-testid="title">
      <div aria-hidden className="absolute bottom-[-18vh] left-1/2 size-[70vh] -translate-x-1/2 rounded-full bg-[#e0a95b]/20 blur-2xl" />
      <button type="button" onClick={() => void navigate('/account')} aria-label="Account and sync"
        className="absolute flex size-11 items-center justify-center rounded-full bg-white/15 text-sm font-bold" style={{ top: 'max(12px, env(safe-area-inset-top))', right: 'max(12px, env(safe-area-inset-right))' }}>
        {who.slice(0, 1).toUpperCase()}
      </button>
      <h1 className="relative font-display text-5xl font-bold tracking-tight drop-shadow">Uma Quest</h1>
      <div className="relative flex w-64 flex-col gap-3">
        {!save
          ? <p className="text-center text-white/70">Loading</p>
          : party
            ? <button type="button" className="min-h-12 rounded-xl bg-accent px-4 font-bold text-accent-ink" onClick={() => void navigate(routeOf(save, party.id))}>
                {run ? 'Continue · in a dungeon' : 'Continue'}
              </button>
            : <button type="button" className="min-h-12 rounded-xl bg-accent px-4 font-bold text-accent-ink" onClick={() => void navigate('/new')}>New game</button>}
        <button type="button" className="min-h-12 rounded-xl bg-white/12 px-4 font-semibold" onClick={() => void navigate('/elarion')}>Elarion</button>
        <button type="button" className="min-h-12 rounded-xl bg-white/12 px-4 font-semibold" onClick={() => void navigate('/account')}>Settings</button>
      </div>
    </main>
  )
}
