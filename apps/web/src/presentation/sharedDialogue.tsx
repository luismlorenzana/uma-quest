import {
  createDialoguePortraitResolver, FullFramePortrait, validDialogueFrame,
  type DialogueFrame, type DialoguePortraitOutfit, type DialoguePortraitRequest, type ReadDialogueFrame,
} from '@luismlorenzana/uma-stage-dialogue/dialogue'
import { isRetiredQuestArt, samePortraitFrame } from '@quest/domain/quest-art'
import { useMemo, type ReactNode } from 'react'
import { CONTENT } from '../content/client'
import { DialoguePortrait } from './DialoguePortrait'

export function fullFrame(file?: Partial<DialogueFrame>): file is DialogueFrame {
  return !!file?.path && /\.(png|webp)$/.test(file.path) && !!file.sha256
    && !isRetiredQuestArt(file.sha256) && validDialogueFrame(file as DialogueFrame)
}

export function fullExpressions(neutral: DialogueFrame, expressions: Readonly<Record<string, Partial<DialogueFrame> | undefined>>) {
  return Object.fromEntries(Object.entries(expressions).flatMap(([key, file]) =>
    key !== 'neutral' && fullFrame(file) && samePortraitFrame(file, neutral) ? [[key, file]] : []))
}

export const signedDialogueFrame: ReadDialogueFrame = file => CONTENT.pack(file.path, file)

export function SharedDialogue({ identity, label, outfits, request, preload, read = signedDialogueFrame, src, children }: {
  identity: string; label: string; outfits: readonly DialoguePortraitOutfit[]; request?: DialoguePortraitRequest
  preload?: DialogueFrame; read?: ReadDialogueFrame; src?: string; children?: ReactNode
}) {
  const resolve = useMemo(() => createDialoguePortraitResolver(outfits), [outfits])
  const choices = useMemo(() => request ? resolve(request) : [], [resolve, request])
  const fallback = <DialoguePortrait label={label} src={src}>{children}</DialoguePortrait>
  return choices.length ? <FullFramePortrait identity={identity} label={label} choices={choices} read={read} preload={preload}
    fallback={fallback} className="q-shared-portrait" /> : fallback
}
