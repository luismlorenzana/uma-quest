// The Platform Album includes all its existing art families. Quest keeps the old outfit bookmarks deep-linked there.

export const CHARACTER_ART_URL = 'https://uma-platform.web.app/art'

/** Character Art's address for an `/album` link's query: `?o=<outfitId>` opens that outfit, anything else the album. */
export function characterArtUrl(search: string): string {
  const o = new URLSearchParams(search).get('o')
  return o && /^\d{1,9}$/.test(o) ? `${CHARACTER_ART_URL}?o=${o}` : CHARACTER_ART_URL
}
