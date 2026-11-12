import { describe, expect, it } from 'vitest'
import { CHARACTER_ART_URL, characterArtUrl } from './characterArt'

describe('the Album moved to Character Art (Q56)', () => {
  it('sends /album to the platform, keeping an outfit deep link', () => {
    expect(characterArtUrl('')).toBe(CHARACTER_ART_URL)
    expect(characterArtUrl('?o=106801')).toBe(`${CHARACTER_ART_URL}?o=106801`)
    expect(characterArtUrl('?tab=all')).toBe(CHARACTER_ART_URL)
  })

  it('passes only an outfit id on', () => {
    expect(characterArtUrl('?o=javascript:alert(1)')).toBe(CHARACTER_ART_URL)
    expect(characterArtUrl('?o=106801&x=1')).toBe(`${CHARACTER_ART_URL}?o=106801`)
  })
})
