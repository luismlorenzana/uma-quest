// A minimal zip reader for the Studio's board exports: stored and deflated entries only, size-capped.
import { inflateRawSync } from 'node:zlib'

const MAX_ENTRY = 16 * 1024 * 1024

/** Every file entry in a zip buffer, as { name, bytes }. Folders are skipped. */
export function readZip(buffer) {
  let end = -1
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { end = i; break }
  }
  if (end < 0) throw new Error('Not a zip file (no end of central directory).')
  const count = buffer.readUInt16LE(end + 10)
  let at = buffer.readUInt32LE(end + 16)
  const files = []
  for (let n = 0; n < count; n++) {
    if (buffer.readUInt32LE(at) !== 0x02014b50) throw new Error('Corrupt zip central directory.')
    const method = buffer.readUInt16LE(at + 10)
    const compressed = buffer.readUInt32LE(at + 20), size = buffer.readUInt32LE(at + 24)
    const nameLength = buffer.readUInt16LE(at + 28), extra = buffer.readUInt16LE(at + 30), comment = buffer.readUInt16LE(at + 32)
    const local = buffer.readUInt32LE(at + 42)
    const name = buffer.subarray(at + 46, at + 46 + nameLength).toString('utf8')
    at += 46 + nameLength + extra + comment
    if (name.endsWith('/')) continue
    if (size > MAX_ENTRY || compressed > MAX_ENTRY) throw new Error(`Zip entry too large: ${name}`)
    if (buffer.readUInt32LE(local) !== 0x04034b50) throw new Error('Corrupt zip local header.')
    const start = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28)
    const raw = buffer.subarray(start, start + compressed)
    const bytes = method === 0 ? Buffer.from(raw) : method === 8 ? inflateRawSync(raw, { maxOutputLength: MAX_ENTRY }) : null
    if (!bytes) throw new Error(`Unsupported zip compression (${method}) for ${name}`)
    if (bytes.length !== size) throw new Error(`Zip entry size mismatch: ${name}`)
    files.push({ name, bytes })
  }
  return files
}
