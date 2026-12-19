import { PassThrough } from 'node:stream'
import { AuthProvider } from '@luismlorenzana/uma-kit/auth'
import { newSave, type Save } from '@quest/domain'
import { parseAuthoredRef } from '@quest/domain/elarion'
import { renderToPipeableStream, renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../app/router'
import { CampaignButton } from './Entry'

const game = vi.hoisted(() => ({ save: null as Save | null }))
vi.mock('../save/game', () => ({
  useGame: (select: (state: typeof game) => unknown) => select(game),
}))
vi.mock('react-router', async importOriginal => {
  const actual = await importOriginal<typeof import('react-router')>()
  return { ...actual, createBrowserRouter: actual.createMemoryRouter }
})
vi.mock('../app/Root', async () => ({ Root: (await import('react-router')).Outlet }))
vi.mock('@luismlorenzana/uma-stage', () => ({
  markStageRequested() {},
  TurnedStage: ({ children }: { children: (layout: { insets: Record<string, number> }) => React.ReactNode }) =>
    children({ insets: { top: 0, right: 0, bottom: 0, left: 0 } }),
}))

function page(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return <AuthProvider config={null}><RouterProvider router={router} /></AuthProvider>
}

describe('the installed title entry', () => {
  it('offers Elarion alongside both Concord title paths', () => {
    const empty = newSave('title-account', '2026-01-01T00:00:00.000Z')
    game.save = empty
    let html = renderToString(page('/'))
    expect(html).toMatch(/href="\/new"[^>]*>New game/)
    expect(html).toMatch(/href="\/elarion"[^>]*>Elarion/)
    game.save = { ...empty, active: 'p1', parties: [
      { id: 'p1', at: 'hub', leader: 1, members: [1], run: null, springs: {}, chests: {}, cleared: [] },
    ] }
    html = renderToString(page('/'))
    expect(html).toMatch(/href="\/town\/hub"[^>]*>Continue/)
    expect(html).toMatch(/href="\/elarion"[^>]*>Elarion/)
  })

  it('opens the lazy campaign picker and distinguishes fixture and authored entries', async () => {
    const html = await new Promise<string>((resolve, reject) => {
      const out = new PassThrough()
      let body = ''
      out.setEncoding('utf8').on('data', chunk => { body += chunk })
      out.on('end', () => resolve(body)).on('error', reject)
      const stream = renderToPipeableStream(page('/elarion'), { onAllReady: () => stream.pipe(out), onError: reject })
    })
    expect(html).toContain('Choose an Elarion expedition')
    expect(html).toContain('Flintmere')
    expect(html).toContain('Fixture · v1')
    const sha256 = 'a'.repeat(64)
    const content = parseAuthoredRef({ kind: 'authored', release: 'trails-v2',
      manifest: { path: 'elarion/releases/trails-v2.' + sha256 + '.json', bytes: 100, sha256 } })
    const authored = renderToString(<CampaignButton name="The Two Trails" content={content} detail="New expedition" enter={() => {}} />)
    expect(authored).toContain('Authored · trails-v2')
    expect(authored).toContain('New expedition')
  })
})
