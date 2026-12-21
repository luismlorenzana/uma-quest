import { isRetiredQuestArt } from '@quest/domain/quest-art'
import { JUNIPER_ROUTE_REF, sameContent, TWO_BANKS_REF, type SpriteArt, type Weapon } from '@quest/domain/elarion'
import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { CONTENT } from '../content/client'
import { openPresentationArt, renderArtLayers, type ArtFrame } from './art'
import { fixtureArtUrl } from './fixture-art'
import type { LoadedRelease } from './pack'

const Scope = createContext<LoadedRelease | null>(null)

export function ElarionPresentation({ release, children }: { release: LoadedRelease; children: ReactNode }) {
  return <Scope.Provider value={release}>{children}</Scope.Provider>
}

export function useArtPreload(id?: string) {
  const release = useContext(Scope)
  const file = id ? release?.input.presentation?.files?.[id] : undefined
  useEffect(() => {
    if (file && !isRetiredQuestArt(file.sha256) && /\.(png|webp)$/.test(file.path)
      && !fixtureArtUrl(file.path)) void CONTENT.pack(file.path, file).catch(() => undefined)
  }, [file])
}

export function usePresentationRelease() { return useContext(Scope) }

function frameStyle(url: string, box: ArtFrame['rect']): CSSProperties {
  if (!box) return {}
  const x = box.width === box.w ? 0 : 100 * box.x / (box.width - box.w)
  const y = box.height === box.h ? 0 : 100 * box.y / (box.height - box.h)
  return {
    aspectRatio: box.w / box.h, backgroundImage: 'url(' + JSON.stringify(url) + ')',
    backgroundSize: (100 * box.width / box.w) + '% ' + (100 * box.height / box.h) + '%',
    backgroundPosition: x + '% ' + y + '%',
  }
}

export function ArtView({ binding, backup, pose = 'ready', className, fallback = false, armedWith }: {
  binding?: SpriteArt | string; backup?: string | readonly string[]; pose?: string; className: string; fallback?: boolean; armedWith?: Weapon
}) {
  const scope = useContext(Scope)
  const backupKey = JSON.stringify(backup ?? [])
  const [frame, setFrame] = useState<{ scope: LoadedRelease; binding: SpriteArt | string; backupKey: string; pose: string; armedWith?: Weapon; url: string; rect: ArtFrame['rect'] }>()
  useEffect(() => {
    const presentation = scope?.input.presentation
    if (!scope || !presentation || !binding) return
    let active = true
    let objectUrl: string | undefined
    const read = (file: ArtFrame['file']) => active ? CONTENT.pack(file.path, file) : Promise.reject(new Error('Art view closed'))
    void openPresentationArt(presentation, binding, JSON.parse(backupKey) as string | string[], pose, read, async ({ file, rect, layers }) => {
      if (!active) return
      if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = undefined }
      if (layers) {
        const rendered = await renderArtLayers(layers, read)
        if (!active) return
        objectUrl = URL.createObjectURL(rendered)
        setFrame({ scope, binding, backupKey, pose, armedWith, url: objectUrl, rect: undefined })
        return
      }
      const fixture = (sameContent(scope.ref, TWO_BANKS_REF) || sameContent(scope.ref, JUNIPER_ROUTE_REF))
        ? fixtureArtUrl(file.path) : undefined
      const bytes = fixture ? undefined : await read(file)
      if (!active) return
      if (bytes) {
        const type = file.path.endsWith('.webp') ? 'image/webp' : 'image/png'
        objectUrl = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type }))
      }
      const url = fixture ?? objectUrl
      if (!url) return
      const image = new Image()
      image.src = url
      await image.decode()
      if (file.width && (image.naturalWidth !== file.width || image.naturalHeight !== file.height)) throw new Error('Elarion image dimensions differ')
      if (rect && (image.naturalWidth !== rect.width || image.naturalHeight !== rect.height)) {
        throw new Error('Elarion atlas dimensions do not match the pinned set')
      }
      if (active) setFrame({ scope, binding, backupKey, pose, armedWith, url, rect })
    }, armedWith).catch(() => { if (active) setFrame(undefined) })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [scope, binding, backupKey, pose, armedWith])

  const current = frame?.scope === scope && frame?.binding === binding && frame?.backupKey === backupKey && frame?.pose === pose && frame?.armedWith === armedWith ? frame : undefined
  if (!current) return fallback ? <span className={className + ' e-art-fallback'} aria-hidden="true" /> : null
  return current.rect
    ? <span className={className + ' e-atlas'} style={frameStyle(current.url, current.rect)} aria-hidden="true" />
    : <img className={className} src={current.url} alt="" draggable={false} />
}
