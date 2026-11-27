import { mkdir, realpath, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

export const ICONS = {
  'uma-quest-v1-64.png': 64,
  'uma-quest-v1-touch-180.png': 180,
  'uma-quest-v1-192.png': 192,
  'uma-quest-v1-512.png': 512,
  'uma-quest-v1-maskable-512.png': 512,
}

export const LEGACY_ICONS = {
  'uma-quest-v1-64.png': 'icon-64.png',
  'uma-quest-v1-touch-180.png': 'apple-touch-icon.png',
  'uma-quest-v1-192.png': 'icon-192.png',
  'uma-quest-v1-512.png': 'icon-512.png',
}

const out = fileURLToPath(new URL('../apps/web/public/icons/', import.meta.url))
const MASKABLE_ICON = 'uma-quest-v1-maskable-512.png'
const MASKABLE_PADDING = 38

/** Export the approved artwork from its private full-resolution master. */
async function renderIcons(source) {
  if (!source) throw new Error('Usage: node scripts/make-icons.mjs <private-master.png>')
  const master = sharp(source)
  const { format, width, height, hasAlpha } = await master.metadata()
  if (format !== 'png' || width !== height || width < 512) {
    throw new Error('The icon master must be a square PNG at least 512 px wide.')
  }
  if (hasAlpha && !(await master.stats()).isOpaque) {
    throw new Error('The icon master must be opaque.')
  }

  await mkdir(out, { recursive: true })
  for (const [name, size] of Object.entries(ICONS)) {
    const padding = name === MASKABLE_ICON ? MASKABLE_PADDING : 0
    const extent = size - 2 * padding
    const image = master.clone().resize(extent, extent, { kernel: 'lanczos3' }).toColourspace('srgb').removeAlpha()
    // Copied edge pixels fill the space around the emblem before the platform applies its mask.
    if (padding) image.extend({ top: padding, right: padding, bottom: padding, left: padding, extendWith: 'copy' })
    const bytes = await image.png({ compressionLevel: 9 }).toBuffer()
    await writeFile(join(out, name), bytes)
    const legacy = LEGACY_ICONS[name]
    if (legacy) await writeFile(join(out, legacy), bytes)
  }
}

if (process.argv[1] && await realpath(process.argv[1]) === await realpath(fileURLToPath(import.meta.url))) {
  await renderIcons(process.argv[2])
  console.log('Exported the Uma Quest icons and their legacy aliases.')
}
