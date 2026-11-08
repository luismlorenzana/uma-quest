// uma-art's emote bubbles (UA8, 2.22.0): eight 64-texel frames on one strip, each with the point that sits over her head.
// Drawn by the game at one texel a device pixel, like the sprites (format.md §7.4).
import type { Bubble } from '@quest/domain'
import atlasUrl from '@luismlorenzana/uma-art/emote/atlas.png?url'
import atlas from '@luismlorenzana/uma-art/emote/atlas.json'

export interface BubbleFrame { x: number; y: number; w: number; h: number; anchor: { x: number; y: number } }
export const BUBBLE_ATLAS = { url: atlasUrl, width: atlas.width, height: atlas.height }

export function bubbleFrame(bubble: Bubble): BubbleFrame {
  return (atlas.frames as Record<string, BubbleFrame>)[`emote/${bubble}`]!
}
