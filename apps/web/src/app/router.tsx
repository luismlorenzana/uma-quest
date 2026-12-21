import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { Title } from '../start/Title'
import { Root } from './Root'

const Elarion = lazy(() => import('../elarion/Elarion'))
const CanonAccount = lazy(() => import('../elarion/CanonAccount'))

function StoryLoading() {
  return <div role="status" className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Opening Elarion…</div>
}

export const routes: RouteObject[] = [{
  element: <Root />,
  children: [
    { index: true, element: <Title /> },
    { path: 'elarion', element: <Suspense fallback={<StoryLoading />}><Elarion /></Suspense> },
    { path: 'account', element: <Suspense fallback={<StoryLoading />}><CanonAccount /></Suspense> },
    { path: '*', element: <Navigate to="/" replace /> },
  ],
}]

export const router = createBrowserRouter(routes)
