// The routes: Home, and the test room (Q4), which loads three.js and the stage on demand (N1).
import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { Home } from '../home/Home'
import { markStageRequested } from '../stage/timing'
import { Root } from './Root'

const TestRoom = lazy(() => {
  markStageRequested()
  return import('../stage/TestRoom')
})

function StageLoading() {
  return <div className="fixed inset-0 flex items-center justify-center bg-page text-ink-soft">Loading</div>
}

export const routes: RouteObject[] = [
  {
    element: <Root />,
    children: [
      { index: true, element: <Home /> },
      { path: 'test-room', element: <Suspense fallback={<StageLoading />}><TestRoom /></Suspense> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
