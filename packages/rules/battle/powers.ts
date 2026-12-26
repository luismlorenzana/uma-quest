// The ten powers (docs/foes.md): who's who, by the canon's ninety slots, and a lead foe's sheet as a pack holds it.
import type { HeroineId } from './contracts'
import { ARMS, ARTS, type Kind } from './kinds'

export const POWERS = ['horde', 'covenant', 'dominion', 'tails', 'ember', 'velvet', 'umbral', 'rime', 'fang', 'thorn'] as const
export type Power = typeof POWERS[number]
export const HOOKS = {
  horde: 'dare', covenant: 'offer', dominion: 'song', tails: 'faces', ember: 'treasure', velvet: 'dance', umbral: 'hide', rime: 'proposal', fang: 'chase', thorn: 'swap',
} as const satisfies Record<Power, string>
export type Rank = 'queen' | 'herald' | 'lieutenant'
/** A court's two peoples: the outer one raids, and the inner one holds the capital. */
const COURTS = {
  arclight: ['horde', 'covenant'], nacre: ['dominion', 'tails'], cindervale: ['ember', 'velvet'], 'far-meridian': ['umbral', 'rime'], virelai: ['fang', 'thorn'],
} as const satisfies Record<string, readonly [Power, Power]>
export interface Slot { id: string; power: Power; rank: Rank; n: number }
const RANKS = [['queen', 1], ['herald', 3], ['lieutenant', 5]] as const
/** The ninety: nine a power. */
export const SLOTS: readonly Slot[] = Object.entries(COURTS).flatMap(([court, powers]) => powers.flatMap((power, i) => RANKS.flatMap(([rank, many]) =>
  Array.from({ length: many }, (_, n) => ({ id: [court, i ? 'inner' : 'outer', rank === 'queen' ? rank : `${rank}-${n + 1}`].join('.'), power, rank, n: n + 1 })))))
export const slotOf = (id: string): Slot | undefined => SLOTS.find((s) => s.id === id)

/** What becomes of her once she's beaten: the canon's list. */
export const FATES = ['ally', 'won-over', 'sent-home', 'court', 'waits'] as const
export type Fate = typeof FATES[number]
export const THREADS = ['blood', 'debt', 'wrong', 'love', 'rivalry', 'secret'] as const
export interface FoeSheet { weak: readonly Kind[]; fate: Fate; threads: readonly { heroine: HeroineId; kind: typeof THREADS[number] }[] }
declare module '@luismlorenzana/uma-engine' {
  interface PieceKinds { 'foe-sheet': FoeSheet }
}

const KINDS: readonly unknown[] = [...ARMS, ...ARTS]
/** What's wrong with one, in words for whoever wrote it. */
export function foeSheetProblems(slot: string, data: unknown): string[] {
  const row = (data ?? {}) as Partial<Record<keyof FoeSheet, unknown>>
  const weak: unknown[] = Array.isArray(row.weak) ? row.weak : [], threads = Array.isArray(row.threads) ? (row.threads as Partial<FoeSheet['threads'][number]>[]) : null
  return [
    ...(slotOf(slot) ? [] : [`${slot} isn't one of the ninety slots`]),
    ...(weak.length >= 3 && weak.length <= 5 && new Set(weak).size === weak.length && weak.every((k) => KINDS.includes(k)) ? [] : ['weak is three to five different kinds of hit']),
    ...((FATES as readonly unknown[]).includes(row.fate) ? [] : [`fate is one of ${FATES.join(', ')}`]),
    ...(threads?.every((t) => typeof t?.heroine === 'string' && (THREADS as readonly unknown[]).includes(t.kind)) ? [] : [`threads is a list of { heroine, kind }, and a kind is one of ${THREADS.join(', ')}`]),
  ]
}
/** Hers from the pack, or one dealt from her slot: always the same. */
export function foeSheetOf(slot: string, sheets: Readonly<Record<string, FoeSheet>> = {}): FoeSheet {
  const known = Object.hasOwn(sheets, slot) ? sheets[slot] : undefined
  if (known) return known
  let h = 0x811c9dc5
  for (let i = 0; i < slot.length; i++) h = Math.imul(h ^ slot.charCodeAt(i), 0x01000193) >>> 0
  const a = h % 5, b = Math.floor(h / 5) % 5
  return { weak: [ARMS[a]!, ARMS[(a + 2) % 5]!, ARTS[b]!, ARTS[(b + 3) % 5]!], fate: FATES[Math.floor(h / 25) % 4]!, threads: [] }
}
