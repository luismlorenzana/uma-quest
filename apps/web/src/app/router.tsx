import { lazy, Suspense, useEffect } from 'react'
import { createBrowserRouter, Navigate, useSearchParams, type RouteObject } from 'react-router'
import { Title } from '../start/Title'
import { Root } from './Root'
import { characterArtUrl } from './characterArt'

const Elarion = lazy(() => import('../elarion/Elarion'))
const CanonAccount = lazy(() => import('../elarion/CanonAccount'))
const Wardrobes = lazy(() => import('../wardrobe/Wardrobes'))
// The new edition, on its own (uma-platform P260): not linked from here, loaded only at its own address.
const NextGame = lazy(() => import('../next/NextGame'))

function StoryLoading() {
  return <div role="status" className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Opening Elarion…</div>
}

function CharacterArt() {
  const [params] = useSearchParams()
  const platformUrl = params.has('o') ? characterArtUrl(params.toString()) : undefined
  useEffect(() => { if (platformUrl) window.location.replace(platformUrl) }, [platformUrl])
  const loading = <p role="status">Loading wardrobes…</p>
  return platformUrl ? loading : <Suspense fallback={loading}><Wardrobes /></Suspense>
}

export const routes: RouteObject[] = [{
  element: <Root />,
  children: [
    { index: true, element: <Title /> },
    { path: 'elarion', element: <Suspense fallback={<StoryLoading />}><Elarion /></Suspense> },
    { path: 'account', element: <Suspense fallback={<StoryLoading />}><CanonAccount /></Suspense> },
    { path: 'album', element: <CharacterArt /> },
    { path: '*', element: <Navigate to="/" replace /> },
  ],
}, { path: 'next/*', element: <Suspense fallback={null}><NextGame /></Suspense> }]

export const router = createBrowserRouter(routes)
