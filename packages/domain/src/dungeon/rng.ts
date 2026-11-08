// Seeded randomness for the generator (Q10, DN6, DN7): the same inputs give the same numbers on every device.

/** A 32-bit hash of integers (a murmur-style finalizer over each part). */
export function mix(...parts: number[]): number {
  let h = 0x9e3779b9
  for (const p of parts) {
    let k = Math.imul(p | 0, 0xcc9e2d51)
    k = (k << 15) | (k >>> 17)
    h ^= Math.imul(k, 0x1b873593)
    h = Math.imul((h << 13) | (h >>> 19), 5) + 0xe6546b64
  }
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

export interface Rng {
  /** A float in [0, 1). */
  next(): number
  /** An integer in [0, n). */
  int(n: number): number
  /** One item, by weight. */
  weighted<T>(items: readonly T[], weight: (t: T) => number): T
  /** A shuffled copy. */
  shuffle<T>(items: readonly T[]): T[]
}

/** Mulberry32 over a seed. */
export function rng(seed: number): Rng {
  let a = seed >>> 0
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
  const int = (n: number): number => Math.floor(next() * n)
  return {
    next, int,
    weighted(items, weight) {
      const total = items.reduce((s, t) => s + weight(t), 0)
      let r = next() * total
      for (const t of items) { r -= weight(t); if (r < 0) return t }
      return items.at(-1)!
    },
    shuffle(items) {
      const out = [...items]
      for (let i = out.length - 1; i > 0; i--) { const j = int(i + 1); [out[i], out[j]] = [out[j]!, out[i]!] }
      return out
    },
  }
}

/** The seed of a dungeon's `n`th fight on a floor (DN7): a run saved without its map still meets the same foes. */
export const fightSeed = (dungeonSeed: number, floor: number, fight: number): number => mix(dungeonSeed, floor, fight, 0x46494748)
