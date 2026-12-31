// docs/story.md. One source of progress, including on older saves: receipts for finished scenes.
import { hasPlayed, type Chapter, type Library, type Party, type StoryState } from '@luismlorenzana/uma-engine'
import { chapterBattle, encounterFor, fightsAsTen, isActFour, kingdomOf, slotOf, type Kingdom } from '@quest/rules/battle'

export const firstDay = 'story/first-day/scene'
export const opening = (id: string, part: 1 | 2) => `heroine/${id}/opening-${part}`
export const complete = (story: StoryState, id: string) => hasPlayed(story, opening(id, 2))

export async function partiesOf(library: Library): Promise<Party[]> {
  const names = await library.list('party')
  const parties = await Promise.all(names.filter(p => p.kind === 'party').map(async p => (await library.find(p.id, 'party'))?.data))
  return parties.filter((p): p is Party => !!p).sort((a, b) => a.number - b.number)
}

/** The book can supply the shared gathering. The golden road lends it through the lead instead. */
export async function finale(library: Library, story: StoryState, party: Party) {
  if (party.members.length !== 5 || !party.members.every(id => complete(story, id))) return
  const group = `party/${party.number}`
  const lead = party.members[0]!
  const shared = `${group}/gathering/scene`
  const borrowed = `heroine/${lead}/gathering`
  if (!hasPlayed(story, shared) && !hasPlayed(story, borrowed)) {
    return { scene: await library.find(shared, 'scene') ? shared : borrowed, heroine: lead }
  }
  const chat = `${group}/chat/scene`
  if (!hasPlayed(story, chat)) return { scene: chat, heroine: lead }
}

/** The shell chains the two scenes of a new opening. Resume the second directly if the first is in the journal. */
export function nextPart(story: StoryState, id: string) {
  return opening(id, hasPlayed(story, opening(id, 1)) && !complete(story, id) ? 2 : 1)
}

// --- the story's chapters, on their requirements (docs/story.md, "The four acts") ---------------------------------------------

export interface StoryChapter { id: string; data: Chapter }
/** Whose chapters, in the order the list shows them: each five's own, then its pair's, its home's and the game's. */
const OWNERS = ['party/', 'pair/', 'home/', 'story/'] as const
/** Played by the game's own flow, never offered: the first day, and the true ending, which the shell offers once all six sides are lit. */
const ELSEWHERE: ReadonlySet<string> = new Set(['story/first-day', 'story/true-ending'])

/** Every chapter the pack has, released or golden: the pack decides which. */
export async function chaptersOf(library: Library): Promise<StoryChapter[]> {
  const listed = (await Promise.all(OWNERS.map((prefix) => library.list(prefix.slice(0, -1)).catch(() => [])))).flat().filter((p) => p.kind === 'chapter')
  const found = await Promise.all([...new Set(listed.map((p) => p.id))].map(async (id) => ({ id, data: (await library.find(id, 'chapter').catch(() => undefined))?.data })))
  return found.filter((c): c is StoryChapter => !!c.data?.steps.length)
}
/** Whether something's behind you: a scene that ended, or a chapter whose last scene has, as the engine's `isDone` says. */
export function doneIn(chapters: readonly StoryChapter[], story: StoryState | undefined): (id: string) => boolean {
  const by = new Map(chapters.map((c) => [c.id, c.data]))
  return (id) => hasPlayed(story, id) || (by.has(id) && hasPlayed(story, by.get(id)!.steps.at(-1)!.scene))
}
export interface OpenChapter { id: string; title: string; act: Chapter['act']; scene: string; heroine: string | undefined; begun: boolean }
/** The chapters that can be played now: every one whose requirements are behind you and that isn't over, a begun one first.
 * Never on a date: nothing here reads the calendar. */
