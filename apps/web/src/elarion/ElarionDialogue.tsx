import { useMemo } from 'react'
import { sha256Hex } from '@luismlorenzana/uma-data'
import type { DialoguePortraitOutfit, ReadDialogueFrame } from '@luismlorenzana/uma-stage-dialogue/dialogue'
import { wardrobeLook, type OutfitAppearance, type Presentation } from '@quest/domain/elarion'
import { fullExpressions, fullFrame, SharedDialogue, signedDialogueFrame } from '../presentation/sharedDialogue'
import { ArtView, usePresentationRelease } from './ArtView'
import { fixtureArtUrl } from './fixture-art'
import type { LoadedRelease } from './pack'

const empty: DialoguePortraitOutfit[] = []
const readFrame: ReadDialogueFrame = async frame => {
  const bundled = fixtureArtUrl(frame.path)
  if (!bundled) return signedDialogueFrame(frame)
  const response = await fetch(bundled)
  if (!response.ok) throw new Error('Fixture frame absent')
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (await sha256Hex(bytes) !== frame.sha256) throw new Error('Fixture frame differs')
  return bytes
}

export function elarionDialogueInput(loaded: LoadedRelease, actorId: string, consumer: string, appearance?: OutfitAppearance,
  expressionId = appearance?.expression ?? 'neutral') {
  const { input, ref } = loaded
  const release = ref.kind === 'authored' ? ref.manifest.sha256 : ref.fixture
  const wardrobe = input.presentation?.wardrobe?.[actorId]
  const files = input.presentation?.files
  const scope = { release, actorId, consumer }
  const pinnedDefault = input.presentation?.actors?.[actorId]?.portrait
  const defaultFrame = pinnedDefault ? files?.[pinnedDefault] : undefined
  const rows: DialoguePortraitOutfit[] = Object.entries(wardrobe?.looks ?? {}).flatMap(([key, look]) => {
    const neutral = files?.[look.expressions?.neutral ?? '']
    if (!fullFrame(neutral)) return []
    const expressions = Object.fromEntries(Object.entries(look.expressions ?? {}).map(([id, asset]) => [id, files?.[asset]]))
    return [{ ...scope, outfitId: key, neutral, expressions: fullExpressions(neutral, expressions),
      ...(!fullFrame(defaultFrame) && wardrobe?.roster === key && { defaultNeutral: true }) }]
  })
  if (fullFrame(defaultFrame)) rows.push({ ...scope, outfitId: 'default', neutral: defaultFrame, expressions: {}, defaultNeutral: true })
  return { rows, request: { ...scope, outfitId: appearance?.outfit ?? wardrobe?.roster ?? 'default', expressionId } }
}

export function ElarionDialogue({ actor, label, consumer, appearance, expression, identity, presentation }: {
  actor: string; label: string; consumer: string; appearance?: OutfitAppearance; expression?: string; identity: string; presentation?: Presentation
}) {
  const release = usePresentationRelease()
  const resolved = useMemo(() => release ? elarionDialogueInput(release, actor, consumer, appearance, expression) : { rows: empty, request: undefined },
    [release, actor, consumer, appearance, expression])
  const legacy = wardrobeLook(release?.input.presentation ?? presentation, actor, appearance, undefined, expression)
  const fullRows = new Set(resolved.rows.flatMap(row => [row.neutral.path, ...Object.values(row.expressions).map(frame => frame.path)]))
  const older = [legacy.portrait, ...legacy.portraitAlternates].filter((id): id is string => !!id
    && !fullRows.has(release?.input.presentation?.files?.[id]?.path ?? ''))
  return <SharedDialogue identity={identity} label={label} outfits={resolved.rows} request={resolved.request} read={readFrame}>
    {older[0] && <ArtView className="q-portrait-image" binding={older[0]} backup={older.slice(1)} />}
  </SharedDialogue>
}
