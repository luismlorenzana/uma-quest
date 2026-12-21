import { useAuth } from '@luismlorenzana/uma-kit/auth'
import { BootGates, UpdateNotice } from '@luismlorenzana/uma-kit/places'
import { Outlet } from 'react-router'
import { signInEnabled } from './firebase-config'

async function bootFor() {
  return { firstLaunch: false }
}

export function Root() {
  const auth = useAuth()
  if (import.meta.env.PROD && !signInEnabled)
    return <div className="fixed inset-0 flex items-center justify-center bg-page p-8 text-center text-ink-soft">This build is missing its sign-in configuration.</div>
  return (
    <>
      <UpdateNotice />
      <BootGates auth={auth} boot={bootFor} words={{ name: 'Uma Quest', tagline: 'Elarion' }}>
        <Outlet />
      </BootGates>
    </>
  )
}
