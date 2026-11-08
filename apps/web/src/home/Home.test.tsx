import { AuthProvider } from '@luismlorenzana/uma-kit/auth'
import { renderToString } from 'react-dom/server'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { Home, shortTime } from './Home'

describe('Home', () => {
  // Server rendering reads the store's first state (zustand's server snapshot): a save not yet synced.
  it('shows the game, the account, the save, master data and the farm link', () => {
    const router = createMemoryRouter([{ path: '/', element: <Home /> }])
    const html = renderToString(<AuthProvider config={null}><RouterProvider router={router} /></AuthProvider>)
    expect(html).toContain('uma-quest')
    expect(html).toContain('Local')
    expect(html).toContain('Waiting')
    expect(html).toContain('Revision')
    expect(html).toContain('Master data')
    expect(html).toContain('Farm')
  })

  it('says when the save last synced', () => {
    const now = new Date('2026-11-08T15:00:00')
    expect(shortTime(null, now)).toBe('Never')
    expect(shortTime(new Date('2026-11-01T10:00:00').toISOString(), now)).not.toContain(':')
  })
})
