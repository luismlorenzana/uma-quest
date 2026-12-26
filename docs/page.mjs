// Turns a spec page's Markdown into the body of its desktop page. `<!-- visual: name -->` takes whatever `visuals(name)` gives.
// docs/rpg/build.mjs and docs/build.mjs use it.
const esc = s => s.replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;')
const inlineFor = own => s => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, h) => `<a href="${own(h)}">${t}</a>`)
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*\w])\*([^*\s][^*]*?)\*/g, '$1<em>$2</em>')
const slug = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-')

/** `own` changes a link's address, for links to the page itself. */
export function toPage(markdown, { visuals, own = h => h }) {
  const inline = inlineFor(own), cells = l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()))
  const lines = markdown.split('\n'), out = [], toc = []
  let i = 0, open = false
  while (i < lines.length) {
    const l = lines[i]
    const visual = /^<!-- visual: ([\w-]+) -->$/.exec(l), head = /^(#{1,3}) (.+)$/.exec(l)
    if (visual) { out.push(visuals(visual[1])); i++ }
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
  return { body: out.join('\n'), nav: toc.map(([id, t]) => `<a href="#${id}">${inline(t)}</a>`).join(''), sections: toc.length }
}
