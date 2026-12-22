// Stand-in music and effects, made with oscillators until Stand-in Art's files land. It answers to the names in
// docs/rpg/definition.md ("The moments that need a sound"), in uma-engine's slot form, so the engine's player can take over
// without a word changing here. Chimes are G major pentatonic and fights are E minor: the same five notes.
//
// Sound is off: the owner set it aside on 21 December 2026, to come back to. SOUND_ON is the one switch. While it's off nothing is
// made, nothing plays and there's no mute button, so every moment has to read without it.
export const SOUND_ON: boolean = false

export type SoundSlot = `${'music' | 'place' | 'effect' | 'ui'}/${string}`
export interface Sounds {
  play(slot: SoundSlot): void
  music(slot: SoundSlot | undefined): void
  /** How many of the music's layers are playing, from 1. */
  layers(n: number): void
  /** The music holds its breath, for a Break. */
  hush(ms: number): void
  mute(on: boolean): void
  close(): void
}

const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12)
type Wave = OscillatorType
/** A tune: beats a minute, steps to a beat, and its layers of [midi, or 0 for a rest] a step. */
interface Tune { bpm: number; layers: readonly { wave: Wave; gain: number; long: number; cut?: number; steps: readonly number[] }[]; drums?: { from: number; kick: string; snare: string; hat: string } }
const TUNES: Readonly<Record<string, Tune>> = {
  'music/street': {
    bpm: 104,
    layers: [
      { wave: 'triangle', gain: 0.11, long: 1.6, steps: [43, 0, 50, 0, 47, 0, 50, 0, 40, 0, 47, 0, 43, 0, 47, 0, 45, 0, 52, 0, 48, 0, 52, 0, 38, 0, 45, 0, 42, 0, 45, 0] },
      { wave: 'sawtooth', gain: 0.045, long: 1.1, cut: 1900, steps: [67, 0, 69, 71, 74, 0, 71, 69, 67, 0, 64, 0, 62, 64, 67, 0, 69, 0, 71, 72, 71, 69, 67, 64, 62, 0, 66, 0, 67, 0, 0, 0] },
    ],
    drums: { from: 0, kick: 'x...x...', snare: '..x...x.', hat: '........' },
  },
  'music/fight': {
    bpm: 152,
    layers: [
      { wave: 'triangle', gain: 0.17, long: 0.9, steps: [40, 40, 52, 40, 43, 40, 52, 47, 40, 40, 52, 40, 45, 43, 42, 38, 36, 36, 48, 36, 40, 36, 48, 43, 38, 38, 50, 38, 42, 38, 50, 47] },
      { wave: 'sawtooth', gain: 0.05, long: 1, cut: 2300, steps: [76, 0, 74, 71, 0, 71, 74, 76, 79, 0, 76, 0, 74, 71, 69, 0, 72, 0, 71, 67, 0, 67, 71, 72, 74, 0, 78, 0, 81, 78, 74, 71] },
      { wave: 'square', gain: 0.022, long: 1.8, cut: 1500, steps: [64, 0, 67, 0, 71, 0, 67, 0, 64, 0, 67, 0, 71, 0, 67, 0, 60, 0, 64, 0, 67, 0, 64, 0, 62, 0, 66, 0, 69, 0, 66, 0] },
      { wave: 'sawtooth', gain: 0.034, long: 0.7, cut: 3400, steps: [88, 86, 83, 86, 88, 86, 83, 79, 88, 86, 83, 86, 91, 88, 86, 83, 84, 83, 79, 83, 84, 83, 79, 76, 86, 83, 81, 83, 86, 90, 93, 95] },
    ],
    drums: { from: 0, kick: 'x..xx..x', snare: '..x...x.', hat: 'xxxxxxxx' },
  },
  // The street's tune, walking.
  'music/road': {
    bpm: 112,
    layers: [
      { wave: 'triangle', gain: 0.12, long: 1.5, steps: [43, 0, 47, 50, 0, 47, 43, 0, 48, 0, 52, 55, 0, 52, 48, 0, 45, 0, 48, 52, 0, 48, 45, 0, 50, 0, 54, 57, 0, 54, 50, 0] },
      { wave: 'sawtooth', gain: 0.036, long: 1.3, cut: 1700, steps: [71, 0, 0, 74, 0, 0, 79, 0, 76, 0, 0, 74, 0, 71, 0, 0, 72, 0, 0, 76, 0, 0, 74, 0, 71, 0, 69, 0, 0, 0, 0, 0, 67, 0, 0, 71, 0, 0, 74, 0, 76, 0, 79, 0, 76, 0, 74, 0, 72, 0, 71, 0, 69, 0, 67, 0, 67, 0, 0, 0, 0, 0, 0, 0] },
    ],
    drums: { from: 0, kick: 'x..x..x.', snare: '......x.', hat: '........' },
  },
  'music/night': {
    bpm: 84,
    layers: [
      { wave: 'triangle', gain: 0.12, long: 2.4, steps: [40, 0, 47, 0, 52, 0, 47, 0, 36, 0, 43, 0, 48, 0, 43, 0, 43, 0, 50, 0, 55, 0, 50, 0, 38, 0, 45, 0, 50, 0, 45, 0] },
      { wave: 'triangle', gain: 0.05, long: 2, steps: [0, 0, 76, 0, 0, 74, 0, 71, 0, 0, 0, 0, 72, 0, 71, 0, 0, 0, 74, 0, 0, 71, 0, 67, 0, 0, 69, 0, 0, 0, 0, 0] },
    ],
  },
  'music/won': { bpm: 132, layers: [{ wave: 'sawtooth', gain: 0.06, long: 1.3, cut: 2600, steps: [67, 71, 74, 79, 0, 74, 79, 83, 0, 81, 79, 76, 79, 0, 0, 0] }, { wave: 'triangle', gain: 0.15, long: 1.8, steps: [43, 0, 47, 0, 48, 0, 50, 0, 43, 0, 50, 0, 43, 0, 0, 0] }], drums: { from: 0, kick: 'x.x.x.x.', snare: '....x..x', hat: 'xxxxxxxx' } },
  'music/lost': { bpm: 92, layers: [{ wave: 'square', gain: 0.03, long: 1.2, cut: 1300, steps: [67, 0, 66, 0, 64, 0, 62, 0, 59, 0, 0, 0, 55, 0, 0, 0] }] },
}
const ONCE = new Set(['music/won', 'music/lost'])

