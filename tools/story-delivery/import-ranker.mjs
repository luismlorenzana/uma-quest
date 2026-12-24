#!/usr/bin/env node
// The old command now installs the source-free canon handoff beside the existing story files.
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')

async function main() {
  const { values } = parseArgs({ options: { check: { type: 'boolean' }, offline: { type: 'boolean' } } })
  const platform = resolve(process.env.UMA_PLATFORM ?? resolve(root, '../uma-platform'))
  const source = pathToFileURL(resolve(platform, 'scripts/roster/import-canon-book.mjs')).href
  const { importCanonBook } = await import(source)
  console.log(JSON.stringify(await importCanonBook({ world: 'uma-quest', platform, content: process.env.UMA_QUEST_CONTENT, check: values.check })))
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
