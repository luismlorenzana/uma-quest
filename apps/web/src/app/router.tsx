// The routes: Home for now. Q4 adds the test room.
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { Home } from '../home/Home'
import { Root } from './Root'

export const routes: RouteObject[] = [
  {
    element: <Root />,
    children: [
      { index: true, element: <Home /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