const SILENT: Sounds = { play() {}, music() {}, layers() {}, hush() {}, mute() {}, close() {} }

export function createSounds(on = SOUND_ON): Sounds {
  if (!on) return SILENT
  let ctx: AudioContext | undefined, music: GainNode | undefined, effects: GainNode | undefined, hiss: AudioBuffer | undefined
  let muted = false, tune: Tune | undefined, name: SoundSlot | undefined, layer = 1, at = 0, step = 0, timer = 0, closed = false

  function wake(): AudioContext | undefined {
    if (closed) return undefined
    try {
      if (!ctx) {
        ctx = new AudioContext()
        const out = ctx.createDynamicsCompressor()
        out.connect(ctx.destination)
        music = ctx.createGain(); effects = ctx.createGain(); music.connect(out); effects.connect(out)
        effects.gain.value = 0.9
        hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
        volume()
      }
      if (ctx.state === 'suspended' && document.visibilityState === 'visible') void ctx.resume()
    } catch { closed = true }
    return ctx
  }
  const volume = () => { if (ctx && music && effects) { music.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.1); effects.gain.setTargetAtTime(muted ? 0 : 0.9, ctx.currentTime, 0.02) } }

  function tone(midi: number, long: number, o: { wave?: Wave; gain?: number; to?: number; wait?: number; cut?: number; into?: AudioNode; start?: number } = {}): void {
    if (!ctx || !effects) return
    const t = (o.start ?? ctx.currentTime) + (o.wait ?? 0), osc = ctx.createOscillator(), g = ctx.createGain()
    osc.type = o.wave ?? 'triangle'; osc.frequency.setValueAtTime(hz(midi), t)
    if (o.to) osc.frequency.exponentialRampToValueAtTime(hz(o.to), t + long)
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.gain ?? 0.15, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + long)
    let last: AudioNode = osc
    if (o.cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut; osc.connect(f); last = f }
    last.connect(g).connect(o.into ?? effects); osc.start(t); osc.stop(t + long + 0.03)
  }
  function noise(long: number, cut: number, gain: number, o: { type?: BiquadFilterType; to?: number; wait?: number; into?: AudioNode; start?: number } = {}): void {
    if (!ctx || !hiss || !effects) return
    const t = (o.start ?? ctx.currentTime) + (o.wait ?? 0), src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    src.buffer = hiss; src.loop = true; f.type = o.type ?? 'bandpass'; f.frequency.setValueAtTime(cut, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + long)
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long)
    src.connect(f).connect(g).connect(o.into ?? effects); src.start(t, Math.random() * 0.5); src.stop(t + long + 0.02)
  }
  const bell = (midi: number, gain: number, long: number) => { tone(midi, long, { wave: 'sine', gain }); tone(midi + 12, long * 0.7, { wave: 'sine', gain: gain * 0.45 }); tone(midi + 19, long * 0.4, { wave: 'sine', gain: gain * 0.22 }) }

  const EFFECTS: Readonly<Record<string, () => void>> = {
    'ui/turn.pick': () => tone(79, 0.06, { gain: 0.07 }),
    'effect/turn.hers': () => { tone(74, 0.09, { gain: 0.06 }); tone(79, 0.14, { gain: 0.06, wait: 0.06 }) },
    'effect/turn.confirm': () => tone(67, 0.09, { wave: 'square', gain: 0.05 }),
    'effect/focus.gain': () => tone(83, 0.16, { wave: 'sine', gain: 0.07 }),
    'effect/focus.1': () => tone(71, 0.25, { gain: 0.13 }),
    'effect/focus.2': () => { tone(74, 0.3, { gain: 0.14 }); tone(86, 0.2, { wave: 'sine', gain: 0.05 }) },
    'effect/focus.3': () => { tone(79, 0.7, { gain: 0.15 }); tone(91, 0.6, { wave: 'sine', gain: 0.07 }); tone(74, 0.7, { gain: 0.08 }) },
    'effect/hit.axe': () => { noise(0.14, 900, 0.5, { to: 200 }); tone(40, 0.16, { gain: 0.3, to: 28 }) },
    'effect/hit.sword': () => { noise(0.09, 5200, 0.35, { to: 2400, type: 'highpass' }); tone(52, 0.09, { gain: 0.15, to: 40 }) },
    'effect/hit.lance': () => { noise(0.07, 3000, 0.35); tone(45, 0.12, { gain: 0.22, to: 33 }) },
    'effect/hit.bow': () => { noise(0.05, 2600, 0.3); tone(64, 0.07, { wave: 'square', gain: 0.06, to: 52 }) },
    'effect/hit.fist': () => { noise(0.08, 500, 0.6); tone(38, 0.13, { gain: 0.32, to: 26 }) },
    'effect/cast.fire': () => { noise(0.4, 400, 0.4, { to: 2200 }); tone(43, 0.3, { wave: 'sawtooth', gain: 0.07, to: 55, cut: 900 }) },
    'effect/cast.ice': () => [91, 86, 95, 98].forEach((m, i) => tone(m, 0.22, { wave: 'sine', gain: 0.07, wait: i * 0.035 })),
    'effect/cast.lightning': () => { noise(0.22, 6000, 0.45, { to: 500, type: 'highpass' }); tone(76, 0.18, { wave: 'sawtooth', gain: 0.07, to: 40 }) },
    'effect/cast.light': () => [79, 83, 86, 91].forEach((m, i) => tone(m, 0.4, { wave: 'sine', gain: 0.07, wait: i * 0.03 })),
    'effect/cast.dark': () => { tone(35, 0.45, { wave: 'sawtooth', gain: 0.12, to: 47, cut: 600 }); tone(41, 0.45, { wave: 'sine', gain: 0.14, to: 30 }) },
    'effect/hit.weak': () => bell(86, 0.16, 0.42),
    'effect/hit.dull': () => { tone(45, 0.1, { gain: 0.22, to: 38 }); noise(0.05, 700, 0.3) },
    'effect/shield.chip.1': () => { noise(0.1, 1500, 0.4); bell(79, 0.1, 0.25) },
    'effect/shield.chip.2': () => { noise(0.1, 1700, 0.4); bell(81, 0.1, 0.25) },
    'effect/shield.chip.3': () => { noise(0.1, 1900, 0.4); bell(83, 0.11, 0.25) },
    'effect/shield.chip.4': () => { noise(0.1, 2200, 0.45); bell(86, 0.12, 0.3) },
    'effect/break': () => { noise(0.6, 5200, 0.7, { to: 300, type: 'highpass' }); noise(0.35, 240, 0.9, { to: 60, type: 'lowpass' }); tone(31, 0.6, { gain: 0.4, to: 22 }); [98, 95, 91, 86, 83].forEach((m, i) => tone(m, 0.25, { wave: 'sine', gain: 0.06, wait: 0.04 + i * 0.05 })) },
    'effect/foe.back': () => { tone(43, 0.12, { wave: 'square', gain: 0.07 }); tone(47, 0.2, { wave: 'square', gain: 0.07, wait: 0.1 }) },
    'effect/foe.windup': () => { tone(38, 1.1, { wave: 'sawtooth', gain: 0.08, to: 57, cut: 800 }); noise(0.9, 300, 0.12, { to: 900 }) },
    'effect/foe.blow': () => { tone(33, 0.3, { gain: 0.42, to: 22 }); noise(0.2, 400, 0.6, { to: 90, type: 'lowpass' }) },
    'effect/splash': () => { noise(0.75, 1800, 0.65, { to: 350, type: 'lowpass' }); noise(0.4, 5000, 0.25, { wait: 0.08, to: 1800 }); [59, 64, 57, 62].forEach((m, i) => tone(m, 0.09, { wave: 'sine', gain: 0.07, to: m + 9, wait: 0.2 + i * 0.09 })) },
    'effect/hurt': () => { tone(52, 0.14, { wave: 'square', gain: 0.07, to: 40 }); noise(0.09, 800, 0.35) },
    'effect/kneel': () => { tone(55, 0.5, { gain: 0.14, to: 43 }); tone(43, 0.7, { gain: 0.12, wait: 0.12, to: 31 }) },
    'effect/foe.down': () => { tone(50, 0.16, { gain: 0.16, to: 38 }); tone(74, 0.3, { wave: 'sine', gain: 0.07, wait: 0.1 }) },
    'effect/guard.up': () => { noise(0.07, 500, 0.4); tone(55, 0.14, { wave: 'square', gain: 0.06 }); tone(62, 0.18, { wave: 'square', gain: 0.05, wait: 0.05 }) },
    'effect/guard.hit': () => { noise(0.1, 2600, 0.35); tone(48, 0.16, { gain: 0.26, to: 41 }) },
    'effect/heal': () => [67, 71, 74, 79].forEach((m, i) => tone(m, 0.35, { wave: 'sine', gain: 0.08, wait: i * 0.06 })),
    'effect/buff': () => [55, 62, 67, 71].forEach((m, i) => { tone(m, 0.22, { wave: 'square', gain: 0.05, wait: i * 0.07 }); noise(0.05, 300, 0.4, { wait: i * 0.07 }) }),
    'effect/step.dirt': () => noise(0.05, 420, 0.13, { to: 200 }),
    'effect/foe.sees-you': () => { tone(76, 0.1, { wave: 'square', gain: 0.07 }); tone(83, 0.22, { wave: 'square', gain: 0.07, wait: 0.09 }) },
    'effect/you.surprise-her': () => { tone(62, 0.09, { wave: 'square', gain: 0.07 }); tone(74, 0.09, { wave: 'square', gain: 0.07, wait: 0.07 }); tone(86, 0.3, { wave: 'square', gain: 0.07, wait: 0.14 }) },
    'effect/find': () => [74, 79, 83, 86].forEach((m, i) => tone(m, 0.3, { gain: 0.1, wait: i * 0.08 })),
    'effect/chest': () => { noise(0.2, 700, 0.3, { to: 1500 }); [67, 71, 74, 79, 83].forEach((m, i) => tone(m, 0.4, { gain: 0.1, wait: 0.15 + i * 0.07 })) },
    'effect/coin': () => { tone(91, 0.08, { wave: 'square', gain: 0.05 }); tone(98, 0.3, { wave: 'square', gain: 0.05, wait: 0.06 }) },
    'effect/camp': () => { noise(0.8, 900, 0.16, { to: 300 }); [55, 62, 67].forEach((m, i) => tone(m, 1.2, { wave: 'sine', gain: 0.07, wait: i * 0.12 })) },
    'effect/gate': () => { tone(38, 0.9, { wave: 'sawtooth', gain: 0.07, to: 50, cut: 700 }); noise(0.12, 300, 0.5, { wait: 0.95 }) },
    'effect/crown.ring': () => { bell(79, 0.24, 2.4); bell(86, 0.1, 1.8) },
  }

  const hit = (row: string, i: number) => row[i % row.length] === 'x'
  function schedule(): void {
    if (!ctx || !music || !tune) return
    const long = 60 / tune.bpm / 2
    if (at < ctx.currentTime - 0.3) at = ctx.currentTime + 0.05
    while (at < ctx.currentTime + 0.18) {
      const n = Math.max(...tune.layers.map((l) => l.steps.length))
      if (name && ONCE.has(name) && step >= n) { tune = undefined; return }
      tune.layers.forEach((l, i) => {
        const midi = l.steps[step % l.steps.length]!
        if (midi && (i < layer || ONCE.has(name!))) tone(midi, long * l.long, { wave: l.wave, gain: l.gain, start: at, into: music!, ...(l.cut && { cut: l.cut }) })
      })
      const d = tune.drums
      if (d) {
        if (hit(d.kick, step)) tone(36, 0.14, { gain: 0.3, to: 24, start: at, into: music })
        if (hit(d.snare, step)) noise(0.09, 1700, 0.2, { start: at, into: music })
        if (hit(d.hat, step) && layer > 1) noise(0.025, 8000, 0.09, { type: 'highpass', start: at, into: music })
      }
      step++; at += long
    }
  }
  const hush = () => { if (document.visibilityState === 'hidden') void ctx?.suspend(); else void ctx?.resume() }
  document.addEventListener('visibilitychange', hush)

  return {
    play(slot) { if (!muted && wake()) EFFECTS[slot]?.() },
    music(slot) {
      if (slot === name) return
      name = slot; tune = slot ? TUNES[slot] : undefined; step = 0; layer = 1
      if (wake() && ctx) at = ctx.currentTime + 0.06
      clearInterval(timer)
      if (tune) timer = window.setInterval(schedule, 60)
    },
    layers(n) { layer = n },
    hush(ms) { if (!ctx || !music || muted) return; const t = ctx.currentTime; music.gain.cancelScheduledValues(t); music.gain.setValueAtTime(0.0001, t); music.gain.setTargetAtTime(0.7, t + ms / 1000, 0.05) },
    mute(on) { muted = on; wake(); volume() },
    close() { closed = true; clearInterval(timer); document.removeEventListener('visibilitychange', hush); void ctx?.close() },
  }
}
