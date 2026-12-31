// The same fight without WebGL: everybody's picture on a painted street, doing the same things in the same order. A phone that can't
// draw the big stage still plays the whole game, and so does a test.
import type { Fight } from '@quest/rules/battle'
import type { Glow, Landing, Raised, Stage } from '../director'
import { Playing, TALL, tallOf, type Drawn, type Pose } from './fighters'
import type { Cast } from './FightStage'

interface One { drawn: Drawn | undefined; play: Playing | null; tall: number; /** Where she stands, in shares of the picture. */ x: number; y: number; dx: number; fade: number; still: boolean; shield: number; flash: boolean }
export interface FlatStageOptions { canvas: HTMLCanvasElement; fight: Fight; cast: Cast; still?: boolean }

export class FlatStage implements Stage {
  speed = 1
  onFrame: (() => void) | null = null
  private readonly all = new Map<string, One>()
  private readonly g: CanvasRenderingContext2D | null
  private raf = 0
  private last = 0
  private light = 0
  private grey = false

  constructor(private readonly o: FlatStageOptions) {
    const { fight, cast } = o
    // With nothing to draw on there's nobody watching, so nothing's worth waiting for.
    let g: CanvasRenderingContext2D | null = null
    try { g = o.canvas.getContext('2d') } catch { /* nothing to draw on */ }
    this.g = g
    const one = (id: string, x: number, y: number, tall: number, shield: number): One => { const drawn = cast.of.get(id), is: One = { drawn, play: drawn ? new Playing(drawn.set) : null, tall, x, y, dx: 0, fade: 1, still: false, shield, flash: false }; this.all.set(id, is); return is }
    fight.heroines.forEach((h, i, { length }) => {
      const is = one(h.id, length > 1 ? 0.6 + (i * 0.33) / (length - 1) : 0.68, 0.77 - (i % 2) * 0.07, TALL.her, 0)
      if (h.hp <= 0) { is.still = true; is.play?.play('kneel') }
      if (h.away) is.fade = 0.4
    })
    fight.foes.forEach((f, i, { length }) => {
      const is = one(f.id, length > 1 ? 0.45 - (i * 0.38) / (length - 1) : 0.33, length > 4 ? 0.77 - (i % 2) * 0.24 : 0.76 - (i % 2) * 0.09, tallOf(f), f.shield)
      if (f.hp <= 0) { is.still = true; is.fade = f.fake || f.look === 'dimmed' ? 0 : 1; is.play?.play('down') } else if (f.broken) { is.still = true; is.play?.play('broken') }
      if (f.hidden) is.fade = 0.3
    })
    this.light = fight.light
  }
  start(): void {
    if (!this.g || this.raf) return
    const draw = (now: number) => { this.raf = requestAnimationFrame(draw); this.paint(Math.min(80, now - (this.last || now)) * this.speed); this.last = now; this.onFrame?.() }
    this.raf = requestAnimationFrame(draw)
  }
  stop(): void { cancelAnimationFrame(this.raf); this.raf = 0 }
  dispose(): void { this.stop() }
  resize(): void { /* it measures itself as it paints */ }
  place(id: string): { x: number; foot: number; head: number } | null {
    const is = this.all.get(id), { clientWidth: w, clientHeight: h } = this.o.canvas
    return is ? { x: (is.x + is.dx) * w, foot: is.y * h, head: is.y * h - is.tall * 0.12 * h } : null
  }

  wait(ms: number): Promise<void> { return new Promise((done) => { setTimeout(done, this.g ? ms / this.speed : 0) }) }
  settles(): Promise<void> { return Promise.resolve() }
  private who(id: string): One { return this.all.get(id)! }
  /** Ten side by side: her partner steps into her place. */
  async swaps(id: string, partner: string): Promise<void> {
    const was = this.all.get(id), drawn = this.o.cast.of.get(partner)
    if (!was) return
    this.all.delete(id)
    this.all.set(partner, { ...was, drawn, play: drawn ? new Playing(drawn.set) : null, still: false, fade: 0, dx: 0 })
    await this.wait(200)
  }
  private pose(id: string, pose: Pose): void { this.who(id).play?.play(pose) }
  private ready(id: string): void { if (!this.who(id).still) this.pose(id, 'ready') }
  private flash(id: string): void { const is = this.who(id); is.flash = true; void this.wait(160).then(() => { is.flash = false }) }

