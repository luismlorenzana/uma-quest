// docs/rpg/definition.md, "Losing, and how hard it is": losing is a scene. When all five kneel the power wins in its own way: one
// picture and two lines, new ones the first few times. The picture is a code-drawn stand-in in the power's colours until art
// exists, and the lines are the named foe's own (`foe/<slot>/losing/<n>`) over the first three losses, then the power's.
import type { Fight, Power } from '@quest/rules/battle'
import type { Lines } from './lines'

/** Each power's two colours, for its banner over the five. */
export const POWER_COLOURS: Readonly<Record<Power, readonly [string, string]>> = {
  horde: ['#5b5f66', '#b3261e'], covenant: ['#b08a2e', '#2b2440'], dominion: ['#e0705a', '#1f6f86'], tails: ['#e9b43a', '#d8642a'], ember: ['#c2361f', '#f2b134'],
  velvet: ['#6a2a5e', '#e48aa8'], umbral: ['#1e2340', '#8a6ad8'], rime: ['#9fd2ea', '#f4fbff'], fang: ['#2f5a34', '#e8dcc0'], thorn: ['#b23a5a', '#3f6b3a'],
}
/** How many losses a named foe has her own lines for before the power's own take over. */
export const OWN_LOSSES = 3

/** The power that won, if one did: the boss's, or the first foe's with a power. */
export const winnerOf = (fight: Fight): Power | undefined => fight.foes.find((f) => f.boss)?.power ?? fight.foes.find((f) => f.power)?.power ?? undefined

/** The scene's two lines for this loss (counted from 0): hers for the first three, where the pack has them, and the power's own. */
export function losingLines(fight: Fight, lines: Pick<Lines, 'foe' | 'ending'>, losses: number): string[] {
  const named = fight.foes.find((f) => f.slot), hers = named && losses < OWN_LOSSES ? lines.foe(named, 'losing', losses) : undefined
  return [...(hers ? [`“${hers}”`] : []), lines.ending.lostText]
}

/** The power's banner planted over the five, kneeling. */
export function LossPicture({ power }: { power: Power | undefined }) {
  const [field, mark] = power ? POWER_COLOURS[power] : ['#7a5a3a', '#e8d6b0']
  return (
    <svg className="qf-loss" viewBox="0 0 160 70" role="img" aria-label="The five kneel under the banner" data-power={power ?? 'none'}>
      <rect x="0" y="58" width="160" height="12" fill="#6b4a32" />
      <rect x="78" y="6" width="3" height="54" fill="#3a2a1e" />
      <path d="M81 8 h40 l-8 10 l8 10 h-40 z" fill={field} />
      <circle cx="96" cy="18" r="5" fill={mark} />
      {[22, 40, 58, 104, 122].map((x) => <g key={x} fill="#4a3427"><circle cx={x} cy="44" r="5" /><path d={`M${x - 6} 58 q6 -12 12 0 z`} /></g>)}
    </svg>
  )
}