export function openChapters(chapters: readonly StoryChapter[], story: StoryState | undefined): OpenChapter[] {
  const done = doneIn(chapters, story), owner = (id: string) => OWNERS.findIndex((o) => id.startsWith(o))
  return chapters.filter((c) => !ELSEWHERE.has(c.id) && !done(c.id) && c.data.after.every(done)).map((c) => {
    const next = c.data.steps.find((s) => !hasPlayed(story, s.scene))!
    return { id: c.id, title: c.data.title, act: c.data.act, scene: next.scene, heroine: c.data.cast[0], begun: next !== c.data.steps[0] }
  }).sort((a, b) => Number(b.begun) - Number(a.begun) || a.act - b.act || owner(a.id) - owner(b.id) || a.id.localeCompare(b.id, 'en', { numeric: true }))
}
/** A chapter plays its scenes one after another: the next one after `scene`, if its chapter isn't over. A chapter never runs on
 * into the next by itself. */
export function nextInChapter(chapters: readonly StoryChapter[], story: StoryState | undefined, scene: string): { scene: string; heroine: string | undefined } | undefined {
  const chapter = chapters.find((c) => c.data.steps.some((s) => s.scene === scene))
  if (!chapter || ELSEWHERE.has(chapter.id)) return undefined
  const at = chapter.data.steps.findIndex((s) => s.scene === scene), next = chapter.data.steps.slice(at + 1).find((s) => !hasPlayed(story, s.scene))
  return next ? { scene: next.scene, heroine: chapter.data.cast[0] } : undefined
}
/** The act a chapter is in, as the list says it. */
export const actName = (act: Chapter['act']): string => (['Before the road', 'Act I', 'Act II', 'Act III', 'Act IV', 'The ending'] as const)[act]

/** Who fights a chapter's battle, and where (docs/story.md, "What each chapter fights"): its five, its five's kingdom, the fight its
 * foes ask for, and the sister five in the second row when it's ten side by side. `heroine` is whoever's scene it is. */
export async function chapterFight(library: Library, word: string, heroine: string | undefined): Promise<{ encounter: string; party: string[]; partners?: Record<string, string>; allies?: string[] } | undefined> {
  const at = chapterBattle(word)
  if (!at) return undefined
  const chapter = (await library.find(at.chapter, 'chapter').catch(() => undefined))?.data, parties = await partiesOf(library)
  const mine = heroine ? parties.find((p) => p.members.includes(heroine)) : undefined
  const five = at.owner === 'party' ? parties.find((p) => p.number === Number(at.who))
    : at.owner === 'pair' ? parties.find((p) => p.pair === Number(at.who) && p.members.includes(chapter?.cast[0] ?? '')) ?? parties.find((p) => p.pair === Number(at.who))
      : parties.find((p) => p.members.includes(chapter?.cast[0] ?? heroine ?? '')) ?? mine ?? parties[0]
  const party = chapter?.cast.length === 5 ? [...chapter.cast] : five?.members.slice(0, 5) ?? (heroine ? [heroine] : [])
  const kingdom: Kingdom = at.owner === 'home' ? kingdomOf(at.who) : kingdomOf(five?.home)
  const encounter = encounterFor(word, five?.home, { foes: chapter?.foes ?? [], kingdom })
  const sister = five?.sister === undefined ? undefined : parties.find((p) => p.number === five.sister)
  const partners = fightsAsTen(encounter) && sister?.members.length === party.length ? Object.fromEntries(party.map((id, i) => [id, sister.members[i]!])) : undefined
  // In Act IV, the Lieutenants and Heralds the chapter names among its foes are the allies its story calls (docs/foes.md, "Allies").
  const allies = alliesNamed(encounter, chapter?.foes ?? [])
  return { encounter, party, ...(partners && { partners }), ...(allies.length && { allies }) }
}

/** The allies a chapter's story names: the Lieutenants and Heralds among its foes, in an Act IV fight, two at most. The rules call
 * only those freed whose fate is `ally`. */
export const alliesNamed = (encounter: string, foes: readonly string[]): string[] =>
  isActFour(encounter) ? foes.filter((slot) => ['lieutenant', 'herald'].includes(slotOf(slot)?.rank ?? '')).slice(0, 2) : []

