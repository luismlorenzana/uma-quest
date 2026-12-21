import { createHash } from 'node:crypto'
import { createContentClient } from '@luismlorenzana/uma-kit/content'
import { ELARION_POINTER, type AuthoredRef, type CampaignAdoption } from '@quest/domain/elarion'
import { expect } from 'vitest'

export function contentSource() {
  const objects = new Map<string, string>()
  const reads: string[] = []
  const client = createContentClient({
    base: 'https://quest.example/api',
    cache: null,
    token: () => Promise.resolve('fixture-token'),
    fetch: async (url, init) => {
      expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer fixture-token')
      const path = String(url).split('/content/')[1]!
      reads.push(path)
      const json = objects.get(path)
      return json === undefined ? new Response(null, { status: 404 }) : new Response(json)
    },
  })
  function put(stem: string, value: unknown) {
    const data = JSON.stringify(value)
    const sha256 = createHash('sha256').update(data).digest('hex')
    const path = stem + '.' + sha256 + '.json'
    objects.set(path, data)
    return { path, sha256, bytes: Buffer.byteLength(data) }
  }
  function stage(release: string, value: unknown, previous?: AuthoredRef,
    mapping: CampaignAdoption['mapping'] = 'identity-v1'): AuthoredRef {
    const campaign = put('elarion/files/campaign', value)
    const manifest = put('elarion/releases/' + release, {
      schema: 1, release, campaign, ...(previous && { adoptFrom: { ref: previous, mapping } }),
    })
    return { kind: 'authored', release, manifest }
  }
  function stageDetached(release: string, story: AuthoredRef, value: unknown) {
    const presentation = put('elarion/files/presentation', value)
    const manifest = put('elarion/releases/' + release, { schema: 2, release, story, presentation })
    const ref: AuthoredRef = { kind: 'authored', release, manifest }
    return { ref, presentation }
  }
  const select = (ref: AuthoredRef) => objects.set(ELARION_POINTER, JSON.stringify({ schema: 1, selected: ref }))
  return { client, objects, reads, stage, stageDetached, select }
}
