import { PassThrough } from 'node:stream'
import { AuthProvider } from '@luismlorenzana/uma-kit/auth'
import { renderToPipeableStream, renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../app/router'

vi.mock('react-router', async importOriginal => {
  const actual = await importOriginal<typeof import('react-router')>()
  return { ...actual, createBrowserRouter: actual.createMemoryRouter }
})
vi.mock('../app/Root', async () => ({ Root: (await import('react-router')).Outlet }))
vi.mock('@luismlorenzana/uma-stage', () => ({
  TurnedStage: ({ children }: { children: (layout: { insets: Record<string, number> }) => React.ReactNode }) =>
    children({ insets: { top: 0, right: 0, bottom: 0, left: 0 } }),
}))

function page(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  return <AuthProvider config={null}><RouterProvider router={router} /></AuthProvider>
}

function renderPage(path: string) {
  return new Promise<string>((resolve, reject) => {
    const out = new PassThrough()
    let body = ''
    out.setEncoding('utf8').on('data', chunk => { body += chunk })
    out.on('end', () => resolve(body)).on('error', reject)
    const stream = renderToPipeableStream(page(path), { onAllReady: () => stream.pipe(out), onError: reject })
  })
}

describe('the installed Quest entry', () => {
  it('has one story and sends former player and debug URLs to the title', () => {
    const html = renderToString(page('/'))
    expect(html).toMatch(/href="\/elarion"[^>]*>Play/)
    expect(html).toMatch(/href="\/account"[^>]*>Settings/)
    expect(html).not.toMatch(/Flintmere|Concord|Test room|href="\/new"/)
    expect(routes[0]!.children!.map(row => row.path)).toEqual([undefined, 'elarion', 'account', 'album', '*'])
  })

  it('reaches the canon content check through the lazy story entry', async () => {
    const html = await renderPage('/elarion')
    expect(html).toContain('Opening Elarion')
    expect(html).not.toMatch(/Flintmere|Juniper|Fixture|Choose an Elarion expedition/)
  }, 15_000)

  it('opens the official wardrobe gallery independently from canon settings', async () => {
    expect(await renderPage('/account')).toMatch(/href="\/album"[^>]*>Wardrobes/)
    const html = await renderPage('/album')
    expect(html).toContain('Loading wardrobes')
    expect(html).toMatch(/href="\/account"[^>]*>‹ Settings/)
  }, 15_000)
})
