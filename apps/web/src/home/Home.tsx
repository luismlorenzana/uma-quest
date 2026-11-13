// Home (Q14): the game's name, the signed-in account, the save's sync state, master data's version and the farm link,
// in uma-kit's frame. The menu holds the build id and sign-out. The turned landscape stage arrives with Q4.
import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { AccountBar, AppFrame, type SyncState } from '@luismlorenzana/uma-kit/shell'
import { Button, Panel, Sheet } from '@luismlorenzana/uma-kit/ui'
import { useEffect, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { APP_BUILD_ID } from '../app/build'
import { CHARACTER_ART_URL } from '../app/characterArt'
import { loadMaster, useMaster } from '../master/master'
import { activeParty, placeName } from '@quest/domain'
import { routeOf } from '../map/where'
import { syncNow, useGame, type SyncStatus } from '../save/game'
import { useFarmLink, type FarmLink } from './farm'

const SYNC_WORDS: Record<SyncStatus, string> = { idle: 'Waiting', syncing: 'Syncing', synced: 'Synced', offline: 'Offline', error: 'Not synced' }
const BAR_SYNC: Record<SyncStatus, SyncState> = { idle: 'waiting', syncing: 'waiting', synced: 'synced', offline: 'offline', error: 'failing' }
const FARM_WORDS: Record<FarmLink, string> = { checking: 'Checking', ok: 'Linked', unset: 'Not set up here', failing: 'Not answering' }

/** "12:05" today, else the date. */
export function shortTime(iso: string | null, now = new Date()): string {
  if (!iso) return 'Never'
  const at = new Date(iso)
  return at.toDateString() === now.toDateString()
    ? at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : at.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 border-b border-hairline py-2 last:border-b-0">
      <span className="text-ink-soft">{label}</span>
      <span className="text-right font-semibold">{children}</span>
    </div>
  )
}

export function Home() {
  const auth = useAuth()
  const game = useGame()
  const run = (game.save && activeParty(game.save)?.run) ?? null
  const master = useMaster()
  const farm = useFarmLink()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const menuOpen = params.get('menu') === '1'
  useEffect(() => loadMaster(), [])

  const who = auth.user?.email ?? auth.user?.name ?? 'Local'
  const save = game.sync === 'synced' ? `${SYNC_WORDS.synced} · ${shortTime(game.lastSyncedAt)}` : SYNC_WORDS[game.sync]
  return (
    <AppFrame
      top={
        <AccountBar initial={who.slice(0, 1).toUpperCase()} account={{ to: '/account?menu=1', label: 'Menu' }} chips={[]}
          sync={{ state: BAR_SYNC[game.sync], text: SYNC_WORDS[game.sync], label: `Save: ${SYNC_WORDS[game.sync]}`, to: '/account?menu=1' }} />
      }
      overlays={
        <Sheet open={menuOpen} onClose={() => void navigate('/account', { replace: true })} title="Menu">
          <div className="flex flex-col gap-3 pb-2">
            <Row label="Account">{who}</Row>
            <Row label="Build">{APP_BUILD_ID}</Row>
            {auth.authRequired && (
              <Button variant="secondary" onClick={() => void auth.signOut()}>Sign out</Button>
            )}
          </div>
        </Sheet>
      }
    >
      <main className="pb-safe h-full overflow-y-auto bg-page px-4 py-6">
        <div className="mx-auto flex max-w-md flex-col gap-4">
          <Button variant="secondary" onClick={() => void navigate('/')}>‹ Title</Button>
          <h1 className="font-display text-center text-3xl font-bold tracking-tight">uma-quest</h1>
          <Panel>
            <Row label="Account">{who}</Row>
            <Row label="Save">{save}</Row>
            <Row label="Revision">{game.revision}</Row>
            <Row label="Master data">{master.status === 'ready' ? master.version : master.status === 'error' ? 'Unavailable' : 'Loading'}</Row>
            <Row label="Farm">{FARM_WORDS[farm]}</Row>
          </Panel>
          <Button variant="secondary" disabled={game.sync === 'syncing'} onClick={() => void syncNow()}>Sync now</Button>
          <Button variant="primary" onClick={() => void navigate(game.save && game.save.active ? routeOf(game.save, game.save.active) : '/new')}>
            {run ? `Continue ${placeName(run.dungeonId).replace(/^The /, 'the ')} · floor ${run.waystone}` : 'Play'}
          </Button>
          <Button variant="secondary" onClick={() => void navigate('/map')}>World map</Button>
          <Button variant="secondary" onClick={() => void navigate('/new?preview')}>New game preview</Button>
          <Button variant="secondary" onClick={() => window.location.assign(CHARACTER_ART_URL)}>Character Art</Button>
          <Button variant="secondary" onClick={() => void navigate('/test-room')}>Test room</Button>
        </div>
      </main>
    </AppFrame>
  )
}
