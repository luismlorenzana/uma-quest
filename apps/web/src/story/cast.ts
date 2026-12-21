// Who speaks (Q12, CM16, SL5): a speaker's name and portrait come from master data at run time, never from git. The name
// is her character's English name; the portrait her outfit's bust (`outfit-busts`), decoded once into an object URL.
// Either can be missing (offline, a release without it): the text box then shows the fallback it's given.
import { isOfficialConcordBust, type PortraitUse } from '@quest/domain/quest-art'
import { CONTENT } from '../content/client'
import { standardPortrait } from '../roster/standardArt'

export interface CastInfo { name: string | null; portrait: string | null }

let names: Promise<Map<number, string>> | null = null
const portraits = new Map<number, Promise<string | null>>()

/** Every outfit's name, from the outfits and characters sets, loaded once. */
function allNames(): Promise<Map<number, string>> {
  names ??= (async () => {
    const client = await CONTENT.release()
    const manifest = await CONTENT.manifest()
    const [outfits, characters] = await Promise.all([client.set(manifest, 'outfits'), client.set(manifest, 'characters')])
    const byCharacter = new Map(characters.map((c) => [c.id as number, c.name.en ?? c.name.global ?? c.name.ja]))
    return new Map(outfits.flatMap((o) => { const n = byCharacter.get(o.characterId as number); return n ? [[o.id as number, n] as const] : [] }))
  })().catch(() => { names = null; return new Map<number, string>() })
  return names
}

function portrait(outfitId: number): Promise<string | null> {
  let p = portraits.get(outfitId)
  if (!p) {
    p = (async () => {
      const client = await CONTENT.release()
      const manifest = await CONTENT.manifest()
      const art = await client.art(manifest)
      const bust = art?.images['outfit-busts']?.[String(outfitId)]
      if (!bust || !isOfficialConcordBust(outfitId, bust.path)) return null
      const bytes = await client.file(manifest, bust.path)
      return URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'image/webp' }))
    })().catch(() => { portraits.delete(outfitId); return null })
    portraits.set(outfitId, p)
  }
  return p
}

/** An outfit's character's name, as far as master data has it. */
export async function castName(outfitId: number): Promise<string | null> {
  return (await allNames()).get(outfitId) ?? null
}

/** An outfit's bust as an object URL, as far as master data has it. */
export async function castPortrait(outfitId: number, use: PortraitUse = 'roster', expression?: string): Promise<string | null> {
  const approved = await standardPortrait(outfitId, use, expression)
  return approved ?? (use === 'battle' ? null : portrait(outfitId))
}

/** A speaker's name and portrait, as far as master data has them. */
export async function castInfo(outfitId: number, use: PortraitUse = 'dialogue', expression?: string): Promise<CastInfo> {
  const [n, pic] = await Promise.all([allNames(), castPortrait(outfitId, use, expression)])
  return { name: n.get(outfitId) ?? null, portrait: pic }
}
