import { createHash } from 'node:crypto'
import sharp from 'sharp'

const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const catalogPath = /^uma-quest\/(?:uma|gen|hsr|wuwa|zzz|human|elf|devil|angel)\/base-art\/images\/[a-z0-9-]+\.[a-f0-9]{16}\.png$/

function approvedPath(source) {
  if (catalogPath.test(source.path)) return source.path.endsWith('.' + source.sha256.slice(0, 16) + '.png')
  const match = /^roster\/franchise-cast\/([a-z0-9-]+)\/v\d+\/candidate\/spring\.png$/.exec(source.path)
  const approval = source.approval
  return match?.[1] === source.actorId && approval?.actorId === source.actorId && approval.outfit === 'spring'
    && approval.status === 'approved' && approval.by === 'owner' && approval.sha256 === source.sha256
    && /^[a-f0-9]{64}$/.test(source.manifestSha256)
}

/** Crop only an exact approved Quest Spring plate. Keep the original pixels and record the recipe. */
export async function questNeutralCrop(source, bytes) {
  if (!source || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(source.actorId) || source.outfit !== 'spring'
    || !/^[a-f0-9]{64}$/.test(source.sha256) || !approvedPath(source)
    || bytes.byteLength !== source.bytes || digest(bytes) !== source.sha256) {
    throw new Error('Quest Neutral needs the exact approved Spring source pin')
  }
  const image = sharp(bytes, { limitInputPixels: 24_000_000 })
  const { width, height, format, orientation } = await image.metadata()
  if (format !== 'png' || width !== source.width || height !== source.height || (orientation && orientation !== 1)) {
    throw new Error('Quest Neutral source dimensions or format differ')
  }
  // Same top-centred face rectangle as Platform Ranker's character-art face recipe at 2cc89434.
  const square = Math.min(width, height)
  const side = Math.max(1, Math.floor(square / 2.7))
  const crop = { left: Math.floor((width - side) / 2), top: Math.floor((square - side) * 0.08), width: side, height: side }
  const literal = image.extract(crop).toColourspace('srgb').ensureAlpha()
  const rgba = await literal.clone().raw().toBuffer()
  const output = await literal.webp({ lossless: true }).toBuffer()
  const decoded = await sharp(output).ensureAlpha().raw().toBuffer()
  if (!rgba.equals(decoded)) throw new Error('Quest Neutral encoding did not preserve the cropped pixels')
  return { output, receipt: { schema: 1, recipe: 'quest-spring-neutral-v1', actorId: source.actorId, source, crop,
    output: { format: 'webp', width: side, height: side, bytes: output.byteLength, sha256: digest(output), rgbaSha256: digest(rgba) } } }
}
