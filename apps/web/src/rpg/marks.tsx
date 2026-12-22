// The ten kinds of hit, as marks that read at 13 px. Every one has its own shape: colour never says it alone.
import type { Kind } from '@quest/domain/battle'

const SHAPE: Readonly<Record<Kind, string>> = {
  sword: 'M13.5 1l1.5 1.5-7.5 8 1.5 1.5-1.2 1.2-1.8-1.8-3 3.1L1.5 13l3.1-3-1.8-1.8L4 7l1.5 1.5z',
  axe: 'M3.5 15L9 5.5 7.5 4c1-2 3-3 5-2.5 2 2 2.5 5 .5 8L10.8 7 5 15.5z',
  lance: 'M15 1l-1.5 5.5-1.7-.7L3 15l-2-2 9.2-8.8-.7-1.7z',
  bow: 'M3 1.5c7 .5 11 4.5 11.5 11.5l-2 .3C12 7.5 8.5 4 2.7 3.5zM2 14L12.5 3.5l.8.8L2.8 14.8zM1 12l3 3-3.2.3z',
  fist: 'M3 7V4.5h2V3h2.3v-.8h2.4V3H12v1.5h1.5V10l-2.5 4H5.5L3 11z',
  fire: 'M8.5.5C9 4 13.5 5 13.5 10a5.5 5.5 0 01-11 0c0-2.2 1-3.5 2.2-4.5 0 2 .8 2.8 1.8 2.8C6.5 5.5 6.5 3 8.5.5z',
  ice: 'M7.2 1h1.6v14H7.2zM1.5 5l.8-1.4 12.2 7-.8 1.4zM13.7 3.6l.8 1.4-12.2 7L1.5 10.6zM5 1.5l3 2 3-2v1.8L8 5.3 5 3.3zM5 14.5l3-2 3 2v-1.8l-3-2-3 2z',
  lightning: 'M9.5.5L2.5 9H7l-1.5 6.5L13.5 6H9z',
  light: 'M8 4.2a3.8 3.8 0 110 7.6 3.8 3.8 0 010-7.6zM7.2 0h1.6v2.8H7.2zM7.2 13.2h1.6V16H7.2zM0 7.2h2.8v1.6H0zM13.2 7.2H16v1.6h-2.8zM2 3.2L3.2 2l1.9 1.9-1.2 1.2zM10.9 12.1l1.2-1.2L14 12.8 12.8 14z',
  dark: 'M10.5.8A7.5 7.5 0 1015 11.5 6.2 6.2 0 0110.5.8z',
}
export const KIND_COLOUR: Readonly<Record<Kind, string>> = { sword: '#dfe6f0', axe: '#dfe6f0', lance: '#dfe6f0', bow: '#dfe6f0', fist: '#dfe6f0', fire: '#ff9560', ice: '#9fe0ff', lightning: '#ffe566', light: '#fff2bf', dark: '#cfa6ff' }
export const Mark = ({ kind, size = 14 }: { kind: Kind; size?: number }) => <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true"><path d={SHAPE[kind]} fill={KIND_COLOUR[kind]} /></svg>
