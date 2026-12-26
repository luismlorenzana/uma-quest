// Builds docs/rpg/definition.html from definition.md, so the words live in one place. `<!-- visual: name -->` takes
// visuals/<name>.html, and the playable sketch's rules, screen and style go in whole: the page is one file.
//   node docs/rpg/build.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { toPage } from '../page.mjs'

// The page's reader goes line by line, so a CRLF checkout is read as LF.
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const { body, nav, sections } = toPage(read('definition.md'), { visuals: name => read(`visuals/${name}.html`), own: h => h.replace(/^definition\.html(#.*)?$/, (_, id) => id ?? '#the-short-answer') })
writeFileSync(new URL('definition.html', import.meta.url), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Uma Quest's RPG · the definition</title>
<meta name="claude:search" content="The game design document for a fantasy travelers RPG in the style of Octopath Traveler, with a playable turn-based battle sketch: a first fight against an orc with a door for a shield, and a boss fight. It explains the roads, towns, castles, shields and Breaks, Focus, jobs, bonds, sounds and the decisions made.">
<!-- Built by docs/rpg/build.mjs from definition.md. Edit that, then build. -->
<style>
${read('page.css')}${read('sketch/sketch.css')}</style>
</head>
<body>
<nav aria-label="On this page"><b>Uma Quest's RPG</b>${nav}</nav>
<main>
${body}
</main>
<script>
${read('sketch/rules.js')}</script>
<script>
${read('sketch/ui.js')}</script>
</body>
</html>
`)
console.log(`definition.html: ${sections} sections`)
