export const PLAYER_PRONOUNS = ['they', 'she', 'he'] as const
export type CrownbearerIdentity = { name: string; pronouns: (typeof PLAYER_PRONOUNS)[number] }

export function crownbearerIdentity(name: string, pronouns: string): CrownbearerIdentity {
  const cleaned = name.normalize('NFC').trim().replace(/ {2,}/g, ' ')
  const choice = PLAYER_PRONOUNS.find(value => value === pronouns)
  if (!cleaned || Array.from(cleaned).length > 40 || /[\p{Cc}\p{Cf}]/u.test(cleaned) || !choice) {
    throw new Error('Choose a name of up to 40 characters and a set of pronouns.')
  }
  return { name: cleaned, pronouns: choice }
}

const forms = {
  they: { they: 'they', them: 'them', their: 'their' },
  she: { they: 'she', them: 'her', their: 'her' },
  he: { they: 'he', them: 'him', their: 'his' },
} as const

/** Tokens affect display only. Saved branch IDs and authored copy stay intact. */
export function crownbearerWords(text: string, identity?: CrownbearerIdentity) {
  if (!identity) return text
  const pronouns = forms[identity.pronouns]
  return text.replace(/\{(name|they|them|their)\}/g, (_token, key: 'name' | 'they' | 'them' | 'their') =>
    key === 'name' ? identity.name : pronouns[key])
}
