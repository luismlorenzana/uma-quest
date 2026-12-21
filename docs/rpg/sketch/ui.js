// The sketch's screen: a phone-sized frame drawn with simple shapes, playing the events rules.js returns.
(() => {
  const S = globalThis.Sketch, root = document.getElementById('sketch')
  if (!root) return
  const $ = (sel, from = root) => from.querySelector(sel)
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const TINT = { warrior: '#e0553f', spellblade: '#4f9bd9', mage: '#a47be0', summoner: '#46b27c', healer: '#eda63a' }
  const KIND = {
    sword: 'M3 13l2-2 7-8 1.5-.5L13 4l-8 7-2 2z', axe: 'M4 14L10 4l1-2 3 3c.5 2-1 4-3 4.5L9 7 5.5 14z', lance: 'M2 14l8-8-1-1 5-3-3 5-1-1-8 8z',
    bow: 'M4 2c6 1 9 4 10 10l-1.5.200C12 8 9 4.5 4 3.5zM3 13L12 4l.8.8L4 14z', fist: 'M3 6h10v5l-2 3H5l-2-3zM4 3h2v2H4zm3-.5h2V5H7zM10 3h2v2h-2z',
    fire: 'M8 1c1 3 5 4 5 8a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 2 2 2 0-2-.5-4 1-6z', ice: 'M7.3 1h1.4v14H7.3zM1.6 5l.7-1.2 12.1 7-.7 1.2zM13.7 3.8l.7 1.2-12.1 7-.7-1.2z',
    lightning: 'M9 1L3 9h4l-1 6 7-9H9z', light: 'M8 4a4 4 0 110 8 4 4 0 010-8zM7.3 0h1.4v3H7.3zm0 13h1.4v3H7.3zM0 7.3h3v1.4H0zm13 0h3v1.4h-3z', dark: 'M10 1a7 7 0 100 14A6 6 0 0110 1z',
  }
  const KIND_TINT = { sword: '#cfd8e3', axe: '#cfd8e3', lance: '#cfd8e3', bow: '#cfd8e3', fist: '#cfd8e3', fire: '#ff8a5c', ice: '#8fd8ff', lightning: '#ffe066', light: '#fff3c4', dark: '#c39bff' }
  const icon = (k, size = 14) => `<svg viewBox="0 0 16 16" width="${size}" height="${size}" aria-hidden="true"><path d="${KIND[k]}" fill="${KIND_TINT[k]}"/></svg>`

  const ears = (c, y) => `<path d="M-13 ${y}l-4-17 11 10zM13 ${y}l4-17-11 10z" fill="${c}"/><path d="M-12 ${y - 3}l-2-9 6 6zM12 ${y - 3}l2-9-6 6z" fill="#ffd9c9"/>`
  const HELD = {
    warrior: '<path d="M-25-58l4 0 0 58-4 0z" fill="#7a5b3a"/><path d="M-27-60c-14-2-18 8-16 22 6-6 10-8 16-8z" fill="#cdd6e0"/>',
    spellblade: '<path d="M-24-22l-20-42 5-1 21 40z" fill="#dfe8f2"/><path d="M-28-18l12-7 2 4-12 7z" fill="#d4a437"/>',
    mage: '<circle cx="-24" cy="-30" r="8" fill="#ffd9c9"/><circle cx="-24" cy="-30" r="14" fill="#8fd8ff" opacity=".35"/>',
    summoner: '<path d="M-22-64c-18 14-18 42 0 56" fill="none" stroke="#8a6238" stroke-width="4"/><path d="M-22-64v56" stroke="#eee" stroke-width="1"/>',
    healer: '<path d="M-26-82h4v84h-4z" fill="#8a6238"/><path d="M-24-98l6 17h-12z" fill="#dfe8f2"/>',
  }
  const heroine = id => { const c = TINT[id]; return `<svg viewBox="-52 -104 104 112" class="fig"><ellipse cx="0" cy="4" rx="26" ry="5" fill="#0006"/><path d="M14-26c22-4 26 14 18 28-3-12-10-14-20-16z" fill="${c}" opacity=".75"/><path d="M-9-20h7v24h-8zM3-20h7l1 24H3z" fill="#33283a"/><path d="M-13-50h26l5 34h-36z" fill="${c}"/><path d="M-14-34h28v5h-28z" fill="#fff" opacity=".55"/><path d="M-13-48l-13 16 5 5 12-10zM13-48l10 18-6 3-9-12z" fill="#ffd9c9"/><circle cx="0" cy="-64" r="16" fill="#ffd9c9"/><path d="M-17-62c-2-26 36-26 34 0-6-10-26-12-34 0z" fill="${c}"/><path d="M-9-62h4v5h-4zM2-62h4v5H2z" fill="#33283a"/>${ears(c, -74)}${HELD[id]}</svg>` }
  const champion = `<svg viewBox="-70 -140 150 150" class="fig"><ellipse cx="0" cy="4" rx="48" ry="7" fill="#0006"/><path d="M-20-40h16v44h-20zM6-40h16l4 44H8z" fill="#4c6b3f"/><path d="M-22-46h46v14h-46z" fill="#6b4a2c"/><path d="M-32-96h64l-8 52h-48z" fill="#6f9a57"/><path d="M-30-94c10 14 50 14 60 0l-4 22c-14 8-38 8-52 0z" fill="#9aa5b1"/><path d="M-32-94l-18 38 12 6 16-24zM32-94l22 30-10 8-18-18z" fill="#6f9a57"/><circle cx="0" cy="-110" r="17" fill="#6f9a57"/><path d="M-18-108c-4-30 40-30 36 0l6 22c-8 2-8-20-14-26-8-4-18-2-28 4z" fill="#7d2f2a"/><path d="M-7-102l2-7 3 7zM5-102l3-7 2 7z" fill="#fff"/><path d="M-9-113h5v4h-5zM5-113h5v4H5z" fill="#2a1c1c"/><g class="hammer"><path d="M46-70l6 0 0 74-6 0z" fill="#7a5b3a"/><path d="M30-92h38v26H30z" fill="#8a94a0"/><path d="M30-92h38v6H30z" fill="#b6c0cc"/></g></svg>`
  const clerk = `<svg viewBox="-52 -114 104 122" class="fig"><ellipse cx="0" cy="4" rx="26" ry="5" fill="#0006"/><path d="M-12-52c-30-22-38 4-30 18 8-8 16-6 28-4zM12-52c30-22 38 4 30 18-8-8-16-6-28-4z" fill="#6c2f5f"/><path d="M-8-20h7v24h-7zM2-20h7v24H2z" fill="#3a2030"/><path d="M-12-52h24l6 38h-36z" fill="#c98b34"/><path d="M-4-52h8l-4 14z" fill="#fff"/><circle cx="0" cy="-66" r="15" fill="#f4c7b8"/><path d="M-16-64c-2-24 34-24 32 0l3 18c-8-2-6-16-8-22-8-6-16-6-22 2l-4 20c-6-4-4-12-1-18z" fill="#38204a"/><path d="M-12-78l-6-14 12 8zM12-78l6-14-12 8z" fill="#8a2f4a"/><path d="M-10-67h8v6h-8zM2-67h8v6H2z" fill="none" stroke="#2a1c1c" stroke-width="1.5"/><path d="M12-46h22v28H12z" fill="#fff8e4" transform="rotate(8 20 -30)"/><path d="M17-40h13M17-35h13M17-30h9" stroke="#8a6238" stroke-width="1.5" transform="rotate(8 20 -30)"/></svg>`
  const bruiser = (planks, up) => `<svg viewBox="-86 -178 172 188" class="fig"><ellipse cx="0" cy="4" rx="48" ry="7" fill="#0006"/><path d="M-20-40h16v44h-20zM6-40h16l4 44H8z" fill="#6b4a63"/><path d="M-22-46h46v14h-46z" fill="#6b4a2c"/><path d="M-32-96h64l-8 52h-48z" fill="#7fa866"/><path d="M-30-94c10 12 50 12 60 0l-5 24h-50z" fill="#a8563f"/>${up
    ? '<path d="M-32-94l-16-46 13-4 17 42zM32-94l16-46-13-4-17 42z" fill="#7fa866"/><path d="M-66-172h132l-10 34h-112z" fill="#8a6a48"/><path d="M-66-172h132l-2 8h-128z" fill="#7fc4e8"/><path d="M-40-172v34M40-172v34" stroke="#5e462e" stroke-width="4"/>'
    : '<path d="M-32-94l-18 38 12 6 16-24zM32-94l20 34-10 7-18-22z" fill="#7fa866"/>'}<circle cx="0" cy="-110" r="17" fill="#7fa866"/><path d="M-19-112c0-26 38-26 38 0-8-8-30-8-38 0z" fill="#3d2a55"/><path d="M-7-102l2-7 3 7zM5-102l3-7 2 7z" fill="#fff"/><path d="M-9-113h5v4h-5zM5-113h5v4H5z" fill="#2a1c1c"/>${[0, 1, 2, 3].map(n => n < planks ? `<path d="M${10 + n * 15}-78h13.5v80h-13.5z" fill="${n % 2 ? '#9a6b3f' : '#87592f'}"/>` : '').join('')}${planks > 1 ? `<path d="M10-64h${planks * 15 - 1.5}v5h-${planks * 15 - 1.5}zM10-14h${planks * 15 - 1.5}v5h-${planks * 15 - 1.5}z" fill="#4b3a33"/>` : ''}</svg>`
  const figure = f => f.look === 'champion' ? champion : f.look === 'bruiser' ? bruiser(f.shield, f.hammerIn > 0 && !f.broken) : clerk
  const face = id => TINT[id] ? `<svg viewBox="-20 -92 40 40"><circle cx="0" cy="-72" r="20" fill="#2b2138"/><circle cx="0" cy="-68" r="13" fill="#ffd9c9"/><path d="M-15-66c-1-23 31-23 30 0-6-9-24-10-30 0z" fill="${TINT[id]}"/><path d="M-11-78l-4-12 9 7zM11-78l4-12-9 7z" fill="${TINT[id]}"/></svg>`
    : id === 'champion' || id === 'bruiser' ? '<svg viewBox="-20 -20 40 40"><circle r="20" fill="#3b1f1f"/><circle cy="3" r="13" fill="#6f9a57"/><path d="M-14 3c-2-24 30-24 28 0-6-10-22-10-28 0z" fill="#7d2f2a"/><path d="M-6 14l2-7 3 7zM2 14l3-7 2 7z" fill="#fff"/></svg>'
      : '<svg viewBox="-20 -20 40 40"><circle r="20" fill="#3b1f35"/><circle cy="3" r="12" fill="#f4c7b8"/><path d="M-13 4c-2-23 28-23 26 0-6-10-20-10-26 0z" fill="#38204a"/><path d="M-10-7l-5-10 10 6zM10-7l5-10-10 6z" fill="#c4486a"/></svg>'

  const SAY = {
    round: [null, 'The bridge was closed. So, in a sense, was the evening.', null, null],
    weak: ['It turns out she did not care for that at all.', 'She felt that one. She wrote it down.', 'A good, honest, painful idea.', 'That found something.'],
    plain: ['She barely noticed.', 'It was a hit. Nobody will sing about it.', 'Solid. Forgettable.'],
    breakChampion: ['Her shield went. Most of the breastplate went with it.', 'The Champion sat down in the river. She said she’d meant to.'],
    breakClerk: ['The paperwork went everywhere. So did the clauses.', 'Clause four was last seen heading for the sea.'],
    burst: ['And *that*, the innkeeper says every time, is why we have a new bridge.', 'They heard it in the next kingdom, and asked it to stop.'],
    kneel: ['She sat down for a moment. She had earned it.', 'Down on one knee, and still arguing.'],
    dare: ['“You! With the arms! Loser buys.”', '“You. Yes. Come here and be tall at me.”'],
    draft: ['“New clause. The undersigned is not weak to that any more.”', '“Initial here. No? Then I’ll initial it for you.”'],
    fine: ['“A small fee. Each.”', '“That’s the standing-about charge.”'],
    windup: ['The Champion stopped reading, and picked up the hammer.'],
    hammer: ['The Toll Hammer came down. It was, technically, a toll.'],
    refused: ['“She said *no*,” said the Warrior, who had not been asked, warmly. She gained 1 Focus.'],
    signed: ['You signed. The clerk blew on the ink and winked at you.'],
    guest: ['The porter from town ran in, punched somebody, and apologised.', 'The porter came back for her hat, and punched somebody else on the way.'],
    crowned: ['The Crown rang once. Nobody told this part as a joke.'],
    guard: ['She braced. It looked good. She knew.'],
    won: ['The Champion paid for supper, which was the bet. The clerk asked for a receipt.'],
    lost: ['She carried all five of them back to the inn. She went back for the fifth.'],
  }
  Object.assign(SAY, {
    miss: ['It bounced off the door. She had another idea, though. She always has another idea.'],
    plank: [n => n === 1 ? 'One plank left. You could see her thinking about it.' : `A plank came off the door. ${['', '', 'Two', 'Three'][n]} to go.`],
    arrive: ['And *that’s* when you came round the corner, holding the Crown. It rang. She stood up straighter.'],
    lift: ['She picked up the water trough, water and all. It lands in two rounds.'],
    pose: ['She held it up there and waited to be admired. It lands *next* round.'],
    trough: ['The trough came down.'],
    shove: ['“’Scuse me, love.” She was very strong and very nice about it.'],
    breakBruiser: ['The door gave up. So did the trough. It was *cold*, and she was under it.'],
    breakLate: ['The door gave up. She looked at the handle, still in her hand.'],
    now: ['Now. Everything she’s got.'],
    hint0: ['Hint: a shield only breaks to the right kind of hit. If one bounces, try her other one.'],
    hint1: ['Hint: that trough lands two rounds after she lifts it. Save your Focus, and take the last planks off in one go.'],
    wonFirst: ['The orc got up, soaked, and shook everybody’s hand. “Same time next week?”'],
    lostFirst: ['The orc put her down gently on a sack of flour. She apologised to the flour.'],
  })
  const said = {}, taught = new Set()
  // The first fight waits a moment on each new idea, the first time only.
  const lesson = async key => { if (fight !== 'first' || taught.has(key)) return; taught.add(key); await new Promise(done => setTimeout(done, 1500)) }
  const line = (k, arg) => { const l = SAY[k]; if (!l) return null; said[k] = ((said[k] ?? -1) + 1) % l.length; return typeof l[said[k]] === 'function' ? l[said[k]](arg) : l[said[k]] }

  let fight = 'first', hero = 'warrior', losses = 0, full = false, turned = false, scale = 1, state, view, busy = false, focus = 0, aim = null, menu = null, speed = 1, sound = false, audio = null

  root.innerHTML = `<div class="sk-bar"><span class="sk-tools"><button data-fight="first" aria-pressed="true">1 · The first fight</button><button data-fight="boss" aria-pressed="false">2 · The boss</button><span class="sk-who"></span></span><span class="sk-tools"><button data-size aria-pressed="false">667 × 375</button><button data-speed aria-pressed="false">2× speed</button><button data-sound aria-pressed="false">Sound</button><button data-again>Start again</button></span></div>
  <div class="sk-fit"><div class="sk-phone" data-w="844"><div class="sk-sky"></div><div class="sk-hills"></div><div class="sk-river"></div><div class="sk-bridge"></div><div class="sk-field"></div><div class="sk-near"></div>
  <div class="sk-ribbon" aria-label="Turn order"></div><p class="sk-say" role="status"></p><div class="sk-cards"></div><div class="sk-cmd"></div><div class="sk-over" hidden></div><div class="sk-flash"></div><button class="sk-close" aria-label="Close the fight">✕</button></div><button class="sk-cover" data-play>Tap to play</button></div>`
  const phone = $('.sk-phone'), field = $('.sk-field')

  const wait = ms => new Promise(done => setTimeout(done, ms / speed))
  function tone(freq, ms, type = 'sine', gain = 0.12, slide = 0) {
    if (!sound) return
    audio ??= new AudioContext()
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + ms / 1000)
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000)
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + ms / 1000)
  }
  // Full screen fills a phone held either way: held upright, the fight turns on its side.
  function fitFull() {
    const W = innerWidth, H = innerHeight
    turned = H > W
    const long = turned ? H : W, short = turned ? W : H, w = long < 760 ? 667 : 844
    const k = Math.min(1.7, long / w, short / 340), h = Math.min(430, short / k)
    phone.dataset.w = w; phone.style.width = `${w}px`; phone.style.height = `${h}px`; scale = k
    phone.style.transform = turned ? `translate(${(W + h * k) / 2}px, ${(H - w * k) / 2}px) rotate(90deg) scale(${k})` : `translate(${(W - w * k) / 2}px, ${(H - h * k) / 2}px) scale(${k})`
  }
  function setFull(on) {
    full = on
    $('.sk-fit').classList.toggle('full', on); document.documentElement.classList.toggle('sk-lock', on)
    if (on) { if (matchMedia('(pointer: coarse)').matches) document.documentElement.requestFullscreen?.().catch(() => {}) }
    else { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); phone.dataset.w = root.querySelector('[data-size]').getAttribute('aria-pressed') === 'true' ? 667 : 844 }
    fit()
  }
  const fit = () => { if (full) { $('.sk-fit').style.height = ''; return fitFull() } turned = false; const w = +phone.dataset.w, h = w === 844 ? 390 : 375, k = Math.min(1, $('.sk-fit').clientWidth / w); phone.style.width = `${w}px`; phone.style.height = `${h}px`; phone.style.transform = `scale(${k})`; $('.sk-fit').style.height = `${h * k}px`; scale = k }
  addEventListener('resize', fit)

  const SPOTS = { bruiser: [30, 68], champion: [27, 63], clerk: [11, 58], warrior: [58, 66], spellblade: [66, 58], mage: [75, 66], summoner: [83, 57], healer: [91, 66] }
  function build() {
    field.innerHTML = [...state.foes, ...state.heroes].map(u => `<div class="sk-unit ${u.side}" data-id="${u.id}" style="left:${fight === 'first' && u.side === 'hero' ? 68 : SPOTS[u.id][0]}%;top:${fight === 'first' && u.side === 'hero' ? 67 : SPOTS[u.id][1]}%">
      ${u.side === 'foe' ? `<button class="sk-aim" aria-label="Aim at the ${u.name}">${figure(u)}</button><div class="sk-intent"></div><div class="sk-plate"></div>` : heroine(u.id)}</div>`).join('')
    field.querySelectorAll('.sk-unit.foe').forEach(el => el.querySelector('.sk-aim').addEventListener('click', () => { if (busy) return; aim = el.dataset.id; draw() }))
  }
  const el = id => field.querySelector(`[data-id="${id}"]`)

  function draw() {
    const v = view, who = busy ? null : S.actor(state)
    if (who && !S.targets(state).includes(aim)) aim = S.targets(state)[0]
    if (who) focus = Math.min(focus, who.focus, S.SPEND_MAX)
    for (const f of v.foes) {
      const node = el(f.id)
      const look = `${f.shield}${f.hammerIn > 0 && !f.broken}`
      if (f.look === 'bruiser' && node.dataset.look !== look) { node.dataset.look = look; $('.sk-aim', node).innerHTML = figure(f) }
      node.classList.toggle('broken', !!f.broken && f.hp > 0); node.classList.toggle('gone', f.hp <= 0); node.classList.toggle('aimed', !!who && aim === f.id)
      $('.sk-plate', node).innerHTML = f.hp <= 0 ? '' : `<span class="sk-hp"><i style="width:${100 * f.hp / f.maxHp}%"></i></span><span class="sk-weak"><b class="sk-shield">${f.broken ? 'BROKEN' : f.shield}</b>${f.weak.map(k => f.locked.includes(k) ? '<i class="lock" title="Struck out by a clause">§</i>' : f.known.includes(k) ? `<i title="${k}">${icon(k, 13)}</i>` : '<i title="Not found yet">?</i>').join('')}</span>`
      const i = f.intent
      $('.sk-intent', node).innerHTML = !i || f.hp <= 0 || f.broken ? '' : `<span class="${['hammer', 'windup', 'lift', 'pose', 'trough'].includes(i.move) ? 'hot' : ''}">${i.label}${i.target ? ` ${face(i.target)}` : ''}${f.doubled ? ' ×2' : ''}</span>`
    }
    for (const h of v.heroes) { const n = el(h.id); n.classList.toggle('kneel', h.hp <= 0); n.classList.toggle('now', who?.id === h.id); n.classList.toggle('brace', !!h.guard || !!h.taunt) }
    const left = v.order.slice(busy ? 0 : v.turn).filter(id => (v.heroes.find(h => h.id === id) ?? v.foes.find(f => f.id === id)).hp > 0)
    const tok = (id, next) => { const f = v.foes.find(x => x.id === id); return `<span class="${f ? 'foe' : 'hero'}${next ? ' next' : ''}${f?.broken > (next ? 1 : 0) ? ' out' : ''}">${face(id)}</span>` }
    $('.sk-ribbon').innerHTML = left.map(id => tok(id, false)).join('') + '<em>next</em>' + (v.nextOrder ?? []).filter(id => (v.heroes.find(h => h.id === id) ?? v.foes.find(f => f.id === id)).hp > 0).map(id => tok(id, true)).join('')
    $('.sk-cards').innerHTML = v.heroes.map(h => `<button class="sk-card${who?.id === h.id ? ' now' : ''}${menu?.pick ? ' pick' : ''}" data-id="${h.id}" ${menu?.pick && h.hp > 0 ? '' : 'tabindex="-1"'} aria-label="${h.name}, ${h.hp} HP, ${h.sp} SP, ${h.focus} Focus">${face(h.id)}<span class="sk-nums"><b>${h.hp}</b><small>${h.sp}</small></span><span class="sk-hp"><i style="width:${100 * h.hp / h.maxHp}%"></i></span><span class="sk-sp"><i style="width:${100 * h.sp / h.maxSp}%"></i></span><span class="sk-pips${v.crown ? '' : ' none'}">${[0, 1, 2, 3, 4].map(n => `<i class="${n < h.focus ? 'on' : ''}${who?.id === h.id && n < h.focus && n >= h.focus - focus ? ' use' : ''}"></i>`).join('')}</span>${h.dared ? '<u>dared</u>' : h.might ? '<u>Might</u>' : ''}</button>`).join('')
    root.querySelectorAll('.sk-card').forEach(c => c.addEventListener('click', () => { if (menu?.pick && !busy) go({ do: 'skill', skill: menu.pick, target: c.dataset.id, focus }) }))
    commands(who)
    if (state.offer && !busy) offer()
  }

  function commands(who) {
    const box = $('.sk-cmd')
    if (!who) { box.innerHTML = ''; return }
    const f = aim && S.unit(state, aim), known = k => f && f.known.includes(k) && !f.locked.includes(k)
    const crown = state.trueLove === who.id && !state.crownedUsed
    const list = menu?.open ? `<div class="sk-skills">${who.skills.map(id => { const k = S.SKILLS[id]; return `<button data-skill="${id}" ${who.sp < k.sp ? 'disabled' : ''}><b>${k.name}${k.kind ? ` ${icon(k.kind === 'both' ? who.arm : who[k.kind], 12)}${k.kind === 'both' ? icon(who.art, 12) : ''}` : ''}</b><small>${k.text}</small><em>${k.sp}</em></button>` }).join('')}</div>` : menu?.pick ? '<p class="sk-hint">Tap a friend’s card</p>' : ''
    const arm = `<button class="sk-c${known(who.arm) ? ' good' : ''}" data-do="arm">${icon(who.arm, 20)}<small>${who.arm}</small></button>`, art = `<button class="sk-c${known(who.art) ? ' good' : ''}" data-do="art">${icon(who.art, 20)}<small>${who.art}</small></button>`
    box.innerHTML = `${list}<div class="sk-focus"${state.crown ? '' : ' hidden'}><button data-focus aria-label="Focus to spend: ${focus}">Focus ${focus ? '+' + focus : '0'}</button></div>
      ${S.LEAD[who.id] === 'arm' ? arm + art : art + arm}<button class="sk-c" data-do="skills" aria-expanded="${!!menu?.open}">Skills</button><button class="sk-c" data-do="guard">Guard</button>${crown ? `<button class="sk-c crown" data-do="crowned" ${who.focus < 3 ? 'disabled' : ''}>Crowned Strike<small>3 Focus</small></button>` : ''}`
    const act = { arm: () => go({ do: 'attack', kind: who.arm, target: aim, focus }), art: () => go({ do: 'attack', kind: who.art, target: aim, focus }), skills: () => { menu = menu?.open || menu?.pick ? null : { open: true }; draw() }, guard: () => go({ do: 'guard', focus: 0 }), crowned: () => go({ do: 'crowned', target: aim }) }
    box.querySelectorAll('[data-do]').forEach(b => slide(b, b.dataset.do === 'arm' || b.dataset.do === 'art', act[b.dataset.do]))
    box.querySelectorAll('[data-skill]').forEach(b => slide(b, true, () => { const id = b.dataset.skill, k = S.SKILLS[id]; if (k.to === 'ally') { menu = { pick: id }; draw() } else go({ do: 'skill', skill: id, target: k.to === 'foe' ? aim : undefined, focus }) }))
    $('[data-focus]').addEventListener('click', () => { focus = focus >= Math.min(3, who.focus) ? 0 : focus + 1; if (focus) tone(330 * 1.25 ** focus, 160, 'triangle'); draw() })
  }

  // A tap does it; a slide up adds Focus for every 26 px, and letting go does it.
  // A phone sends no click after a slide, so letting go of one acts by itself and swallows the click a mouse still sends.
  const upward = e => (turned ? -e.clientX : e.clientY) / scale
  function slide(b, boosts, act) {
    let y = null, set = false, done = 0
    b.addEventListener('pointerdown', e => { y = upward(e); set = false; b.setPointerCapture(e.pointerId) })
    b.addEventListener('pointerup', () => { if (y !== null && set && !busy) { done = Date.now(); act() } y = null })
    b.addEventListener('pointermove', e => {
      if (y === null || !boosts) return
      const n = Math.max(0, Math.min(3, S.actor(state)?.focus ?? 0, Math.floor((y - upward(e)) / 26)))
      if ((n > 0 || set) && n !== focus) { focus = n; set = true; tone(330 * 1.25 ** n, 120, 'triangle'); $('[data-focus]').textContent = `Focus ${n ? '+' + n : '0'}`; b.dataset.boost = n }
    })
    b.addEventListener('click', () => { y = null; if (!busy && Date.now() - done > 400) act() })
    b.addEventListener('pointercancel', () => { y = null })
  }

  function offer() {
    const over = $('.sk-over')
    over.hidden = false
    over.innerHTML = `<div class="sk-paper"><b>An offer, in writing</b><p>“Two Focus for each of your ladies, now. In return, my friend’s next swing lands twice as hard, this round only. And you’d have to be nice to me.”</p><small>${state.foes[0].broken ? 'The Champion’s Broken. She can’t swing at anybody this round.' : 'The Champion’s standing, and she’s looking at someone.'}</small><div><button data-sign>Sign it</button><button data-no>“No, thank you”</button></div></div>`
    $('[data-sign]').addEventListener('click', () => { over.hidden = true; go({ do: 'sign' }) })
    $('[data-no]').addEventListener('click', () => { over.hidden = true; go({ do: 'refuse' }) })
    say('The Clerk held out a pen. She held it rather close.')
  }

  const say = t => { if (t) $('.sk-say').innerHTML = t.replace(/\*(.+?)\*/g, '<i>$1</i>') }
  const pop = (id, text, cls = '') => { const n = document.createElement('span'); n.className = `sk-pop ${cls}`; n.textContent = text; n.style.setProperty('--dx', `${(Math.random() * 40 - 20).toFixed(0)}px`); el(id).append(n); setTimeout(() => n.remove(), 900 / speed) }
  const jolt = (node, cls, ms) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); setTimeout(() => node.classList.remove(cls), ms / speed) }

  async function go(command) {
    if (busy) return
    const after = S.step(state, command)
    if (after === state) return
    busy = true; menu = null
    view = structuredClone(state)
    const spent = focus; focus = 0
    const V = id => view.heroes.find(h => h.id === id) ?? view.foes.find(f => f.id === id)
    draw()
    let burst = 0
    for (const e of after.events) {
      if (e.kind === 'act') { const n = el(e.id); jolt(n, 'lunge', 420); if (e.do === 'guard') say(line('guard')); if (e.do !== 'crowned') V(e.id).focus -= e.focus; await wait(170) }
      else if (e.kind === 'crowned') { V(e.id).focus -= 3; phone.classList.add('crowning'); say(line('crowned')); tone(660, 1600, 'sine', 0.2); tone(990, 1600, 'sine', 0.1); await wait(calm ? 500 : 1300) }
      else if (e.kind === 'hit') {
        const f = V(e.id); f.hp = Math.max(0, f.hp - e.amount)
        if (e.weak && f.shield > 0) f.shield = Math.max(0, f.shield - (e.with === 'crown' ? 3 : 1))
        if (e.with !== 'crown' && f.weak.includes(e.with) && !f.known.includes(e.with)) f.known.push(e.with)
        pop(e.id, e.amount, e.broken ? 'huge' : e.weak ? 'weak' : ''); jolt(el(e.id), 'shake', 260)
        if (e.weak) tone(980, 260, 'triangle'); else tone(150, 110, 'square', 0.07, 70)
        if (e.broken && e.amount > 700 && !burst++) say(line('burst')); else if (!e.broken && !burst) say(fight === 'first' ? (e.weak ? line('plank', f.shield) : e.broken ? null : line('miss')) : line(e.weak ? 'weak' : 'plain'))
        draw(); await wait(e.with === 'crown' ? 700 : 230)
        phone.classList.remove('crowning')
        if (!e.broken) await lesson(e.weak ? 'weak' : 'miss')
      }
      else if (e.kind === 'break') {
        const f = V(e.id); f.broken = 2; f.shield = 0; f.intent = null; draw(); pop(e.id, 'BREAK', 'break'); say(line(e.id === 'champion' ? 'breakChampion' : e.id === 'clerk' ? 'breakClerk' : f.hammerIn > 0 ? 'breakBruiser' : 'breakLate')); f.hammerIn = 0
        tone(1800, 400, 'sawtooth', 0.06, 300); tone(90, 500, 'square', 0.1, 40); if (!calm) { phone.classList.add('stopped'); await wait(420); phone.classList.remove('stopped') } await wait(480)
      }
      else if (e.kind === 'struck') { const f = V(e.id); f.locked = e.what ? f.locked.filter(k => k !== e.what) : []; pop(e.id, e.what ? 'clause struck' : 'clauses void', 'note'); draw(); await wait(350) }
      else if (e.kind === 'read') { V(e.id).known = [...V(e.id).weak]; say('She read her like a book. It was that sort of book.'); draw(); await wait(500) }
      else if (e.kind === 'heal') { const h = V(e.id); h.hp += e.amount; pop(e.id, `+${e.amount}`, 'heal'); tone(520, 220); draw(); await wait(160) }
      else if (e.kind === 'pep') { V(e.id).focus = Math.min(5, V(e.id).focus + e.n); pop(e.id, `+${e.n} Focus`, 'note'); say('A pep talk. Mostly it was about somebody’s hair.'); draw(); await wait(380) }
      else if (e.kind === 'delay') { pop(e.id, 'to the back', 'note'); await wait(300) }
      else if (e.kind === 'move') { jolt(el(e.id), 'lungef', 420); say(line(e.move)); if (e.move === 'lift') { V(e.id).hammerIn = 3; draw(); tone(140, 900, 'sawtooth', 0.05, 420) } await wait(['windup', 'draft', 'lift', 'pose'].includes(e.move) ? 1000 : 260); if (e.move === 'lift') await lesson('lift') }
      else if (e.kind === 'hurt') { const h = V(e.id); h.hp = Math.max(0, h.hp - e.amount); pop(e.id, e.amount, 'ouch'); jolt(el(e.id), 'shake', 260); tone(110, 160, 'square', 0.08, 60); draw(); await wait(200) }
      else if (e.kind === 'kneel') { say(line('kneel')); draw(); await wait(500) }
      else if (e.kind === 'dare') { const h = V(e.id); h.dared = 2; h.focus = Math.min(5, h.focus + 1); pop(e.id, '+1 Focus', 'note'); draw(); await wait(700) }
      else if (e.kind === 'arrive') { view.crown = true; for (const h of view.heroes) h.focus = 1; say(line('arrive')); tone(660, 1400, 'sine', 0.18); tone(990, 1400, 'sine', 0.08); draw(); await wait(900); await lesson('arrive') }
      else if (e.kind === 'clause') { V(e.id).locked.push(e.what); draw(); await wait(300) }
      else if (e.kind === 'guest') { say(line('guest')); await wait(450) }
      else if (e.kind === 'signed') { for (const h of view.heroes) if (h.hp > 0) h.focus = Math.min(5, h.focus + 2); say(line('signed')); draw(); await wait(900) }
      else if (e.kind === 'refused') { if (e.id) { V(e.id).focus = Math.min(5, V(e.id).focus + 1); pop(e.id, '+1 Focus', 'note'); say(line('refused')) } draw(); await wait(1300) }
      else if (e.kind === 'round') { for (const f of view.foes) { const g = after.foes.find(x => x.id === f.id); f.intent = null; if (e.n === after.round) Object.assign(f, { broken: g.broken, shield: g.shield }) } if (e.n > 1 && fight === 'boss') say(line('round')); draw(); await wait(150) }
      else if (e.kind === 'beaten') { V(e.id).hp = 0; draw(); await wait(500) }
    }
    state = after; view = state; busy = false
    draw()
    if (state.over) end()
    else if (fight === 'first' && state.foes[0].broken) say(line('now'))
  }

  function end() {
    const over = $('.sk-over'), won = state.over === 'won', first = fight === 'first'
    if (!won) losses++
    say(line(first ? (won ? 'wonFirst' : 'lostFirst') : state.over)); tone(won ? 660 : 200, 700, 'triangle')
    const hint = first && !won ? SAY[state.foes[0].known.length ? 'hint1' : 'hint0'][0] : ''
    const text = first
      ? won ? `Round ${state.round}. Her street’s her own again, and you two should probably be introduced.` : 'The orc carries her home, puts the kettle on, and leaves a note: “Good arm! Again tomorrow?”'
      : won ? `Round ${state.round}, ${state.heroes.filter(S.up).length} still standing. The Champion’s buying.` : 'You wake up at the inn. There’s an invoice under the door: “Carrying, five. Compliments, eleven.”'
    over.hidden = false
    over.innerHTML = `<div class="sk-paper"><b>${won ? (first ? 'Won, and wet' : 'The bridge is open') : 'She wins this one'}</b><p>${text}</p>${hint ? `<small>${hint}</small>` : ''}<div>${first && won ? '<button data-on>On to the boss</button>' : ''}<button data-re>${won ? 'Again' : 'Again, right now'}</button></div></div>`
    $('[data-re]').addEventListener('click', fresh)
    $('[data-on]')?.addEventListener('click', () => choose('boss'))
  }

  function fresh() {
    if (busy) return
    state = S.start({ fight, hero, seed: (Date.now() % 100000) + 1, again: fight === 'first' && losses > 0 }); view = state; focus = 0; menu = null; aim = fight === 'first' ? 'bruiser' : 'clerk'
    $('.sk-over').hidden = true
    phone.classList.toggle('street', fight === 'first')
    build()
    say(fight === 'boss' ? 'Tuesday, then. One bridge, one orc, and one woman with a great deal of paper.'
      : losses ? 'Again, then. This time you were there from the start.' : 'She was only a customer, until she took the pub’s door off. She liked the door. She kept it.')
    draw()
  }
  function choose(next) {
    if (busy) return
    fight = next; losses = 0; taught.clear()
    root.querySelectorAll('[data-fight]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fight === fight))
    $('.sk-who').innerHTML = fight === 'first' ? Object.keys(S.HERO).map(id => `<button data-hero="${id}" aria-pressed="${id === hero}" aria-label="${S.HERO[id].name}" title="${S.HERO[id].name}">${face(id)}</button>`).join('') : ''
    root.querySelectorAll('[data-hero]').forEach(b => b.addEventListener('click', () => { if (busy) return; hero = b.dataset.hero; choose('first') }))
    fresh()
  }
  root.querySelectorAll('[data-fight]').forEach(b => b.addEventListener('click', () => choose(b.dataset.fight)))
  $('[data-again]').addEventListener('click', fresh)
  const toggle = (sel, fn) => $(sel).addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); fn(on) })
  toggle('[data-speed]', on => { speed = on ? 2 : 1 })
  toggle('[data-sound]', on => { sound = on; if (on) tone(660, 200, 'triangle') })
  toggle('[data-size]', on => { phone.dataset.w = on ? 667 : 844; fit() })
  // The page's first picture is the first fight, and any play button opens it full screen.
  const poster = document.getElementById('poster')
  if (poster) poster.insertAdjacentHTML('afterbegin', `<div class="sk-sky"></div><div class="sk-hills"></div><div class="sk-bridge"></div><div class="po-orc">${bruiser(4, true)}</div><div class="po-her">${heroine('warrior')}</div>`)
  document.querySelectorAll('[data-play]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); if (!b.closest('#sketch') && !busy) choose('first'); setFull(true) }))
  $('.sk-close').addEventListener('click', () => setFull(false))
  addEventListener('keydown', e => { if (e.key === 'Escape' && full) setFull(false) })
  // A new version of the page reloads it for whoever has it open: the fight goes on where it was.
  const hot = globalThis.claude?.hot
  fit(); choose('first')
  hot?.snapshot(() => ({ fight, hero, losses, full, state }))
  hot?.ready?.(d => { if (!d?.state || busy) return; hero = d.hero; choose(d.fight); losses = d.losses; state = view = d.state; build(); draw(); if (state.over) end(); if (d.full) setFull(true) })
  globalThis.sketchDebug = { get state() { return state }, get busy() { return busy }, go }
})()
