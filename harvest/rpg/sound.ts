// The moments that need a sound, by the names docs/rpg/definition.md gives them ("The moments that need a sound"), in uma-engine's
// slot form. Sound is parked (luismlorenzana/uma-platform#253), so nothing is made and nothing plays, and every moment has to read
// without it. `@luismlorenzana/uma-stand-in-art/sound` already makes these sounds, by the same names, for when it comes back.
export type SoundSlot = `${'music' | 'place' | 'effect' | 'ui'}/${string}`
export interface Sounds {
  play(slot: SoundSlot): void
  music(slot: SoundSlot | undefined): void
  /** How many of the music's layers are playing, from 1. */
  layers(n: number): void
  /** The music holds its breath, for a Break. */
  hush(ms: number): void
  close(): void
}
export const createSounds = (): Sounds => ({ play() {}, music() {}, layers() {}, hush() {}, close() {} })
