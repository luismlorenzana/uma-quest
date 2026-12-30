// What's said about the kingdom's stores on the road (docs/upkeep.md): the game's own words, short.
export const UPKEEP_WORDS = {
  hud: (days: number, materials: number) => `${days} days’ rations · ${materials} materials`,
  hungry: 'hungry',
  worn: 'gear worn',
  supper: 'Supper for two',
  supperText: 'Pick two of the five to share supper by the fire. A day’s rations more; they start the next fight a little readier.',
  supperGo: 'Supper',
  shelf: 'Provisions',
  shelfNote: 'For the kingdom’s stores: the road eats rations at every rest, and the walls need both when a siege begins.',
  rations: { name: 'Rations', does: 'A day on the road for the five' },
  materials: { name: 'Materials', does: 'Ore, timber and hide, for mending and the walls' },
  have: (n: number) => `You have ${n}`,
  mend: (n: number) => `Mend the gear · ${n} materials`,
  mendNote: (worn: boolean) => (worn ? 'Worn: every hit a little softer, every blow a little harder, until it’s mended.' : 'Every fight wears it a little. Mending puts it right.'),
  ledger: 'The walls need',
  row: (name: string, have: number, need: number) => `${name}: ${have} of ${need}`,
  short: (n: number) => `Short: every post holds ${n} less.`,
} as const