  async crownArrives(): Promise<void> { this.light = 1; await this.wait(900) }
  shines(light: number): void { this.light = light }
  async crownGives(to: string): Promise<void> { this.flash(to); this.light = 0; await this.wait(500) }
  async crownTaken(by: string): Promise<void> { this.flash(by); this.light = 0; await this.wait(420) }
  async approach(id: string, _kind: string, focus: number, foe: string): Promise<void> { const is = this.who(id); this.pose(id, 'windup'); is.dx = Math.min(0, this.who(foe).x + 0.13 - is.x) * 0.8; await this.wait(focus >= 3 ? 620 : 240) }
  async hit(id: string, foe: string, h: Landing): Promise<void> {
    this.pose(id, 'strike'); this.flash(foe)
    if (h.chipped) this.chips(foe)
    if (!this.who(foe).still) this.pose(foe, 'hurt')
    await this.wait(170 * (h.pace ?? 1))
  }
  async home(id: string): Promise<void> { this.who(id).dx = 0; this.ready(id); for (const f of this.o.fight.foes) this.ready(f.id); await this.wait(220) }
  async braces(id: string): Promise<void> { this.pose(id, 'guard'); await this.wait(260) }
  relax(id: string): void { this.ready(id) }
  async glows(whom: readonly string[], _what: Glow): Promise<void> { for (const id of whom) this.flash(id); await this.wait(360) }
  async flourish(id: string): Promise<void> { this.pose(id, 'win'); this.flash(id); await this.wait(1100); this.ready(id) }
  async strike(id: string, foe: string): Promise<void> { await this.approach(id, '', 3, foe); this.light = 3; this.flash(foe); await this.wait(900) }
  async crownsAll(ids: readonly string[]): Promise<void> { for (const id of ids) { this.pose(id, 'win'); this.flash(id) } await this.wait(700) }
  async breaks(foes: readonly string[]): Promise<void> {
    this.grey = true; await this.wait(330); this.grey = false
    for (const id of foes) { Object.assign(this.who(id), { shield: 0, still: true, fade: 1, dx: 0 }); this.pose(id, 'broken') }
    await this.wait(560)
  }
  async back(foe: string, shield: number): Promise<void> { Object.assign(this.who(foe), { still: false, shield }); this.pose(foe, 'ready'); await this.wait(260) }
  async beaten(foe: string): Promise<void> { Object.assign(this.who(foe), { still: true, shield: 0, dx: 0, fade: 1 }); this.pose(foe, 'down'); await this.wait(260) }
  /** One of the Dimmed comes apart: gone where she stood. */
  async comesApart(foe: string): Promise<void> { Object.assign(this.who(foe), { still: true, shield: 0, dx: 0, fade: 0 }); await this.wait(260) }
  async goes(foe: string, to: string): Promise<void> { const is = this.who(foe); this.pose(foe, 'strike'); is.dx = (to === 'crown' ? 0.86 : this.who(to).x - 0.13) - is.x; await this.wait(280) }
  async beckons(foe: string): Promise<void> { this.pose(foe, 'cast'); await this.wait(520); this.ready(foe) }
  async raises(foe: string, what: Raised): Promise<void> { this.pose(foe, 'lift'); if (what === 'vanish') this.who(foe).fade = 0.2; await this.wait(760) }
  async holds(foe: string): Promise<void> { this.pose(foe, 'lift'); await this.wait(520) }
  async lands(foe: string, _what: Raised, at: readonly string[]): Promise<void> { this.pose(foe, 'strike'); this.who(foe).fade = 1; await this.wait(330); for (const id of at) this.flash(id) }
  hurts(id: string): void { if (this.who(id).still) return; this.pose(id, 'hurt'); this.flash(id); void this.wait(320).then(() => { this.ready(id) }) }
  async kneels(id: string): Promise<void> { this.who(id).still = true; this.pose(id, 'kneel'); await this.wait(560) }
  async stands(id: string): Promise<void> { this.who(id).still = false; this.pose(id, 'rise'); await this.wait(420); this.ready(id) }
  async takes(_foe: string, id: string): Promise<void> { this.who(id).fade = 0.4; await this.wait(420) }
  async frees(id: string): Promise<void> { this.who(id).fade = 1; await this.wait(200) }
  hides(foe: string, on: boolean): void { this.who(foe).fade = on ? 0.3 : 1 }
  async vanishes(foe: string): Promise<void> { this.who(foe).fade = 0; await this.wait(260) }
  async wears(faces: readonly { id: string }[]): Promise<void> { for (const { id } of faces) { this.who(id).fade = 1; this.flash(id) } await this.wait(420) }
  chips(foe: string): void { const is = this.who(foe); is.shield = Math.max(0, is.shield - 1) }
  async eats(): Promise<void> { await this.wait(420) }
  drips(): void { /* the drop on her card says it */ }
  async jumps(_from: string, to: string): Promise<void> { this.flash(to); await this.wait(120) }
  async guest(): Promise<void> { await this.wait(300) }
  async towels(foe: string): Promise<void> { this.flash(foe); await this.wait(360) }
  async ends(won: boolean): Promise<void> {
    const { heroines, foes } = this.o.fight
    if (won) { for (const h of heroines) if (!this.who(h.id).still) this.pose(h.id, 'win'); for (const f of foes) this.pose(f.id, 'down') } else for (const f of foes) if (!this.who(f.id).still) this.pose(f.id, 'win')
    await this.wait(800)
  }

