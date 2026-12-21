import { useEffect, useMemo, useState } from 'react'
import type { DialoguePortraitOutfit } from '@luismlorenzana/uma-stage-dialogue/dialogue'
import { concordArtFile, type ConcordArt, type PortraitUse, type StandardArt } from '@quest/domain/quest-art'
import { approvedConcordArt } from '../roster/standardArt'
import { fullExpressions, fullFrame, SharedDialogue } from './sharedDialogue'

const frame = (file?: StandardArt) => file ? { ...concordArtFile(file), width: file.width, height: file.height } : undefined
const empty: DialoguePortraitOutfit[] = []

export function concordDialogueInput(index: ConcordArt, release: string, outfit: number, consumer: PortraitUse, expressionId: string) {
  const actor = index.actors.find(row => row.outfitIds.includes(outfit))
  const outfitId = actor?.slots[consumer] ?? actor?.slots.roster
  const scope = { release, actorId: String(outfit), consumer }
  const rows: DialoguePortraitOutfit[] = Object.entries(actor?.looks ?? {}).flatMap(([key, look]) => {
    const neutral = frame(look.expressions?.neutral)
    if (!fullFrame(neutral)) return []
    const expressions = Object.fromEntries(Object.entries(look.expressions ?? {}).map(([id, file]) => [id, frame(file)]))
    return [{ ...scope, outfitId: key, neutral, expressions: fullExpressions(neutral, expressions),
      ...(actor?.slots.roster === key && { defaultNeutral: true }) }]
  })
  return { rows, request: { ...scope, outfitId: outfitId ?? 'default', expressionId } }
}

export function ConcordDialogue({ nativeOutfit, consumer, expression, identity, label, src }: {
  nativeOutfit: number; consumer: PortraitUse; expression?: string; identity: string; label: string; src?: string
}) {
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof approvedConcordArt>>>(null)
  useEffect(() => {
    let active = true
    void approvedConcordArt().then(next => { if (active) setCatalog(next) })
    return () => { active = false }
  }, [])
  const resolved = useMemo(() => catalog ? concordDialogueInput(catalog.index, catalog.digest, nativeOutfit, consumer, expression ?? 'neutral')
    : { rows: empty, request: undefined }, [catalog, consumer, expression, nativeOutfit])
  return <SharedDialogue identity={identity} label={label} outfits={resolved.rows} request={resolved.request} src={src} />
}
