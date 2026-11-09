// Builds the design spec's desktop pages (Q17, D26): each part's Markdown in docs/design/spec/ becomes
// previews/<part>.html in one shared shell, with its figures drawn from the same numbers the doc uses (figures.mjs).
// Run it after editing a part: `node docs/design/spec/pages.mjs`. `--check` exits 1 when a page is out of date.
// Only the Markdown this spec uses is read: headings, paragraphs, lists (nested by two spaces), tables, quotes, code
// spans and blocks, bold, italics and links. A line `<!-- figure: id -->` draws figures.mjs's figure `id` there.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FIGURES } from './figures.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, 'previews')
const parts = readdirSync(here).filter((f) => f.endsWith('.md')).sort((a, b) => (a === 'README.md' ? -1 : b === 'README.md' ? 1 : a.localeCompare(b)))
const pageOf = (md) => (md === 'README.md' ? 'index.html' : md.replace(/\.md$/, '.html'))

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const slug = (text) => text.toLowerCase().replace(/<[^>]+>/g, '').replace(/[`*_]/g, '').replace(/[^\p{L}\p{N}\s-]/gu, '').trim().replace(/\s/g, '-')

/** A link as the page needs it: a sibling part to its page, another relative path one folder further up. */
function href(url) {
  if (/^(https?:|mailto:|#)/.test(url)) return url
  const [path, hash] = url.split('#')
  const tail = hash ? `#${hash}` : ''
  if (!path.includes('/') && path.endsWith('.md') && parts.includes(path)) return pageOf(path) + tail
  return `../${path}${tail}`
}

function inline(text) {
  const codes = []
  let s = text.replace(/`([^`]+)`/g, (_, c) => { codes.push(`<code>${esc(c)}</code>`); return `\u0000${codes.length - 1}\u0000` })
  s = esc(s)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => `<a href="${href(u)}">${t}</a>`)
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*\s][^*]*?)\*/g, "<em>$1</em>")
  s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>')
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)])
}

const cells = (row) => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'))

function list(lines, i, depth) {
  const ordered = /^\s*\d+\.\s/.test(lines[i])
  const items = []
  while (i < lines.length) {
    const m = lines[i].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/)
    if (!m) break
    const indent = m[1].length
    if (indent < depth) break
    if (indent > depth) { const [html, next] = list(lines, i, indent); items[items.length - 1] += html; i = next; continue }
    let text = m[3]
    i++
    while (i < lines.length && lines[i].trim() && !/^\s*([-*]|\d+\.)\s/.test(lines[i]) && lines[i].match(/^\s*/)[0].length > depth) text += ' ' + lines[i].trim(), i++
    items.push(inline(text))
  }
  const tag = ordered ? 'ol' : 'ul'
  return [`<${tag}>${items.map((x) => `<li>${x}</li>`).join('')}</${tag}>`, i]
}

export function render(md) {
  const lines = md.replace(/\r/g, '').split('\n')
  const html = []
  const toc = []
  let title = 'uma-quest: the design spec'
  for (let i = 0; i < lines.length;) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    const fig = line.match(/^<!-- figure: ([\w-]+) -->$/)
    if (fig) {
      const draw = FIGURES[fig[1]]
      if (!draw) throw new Error(`No figure ${fig[1]}`)
      html.push(`<figure class="card scroll">${draw()}</figure>`)
      i++; continue
    }
    if (line.startsWith('<!--')) { while (i < lines.length && !lines[i].includes('-->')) i++; i++; continue }
    const h = line.match(/^(#{1,4})\s+(.*)$/)
    if (h) {
      const level = h[1].length, text = h[2]
      if (level === 1) { title = text.replace(/[`*]/g, ''); html.push(`<h1>${inline(text)}</h1>`) } else {
        const id = slug(text)
        if (level === 2) toc.push([id, text.replace(/[`*]/g, '')])
        html.push(`<h${level} id="${id}">${inline(text)}</h${level}>`)
      }
      i++; continue
    }
    if (line.startsWith('```')) {
      const body = []
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) body.push(lines[i])
      html.push(`<pre><code>${esc(body.join('\n'))}</code></pre>`)
      i++; continue
    }
    if (line.startsWith('>')) {
      const body = []
      for (; i < lines.length && lines[i].startsWith('>'); i++) body.push(lines[i].replace(/^>\s?/, ''))
      html.push(`<blockquote>${render(body.join('\n')).body}</blockquote>`)
      continue
    }
    if (line.trim().startsWith('|') && lines[i + 1]?.trim().match(/^\|[\s:|-]+\|$/)) {
      const head = cells(line)
      const rows = []
      for (i += 2; i < lines.length && lines[i].trim().startsWith('|'); i++) rows.push(cells(lines[i]))
      html.push(`<div class="scroll"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${
        rows.map((r) => `<tr>${r.map((c, k) => `<td${k === 0 && /^(\*\*)?[A-Z]{1,3}\d/.test(c) ? ' class="id"' : ''}>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)
      continue
    }
    if (/^\s*([-*]|\d+\.)\s/.test(line)) { const [l, next] = list(lines, i, line.match(/^\s*/)[0].length); html.push(l); i = next; continue }
    const para = [line.trim()]
    for (i++; i < lines.length && lines[i].trim() && !/^(#|\||>|```|<!--|\s*([-*]|\d+\.)\s)/.test(lines[i]); i++) para.push(lines[i].trim())
    html.push(`<p>${inline(para.join(' '))}</p>`)
  }
  return { title, toc, body: html.join('\n') }
}

const CSS = `
:root { --page:#edf1f6; --panel:#fff; --raised:#f3f6fa; --sunken:#e4eaf2; --ink:#101a24; --ink-soft:#4f607a; --ink-faint:#8a98ac;
  --accent:#d39a2b; --accent-wash:#fbf1dd; --info:#2f6fe0; --info-wash:#e3ecfc; --success:#2f7a4f; --success-wash:#e1f1e7;
  --danger:#c23b33; --danger-wash:#fbe7e5; --violet:#7b4fd0; --violet-wash:#efe8fb; --hairline:rgb(16 26 36 / .08);
  --hairline-strong:rgb(16 26 36 / .16); --radius:12px; color-scheme:light; }
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --page:#0f1620; --panel:#17202b; --raised:#1f2a37;
  --sunken:#0b1118; --ink:#e9eef4; --ink-soft:#a6b3c2; --ink-faint:#6f7d8e; --accent:#d6a23e; --accent-wash:#2b2312; --info:#5b8def;
  --info-wash:#16233a; --success:#4fb37a; --success-wash:#13261b; --danger:#e0645c; --danger-wash:#2c1513; --violet:#a283e6;
  --violet-wash:#221a33; --hairline:rgb(255 255 255 / .08); --hairline-strong:rgb(255 255 255 / .16); color-scheme:dark; } }
:root[data-theme="dark"] { --page:#0f1620; --panel:#17202b; --raised:#1f2a37; --sunken:#0b1118; --ink:#e9eef4; --ink-soft:#a6b3c2;
  --ink-faint:#6f7d8e; --accent:#d6a23e; --accent-wash:#2b2312; --info:#5b8def; --info-wash:#16233a; --success:#4fb37a;
  --success-wash:#13261b; --danger:#e0645c; --danger-wash:#2c1513; --violet:#a283e6; --violet-wash:#221a33;
  --hairline:rgb(255 255 255 / .08); --hairline-strong:rgb(255 255 255 / .16); color-scheme:dark; }
* { box-sizing:border-box; }
body { margin:0; background:var(--page); color:var(--ink); font:14px/1.5 system-ui,-apple-system,'Inter',sans-serif; }
.wrap { max-width:1240px; margin:0 auto; padding:24px 16px 56px; display:grid; grid-template-columns:220px minmax(0,1fr); gap:28px; }
@media (max-width:900px) { .wrap { grid-template-columns:1fr; } aside { position:static !important; } }
aside { position:sticky; top:16px; align-self:start; font-size:13px; }
aside .parts a, aside .toc a { display:block; padding:5px 10px; border-radius:8px; color:var(--ink-soft); text-decoration:none; }
aside .parts a.on { background:var(--accent-wash); color:var(--ink); font-weight:700; }
aside .toc { margin-top:14px; border-top:1px solid var(--hairline-strong); padding-top:10px; }
aside .toc a { font-size:12px; padding:3px 10px; }
aside .label { font:700 11px system-ui; letter-spacing:.06em; text-transform:uppercase; color:var(--ink-faint); margin:0 10px 6px; }
main { min-width:0; }
h1 { font:700 26px/1.2 ui-rounded,'SF Pro Rounded',system-ui,sans-serif; margin:0 0 12px; }
h2 { font:700 19px/1.25 ui-rounded,system-ui,sans-serif; margin:34px 0 10px; padding-top:14px; border-top:1px solid var(--hairline-strong); }
h3 { font:700 15px/1.3 system-ui; margin:22px 0 8px; }
h4 { font:700 13px/1.3 system-ui; margin:16px 0 6px; color:var(--ink-soft); }
p, li { color:var(--ink-soft); max-width:92ch; }
strong { color:var(--ink); }
a { color:var(--info); }
code { font:12px ui-monospace,SFMono-Regular,Menlo,monospace; background:var(--sunken); padding:1px 5px; border-radius:5px; color:var(--ink); }
pre { background:var(--sunken); padding:12px 14px; border-radius:10px; overflow-x:auto; }
pre code { background:none; padding:0; }
blockquote { margin:0 0 18px; padding:12px 16px; background:var(--accent-wash); border-left:4px solid var(--accent); border-radius:0 10px 10px 0; }
blockquote p, blockquote li { color:var(--ink); }
.scroll { overflow-x:auto; }
table { width:100%; border-collapse:collapse; font-size:13px; background:var(--panel); border-radius:10px; overflow:hidden; margin:6px 0 14px;
  box-shadow:0 1px 0 var(--hairline-strong); }
th, td { text-align:left; padding:7px 10px; border-bottom:1px solid var(--hairline); vertical-align:top; }
th { font:700 12px system-ui; color:var(--ink-soft); background:var(--raised); }
td.id { font-weight:700; white-space:nowrap; color:var(--ink); }
.card { background:var(--panel); border-radius:var(--radius); padding:16px; box-shadow:0 1px 0 var(--hairline-strong); margin:10px 0 18px; }
figure { margin:0; }
svg { display:block; width:100%; height:auto; min-width:720px; }
svg text { font:12px system-ui,sans-serif; fill:var(--ink); }
svg .soft { fill:var(--ink-soft); font-size:11px; }
svg .faint { fill:var(--ink-faint); font-size:10px; }
svg .title { font:700 13px system-ui,sans-serif; }
svg .grid { stroke:var(--hairline-strong); stroke-width:1; }
svg .axis { stroke:var(--ink-faint); stroke-width:1; }
.note { font-size:12px; color:var(--ink-faint); }
`

function page(md, file) {
  const { title, toc, body } = render(md)
  const nav = parts.map((p) => {
    const t = (readFileSync(join(here, p), 'utf8').match(/^#\s+(.*)$/m)?.[1] ?? p).replace(/[`*]/g, '').replace(/^uma-quest: /, '').replace(/^The design spec, part \d+: /, '').replace(/^./, (c) => c.toUpperCase())
    return `<a href="${pageOf(p)}"${p === file ? ' class="on"' : ''}>${esc(t)}</a>`
  }).join('')
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<!-- Generated from docs/design/spec/${file} by docs/design/spec/pages.mjs (Q17). Edit the Markdown and run it again. -->
<style>${CSS}</style>
</head>
<body>
<div class="wrap">
<aside><div class="label">The design spec</div><div class="parts">${nav}</div>${
  toc.length ? `<div class="toc"><div class="label">On this page</div>${toc.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('')}</div>` : ''}</aside>
<main>
${body}
<p class="note">Generated from <code>docs/design/spec/${file}</code>. The Markdown is the source.</p>
</main>
</div>
</body>
</html>
`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check')
  if (!existsSync(out)) mkdirSync(out)
  let stale = 0
  for (const file of parts) {
    const target = join(out, pageOf(file))
    const html = page(readFileSync(join(here, file), 'utf8'), file)
    if (check) { if (!existsSync(target) || readFileSync(target, 'utf8') !== html) { console.log(`stale: ${pageOf(file)}`); stale++ } }
    else writeFileSync(target, html)
  }
  if (check && stale) process.exit(1)
  console.log(check ? 'pages up to date' : `wrote ${parts.length} pages to ${out}`)
}