  private paint(ms: number): void {
    const g = this.g!, { canvas, still } = this.o, k = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight
    if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k) }
    g.setTransform(k, 0, 0, k, 0, 0)
    const sky = g.createLinearGradient(0, 0, 0, h)
    for (const [at, colour] of [[0, '#5b5f98'], [0.3, '#b98aa0'], [0.52, '#f0b48e'], [0.53, '#6d5450'], [1, '#3a2a2e']] as const) sky.addColorStop(at, this.grey ? '#6a6468' : colour)
    g.fillStyle = sky; g.fillRect(0, 0, w, h)
    // A row of roofs, so it's a street.
    g.fillStyle = this.grey ? '#4a4548' : '#5a3b46'
    for (let i = 0; i < 9; i++) { const x = (i - 0.4) * w * 0.135, top = h * (0.3 + ((i * 37) % 9) * 0.012); g.beginPath(); g.moveTo(x, h * 0.54); g.lineTo(x, top + 18); g.lineTo(x + w * 0.065, top); g.lineTo(x + w * 0.13, top + 18); g.lineTo(x + w * 0.13, h * 0.54); g.fill() }
    if (this.light) { const x = w * 0.93, y = h * 0.42, glow = g.createRadialGradient(x, y, 2, x, y, 30 + this.light * 22); glow.addColorStop(0, 'rgba(255,220,130,.9)'); glow.addColorStop(1, 'rgba(255,200,90,0)'); g.fillStyle = glow; g.fillRect(x - 110, y - 110, 220, 220) }
    for (const is of [...this.all.values()].sort((a, b) => a.y - b.y)) {
      if (!is.play || !is.drawn || is.fade < 0.03) continue
      if (!still) is.play.step(ms)
      const f = is.play.frame, page = is.drawn.pages[f.page], { foot } = is.drawn.set, s = (is.tall * 0.12 * h) / 210, x = (is.x + is.dx) * w, y = is.y * h
      if (!page) continue
      g.globalAlpha = 0.35 * is.fade; g.fillStyle = '#1a0f16'; g.beginPath(); g.ellipse(x, y, 60 * s, 13 * s, 0, 0, 7); g.fill()
      g.globalAlpha = is.fade; g.imageSmoothingEnabled = false
      g.filter = is.flash ? 'brightness(1.9)' : 'none'
      g.drawImage(page, f.x, f.y, f.w, f.h, x + (f.dx - foot.x) * s, y + (f.dy - foot.y) * s, f.w * s, f.h * s)
      g.filter = 'none'
      // What she's hiding behind, a board for each point of it.
      for (let i = 0; i < Math.min(5, is.shield); i++) { g.fillStyle = i % 2 ? '#8a5c37' : '#9a6b40'; g.fillRect(x + (54 + i * 17) * s, y - 150 * s, 15 * s, 138 * s) }
      g.globalAlpha = 1
    }
  }
}
