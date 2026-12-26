// Builds docs/rpg/definition.html from definition.md, so the words live in one place. `<!-- visual: name -->` takes
// visuals/<name>.html, and the playable sketch's rules, screen and style go in whole: the page is one file.
//   node docs/rpg/build.mjs
import { readFileSync, writeFileSync } from 'node:fs'
// The rules below read line by line, so a CRLF checkout is read as LF.
const read = p => readFileSync(new URL(p, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const esc = s => s.replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;')
const inline = s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, h) => `<a href="${h.replace(/^definition\.html(#.*)?$/, (_, id) => id ?? '#the-short-answer')}">${t}</a>`)
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>')
const slug = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-')
const cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()))

const lines = read('definition.md').split('\n'), out = [], toc = []
let i = 0, open = false
while (i < lines.length) {
  const l = lines[i]
  const visual = /^<!-- visual: ([\w-]+) -->$/.exec(l), head = /^(#{1,3}) (.+)$/.exec(l)
  if (visual) { out.push(read(`visuals/${visual[1]}.html`)); i++ }
  else if (head) {
    const [, h, text] = head, id = slug(text)
    if (h === '##') { if (open) out.push('</section>'); open = true; toc.push([id, text]); out.push(`<section id="${id}">`) }
    out.push(h === '##' ? `<h2>${inline(text)}</h2>` : `<h${h.length} id="${id}">${inline(text)}</h${h.length}>`); i++
  } else if (l.startsWith('|')) {
    const rows = []; while (lines[i]?.startsWith('|')) rows.push(lines[i++])
    const th = cells(rows[0])
    out.push(`<div class="scroll"><table>${th.some(Boolean) ? `<tr>${th.map(c => `<th>${c}</th>`).join('')}</tr>` : ''}${rows.slice(2).map(r => `<tr>${cells(r).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`)
  } else if (/^(- |\d+\. )/.test(l)) {
    const tag = l.startsWith('- ') ? 'ul' : 'ol', items = []
    while (i < lines.length && (/^(- |\d+\. )/.test(lines[i]) || /^ {2,}\S/.test(lines[i]))) { if (/^ /.test(lines[i])) items[items.length - 1] += ` ${lines[i].trim()}`; else items.push(lines[i].replace(/^(- |\d+\. )/, '')); i++ }
    out.push(`<${tag}>${items.map(x => `<li>${inline(x)}</li>`).join('')}</${tag}>`)
  } else if (l.startsWith('> ')) { const q = []; while (lines[i]?.startsWith('>')) q.push(lines[i++].slice(2)); out.push(`<p class="status">${inline(q.join(' '))}</p>`) }
  else if (!l.trim()) i++
  else { const p = []; while (lines[i]?.trim() && !/^([|#>]|- |\d+\. |<!--)/.test(lines[i])) p.push(lines[i++]); out.push(`<p>${inline(p.join(' '))}</p>`) }
}
if (open) out.push('</section>')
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
<nav aria-label="On this page"><b>Uma Quest's RPG</b>${toc.map(([id, t]) => `<a href="#${id}">${inline(t)}</a>`).join('')}</nav>
<main>
${out.join('\n')}
</main>
<script>
${read('sketch/rules.js')}</script>
<script>
${read('sketch/ui.js')}</script>
</body>
</html>
`)
console.log(`definition.html: ${toc.length} sections`)
