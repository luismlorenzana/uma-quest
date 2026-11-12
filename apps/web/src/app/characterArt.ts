// The Album moved to the Uma Platform app as Character Art (Q56, D55; uma-platform's CA1, P135): one album for every
// game, laid out by the owner's ranking, from the same master data and this game's key pack. Home's button and the
// `/album` route send the owner there, with the same sign-in; a deep link to an outfit keeps its outfit.

export const CHARACTER_ART_URL = 'https://uma-platform.web.app/art'

/** Character Art's address for an `/album` link's query: `?o=<outfitId>` opens that outfit, anything else the album. */
export function characterArtUrl(search: string): string {
  const o = new URLSearchParams(search).get('o')
  return o && /^\d{1,9}$/.test(o) ? `${CHARACTER_ART_URL}?o=${o}` : CHARACTER_ART_URL
}
