// How an adult traveler moves in a fight (Q45, D38 call 9: motion is code on keys). Each fight action is a run of her
// twelve poses with the timings of Q44's and Q46's approved animatics (q46-motion.mjs), the format's events on its frames,
// and the small moves code adds: a breath at rest, the lunge to her target and back, the step into a spell, the recoil.
// Her face on a locked head follows the moment and her personality. Pure, so the timings are tested.

/** One action: its poses and times (ms at 1×), the frame its hit lands on, and the frames a guard or a fall holds. */
export interface KeyAction {
  loop?: boolean
  frames: readonly (readonly [pose: string, ms: number])[]
  impact?: number
  release?: number
  hold?: readonly [number, number]
  repeat?: readonly [number, number]
}

const SWING: KeyAction = { frames: [['windup', 180], ['strike', 90], ['follow', 160], ['ready', 270]], impact: 1, repeat: [1, 2] }

/** Every action the fight stage asks for (format.md §7.1 names), on her keys. */
export const KEY_ACTIONS: Record<string, KeyAction> = {
  idle: { loop: true, frames: [['ready', 2400]] },
  weary: { loop: true, frames: [['weary', 3600]] },
  swing: SWING,
  // The thrust and shot families are Q46's still to draw (D38 call 6): a lance or a bow swings until then.
  thrust: SWING,
  shoot: SWING,
  cast: { frames: [['cast-charge', 300], ['cast-release', 220], ['ready', 200]], release: 1 },
  limit: { frames: [['windup', 160], ['limit', 430], ['follow', 180], ['ready', 300]], release: 1 },
  guard: { frames: [['guard', 900]], hold: [0, 0] },
  hurt: { frames: [['hurt', 240]] },
  down: { frames: [['ready', 100], ['hurt', 140], ['down', 1200]], hold: [2, 2] },
  victory: { frames: [['ready', 150], ['victory', 1400]], hold: [1, 1] },
}

/** The actions as the atlas player takes them (format.md §6's events). */
export function playerActions(): Record<string, { loop: boolean; frames: { ms: number; pose: string }[]; events: Record<string, unknown> }> {
  return Object.fromEntries(Object.entries(KEY_ACTIONS).map(([name, a]) => [name, {
    loop: !!a.loop,
    frames: a.frames.map(([pose, ms]) => ({ pose, ms })),
    events: { ...(a.impact !== undefined ? { impact: a.impact } : {}), ...(a.release !== undefined ? { release: a.release } : {}), ...(a.hold ? { hold: a.hold } : {}), ...(a.repeat ? { repeat: a.repeat } : {}) },
  }]))
}

const ease = (x: number) => 1 - (1 - Math.max(0, Math.min(1, x))) ** 3

/** Where she is in her act: `travel` is the share of the way to her target (0 home, 1 there); `dx`, `dy` are texels
 * (x toward her back, y up); `alpha` her opacity. */
export interface KeyMotion { travel: number; dx: number; dy: number; alpha: number }

const STILL: KeyMotion = { travel: 0, dx: 0, dy: 0, alpha: 1 }
/** The share of the lunge the follow-through gives back (the animatic's 50 px of 300). */
const SETTLE = 50 / 300

/**
 * Her motion in an action: `index` and `progress` (0–1) are the frame and how far into it she is, `time` the ms since the
 * action began. Reduced motion keeps her still and home (CR11).
 */
export function sampleMotion(action: string, index: number, progress: number, time: number, reduced: boolean): KeyMotion {
  if (reduced) return STILL
  const p = progress
  switch (action) {
    case 'idle': return { ...STILL, dy: Math.sin((time / 2400) * Math.PI * 2) * 2 }
    case 'weary': return { ...STILL, dy: Math.sin((time / 3600) * Math.PI * 2) * 3 }
    case 'swing': case 'thrust': case 'shoot':
      if (index === 0) return p < 0.45 ? { ...STILL, dx: 12 * ease(p / 0.45) } : { ...STILL, travel: ease((p - 0.45) / 0.55), dx: 12 * (1 - ease((p - 0.45) / 0.55)) }
      if (index === 1) return { ...STILL, travel: 1 }
      if (index === 2) return { ...STILL, travel: 1 - SETTLE * ease(p) }
      return { ...STILL, travel: (1 - SETTLE) * (1 - ease(p)) }
    case 'cast': return index === 1 ? { ...STILL, dx: -18 } : STILL
    case 'limit':
      if (index === 1) return { ...STILL, dx: -100 * ease(p) }
      if (index === 2) return { ...STILL, dx: -100 }
      if (index === 3) return { ...STILL, dx: -100 * (1 - ease(p)) }
      return STILL
    case 'hurt': return { ...STILL, dx: 36 * (1 - p) }
    case 'down': return index === 2 ? { ...STILL, alpha: 1 - 0.12 * ease(Math.min(1, (time - 240) / 600)) } : STILL
    case 'victory': return index === 1 && time < 150 + 470 ? { ...STILL, dy: 6 * Math.sin(Math.min(1, (time - 150) / 470) * Math.PI) } : STILL
    default: return STILL
  }
}

/** Her face on a locked pose (D38 call 7): the moment's expression, her personality's at the strike. */
export function keyExpression(pose: string, archetype: string): string {
  switch (pose) {
    case 'windup': return archetype === 'fiery' || archetype === 'proud' ? 'shout' : 'focus'
    case 'cast-charge': case 'guard': return 'focus'
    case 'weary': return 'weary'
    case 'victory': return archetype === 'timid' ? 'smile' : archetype === 'serious' ? 'default' : 'smile'
    default: return 'default'
  }
}

/** How often she blinks for her personality (archetypes.json: quick, slow, rare), as a rate on the blink clock. */
export function blinkRate(archetype: string): number {
  if (archetype === 'cheery' || archetype === 'mischievous') return 1.25
  if (archetype === 'serious') return 0.6
  if (archetype === 'timid' || archetype === 'proud' || archetype === 'laid-back') return 0.8
  return 1
}

/** How long an action plays at 1×, once through (a loop's or a hold's last frame counted once). */
export const actionMs = (name: string): number => (KEY_ACTIONS[name]?.frames ?? []).reduce((n, [, ms]) => n + ms, 0)
