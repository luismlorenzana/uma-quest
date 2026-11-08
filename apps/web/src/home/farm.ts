// The parcel ping's live check (Q2, SL14): the first signed-in call to /api/farm-check, where quest-api signs in to
// farm-api as its runtime account. Home shows the answer once a session.
import { useEffect, useState } from 'react'
import { ApiError, request } from '../api/client'

export type FarmLink = 'checking' | 'ok' | 'unset' | 'failing'

let answer: Promise<FarmLink> | null = null
export function checkFarm(): Promise<FarmLink> {
  answer ??= request<{ ok?: unknown }>('/api/farm-check').then(
    (body) => (body?.ok === true ? 'ok' : 'failing'),
    // 503 "not configured": there's no farm link here (local dev, no metadata server).
    (err: unknown) => (err instanceof ApiError && err.status === 503 ? 'unset' : 'failing'),
  )
  return answer
}

export function useFarmLink(): FarmLink {
  const [link, setLink] = useState<FarmLink>('checking')
  useEffect(() => {
    let live = true
    void checkFarm().then((l) => live && setLink(l))
    return () => {
      live = false
    }
  }, [])
  return link
}
