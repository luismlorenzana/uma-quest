// Everything over the stage: the turn order, the storyteller, what each foe's hiding and about to do, the cards, and her commands.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from 'react'
import { advise, BOND, counts, CROWN, encounterOf, FOCUS, GIFTS, giftOf, HINT_AFTER, kindsOf, nextTurns, openTo, purseOf, refusal, result, seenIntents, SKILLS, type Fight, type Foe, type Heroine, type Kind, type Move, type SkillId } from '@quest/rules/battle'
import { herTurn, isHushed, kindsNow, TROUBLE_WORDS, type Director } from './director'
import { heroineAbout, foeAbout, intentWords, WHY, type About } from './about'
import type { Lines } from './lines'
import { CrownMark, Drop, Mark } from './marks'
import { ABOUT, KIND_WORDS } from './words'
import { LossPicture, losingLines, winnerOf } from './Losing'

/** `*word*` is said louder. */
export const loud = (line: string): ReactNode[] => line.split('*').map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export interface OverlayProps {
  director: Director
  lines: Lines
  faces: Readonly<Record<string, string>>
  mark(key: string): (el: HTMLElement | null) => void
  losses: number
  quick: boolean
  onMove(move: Move): void
  onQuick(on: boolean): void
  onAgain(): void
  onDone(): void
  onLater?: (() => void) | undefined
  /** On the road or below: Camp at the last fire, rather than Again. */
  onCamp?: (() => void) | undefined
}
/** One of your own to pick, for a skill, a Flourish or the Crown's light. */
interface Asking { label: string; may: readonly string[]; go(id: string): void }

export function Overlay({ director, lines, faces, mark, losses, quick, onMove, onQuick, onAgain, onDone, onLater, onCamp }: OverlayProps) {
  const shown = useSyncExternalStore(director.subscribe, director.snapshot), { fight, busy } = shown, { name } = lines
  const [focus, setFocus] = useState(0), [aimed, setAimed] = useState<string | null>(null), [open, setOpen] = useState(false), [asking, setAsking] = useState<Asking | null>(null), [note, setNote] = useState<About | null>(null), [auto, setAuto] = useState(false)
  const her = herTurn(shown), over = !busy && fight.over !== null, allows = useMemo<ReadonlySet<Move['do']>>(() => new Set(encounterOf(fight.order).allows), [fight.order])
  const standing = fight.foes.filter((f) => f.hp > 0), crowd = fight.heroines.length > 1, tight = standing.length > 4
  const aim = standing.find((f) => f.id === aimed) ?? standing.find((f) => f.id === her?.dared?.by) ?? standing.find((f) => f.broken) ?? standing[0]
  const limit = her ? purseOf(her) : 0
  const spend = Math.min(focus, limit)
  // The first fight offers the cost of a timely Break, then a full follow-up.
  // No attack is automatic. Sliding the move still picks any legal amount.
  const street = fight.order.encounter.startsWith('first.')
  const ready = aim?.broken ? limit : aim?.raised === 1 ? aim.shield - 1 : 0
  const offer = street && ready <= limit ? ready : 0
  const nextFocus = offer > 1 ? (spend ? 0 : offer) : spend >= limit ? 0 : spend + 1
  // After two losses, the right move glows.
  const tip = losses >= HINT_AFTER && her ? advise(fight) : null

  // Keep the lesson at the decision, even if the animation was fast. Leave the action lines to the pack.
  const learning = her && !busy && !losses && street
  const hint = learning && aim && !spend && !open && !asking
    ? aim.broken ? 'Break: she misses a turn. Double damage!'
      : fight.crown ? 'Focus adds extra hits.'
        : 'Hit a weak spot: −1 shield. Zero: she misses a turn.'
    : undefined

  const act = (move: Move): void => {
    const why = refusal(fight, move)
    if (why) { setNote({ title: 'Not now', text: WHY[why](fight, name) }); return }
    setOpen(false); setAsking(null); setNote(null)
    if (!['crown', 'flourish', 'sign', 'lunch'].includes(move.do)) setFocus(0)
    onMove(move)
    void director.act(move)
  }
  useEffect(() => { setOpen(false); setAsking(null) }, [her?.id, busy])
  // She picks for herself, a moment after it's her turn. The big moves are left to you.
  useEffect(() => {
    if (!auto || !her || over) return
    const timer = setTimeout(() => { const move = advise(fight); if (move) act(move) }, quick ? 180 : 360)
    return () => { clearTimeout(timer) }
  }, [auto, her, over, fight]) // eslint-disable-line react-hooks/exhaustive-deps -- a new fight is a new turn
  useEffect(() => { if (!note) return; const timer = setTimeout(() => { setNote(null) }, 6000); return () => { clearTimeout(timer) } }, [note])

  const attack = (kind: Kind, n: number) => { if (aim) act({ do: 'attack', kind, target: aim.id, focus: n }) }
  const mine = fight.heroines.map((h) => h.id)
  const use = (skill: SkillId, n: number) => {
    const { to, name: label } = SKILLS[skill], one = (target: string): Move => ({ do: 'skill', skill, target, focus: n })
    if (to === 'foe') { if (aim) act(one(aim.id)); return }
    if (to !== 'friend' && to !== 'fallen' && to !== 'two') { act({ do: 'skill', skill, focus: n }); return }
    if (to === 'two') {
      const pair = (a: string, b: string): Move => ({ do: 'skill', skill, target: a, other: b, focus: n }), first = mine.filter((a) => mine.some((b) => !refusal(fight, pair(a, b))))
      if (!first.length) { act(pair(mine[0]!, mine[0]!)); return }
      ask({ label: `${label}: who first?`, may: first, go: (a) => { ask({ label: `${label}: and who with?`, may: mine.filter((b) => !refusal(fight, pair(a, b))), go: (b) => { act(pair(a, b)) } }) } })
      return
    }
    const may = mine.filter((id) => !refusal(fight, one(id)))
    if (!may.length) { act(one(her!.id)); return }
    ask({ label: `${label}: who’s it for?`, may, go: (id) => { act(one(id)) } })
  }
  const ask = (a: Asking) => { setOpen(false); setNote(null); setAsking(a) }
  const lend = () => {
    const may = mine.filter((to) => !refusal(fight, { do: 'crown', to }))
    if (may.length) ask({ label: 'Who gets the light?', may, go: (to) => { act({ do: 'crown', to }) } }); else act({ do: 'crown', to: her!.id })
  }
  const flourish = () => {
    const at = her?.gift && giftOf(her.gift).at
    if (at === 'friend') { const may = mine.filter((target) => !refusal(fight, { do: 'flourish', target })); if (may.length) { ask({ label: `${GIFTS[her!.gift!].name}: who’s it for?`, may, go: (target) => { act({ do: 'flourish', target }) } }); return } }
    const target = at === 'broken' ? (aim?.broken ? aim : standing.find((f) => f.broken)) : aim
    act({ do: 'flourish', ...(at && target && { target: target.id }) })
  }

  const about = useHold(setNote)
  const tell = (a: About) => () => a
  return (
    <div className={`qf-over ${crowd ? 'crowd' : ''} ${tight ? 'tight' : ''} ${standing.length === 1 ? 'lone' : ''}`} {...about.on} data-asking={asking ? true : undefined}>
      <Ribbon fight={fight} faces={faces} name={name} hold={about.hold(tell({ title: 'Who’s next', text: ABOUT.order }))} />
      <p className="qf-say" role="status">{loud(hint ?? shown.line)}</p>
      {shown.title && <p className="qf-title" aria-hidden>{shown.title.by && faces[shown.title.by] && <img src={faces[shown.title.by]} alt="" />}<b>{shown.title.text}</b></p>}

      {fight.foes.map((foe) => foe.hp > 0 && (
        <div key={foe.id}>
          <div ref={mark(`${foe.id}|head`)} className="qf-at">
            {!over && <button type="button" className={`qf-body ${aim === foe ? 'aimed' : ''}`} aria-pressed={aim === foe} aria-label={`Aim at ${name(foe.id)}`} {...about.hold(() => foeAbout(fight, foe, name))} onClick={() => { if (aim === foe) setNote(foeAbout(fight, foe, name)); else setAimed(foe.id) }} />}
            {!over && <Intends fight={fight} foe={foe} faces={faces} name={name} short={fight.foes.length > 2} />}
          </div>
          <div ref={mark(`${foe.id}|foot`)} className="qf-at"><Plate foe={foe} aimed={!!her && aim === foe && standing.length > 1} name={name} /></div>
        </div>
      ))}
      {[...fight.heroines, ...fight.foes].map(({ id }) => (
        <div key={`pops-${id}`} ref={mark(`${id}|pop`)} className="qf-at">
          {shown.pops.filter((p) => p.on === id).map((p) => <span key={p.key} className={`qf-pop ${p.tone}`} style={{ left: `${((p.key * 37) % 50) - 25}px`, top: `${-((p.key % 3) * 25)}px` }}>{p.text}</span>)}
          {shown.says?.who === id && <q key={shown.says.key} className="qf-says">{loud(shown.says.line)}</q>}
        </div>
      ))}

      {!over && <div className="qf-tools" role="toolbar" aria-label="Speed">
        <button type="button" aria-pressed={auto} onClick={() => { setAuto(!auto) }} {...about.hold(tell({ title: 'Auto', text: ABOUT.auto }))}>Auto</button>
        <button type="button" aria-pressed={quick} aria-label="Twice the speed" onClick={() => { onQuick(!quick) }} {...about.hold(tell({ title: 'Twice the speed', text: ABOUT.quick }))}>2×</button>
      </div>}

      {fight.gate && <div className="qf-gate" role="meter" aria-label={`The gate: ${fight.gate.hp} of ${fight.gate.maxHp}, round ${fight.round} of ${fight.gate.rounds}`} aria-valuenow={fight.gate.hp} aria-valuemin={0} aria-valuemax={fight.gate.maxHp}
        {...about.hold(tell({ title: 'The gate', text: ABOUT.gate }))}>
        <b>The gate</b><span><i style={{ width: `${Math.round((100 * fight.gate.hp) / fight.gate.maxHp)}%` }} /></span><small>Round {fight.round} of {fight.gate.rounds}</small>
      </div>}

      <div className="qf-foot">
        {fight.bench.length > 0 && <div className="qf-bench" aria-label="The second row">
          {fight.bench.map((b) => <span key={b.id} className={`qf-mate ${b.hp <= 0 ? 'out' : ''}`} title={name(b.id)}>
            <b>{name(b.id).replace(/^the /i, '').charAt(0).toUpperCase()}</b><i style={{ width: `${Math.round((100 * b.hp) / b.maxHp)}%` }} />
          </span>)}
        </div>}
        <div className="qf-cards">
          {fight.heroines.map((h) => {
            const may = asking?.may.includes(h.id) ?? false
            return <Card key={h.id} h={h} face={faces[h.id]} name={name(h.id)} now={her?.id === h.id} spend={her?.id === h.id ? spend : 0} aimedAt={standing.some((f) => f.aim === h.id && f.raised > 0)} may={may} sp={allows.has('skill')} pips={fight.crown}
              hold={about.hold(() => heroineAbout(fight, h, name))} onTap={() => { if (may) asking!.go(h.id); else setNote(heroineAbout(fight, h, name)) }} />
          })}
        </div>
        {her && !over && (
          <div className="qf-hand">
            {asking ? <div className="qf-ask"><p role="status">{asking.label}</p><button type="button" className="qf-chip" onClick={() => { setAsking(null) }}>Back</button></div> : (
              <>
                {open && <div className="qf-skills" role="menu" aria-label="Skills">
                  {her.skills.map((id) => <SkillRow key={id} id={id} her={her} why={reasonFor(fight, her, id, aim)} spend={spend} glows={tip?.do === 'skill' && tip.skill === id} onSlide={setFocus} onGo={(n) => { use(id, n) }} hold={about.hold(tell({ title: SKILLS[id].name, text: `${SKILLS[id].text}. ${SKILLS[id].sp} SP.` }))} />)}
                </div>}
                <div className="qf-extra">
                  {her.offer && <button type="button" className="qf-chip warm" onClick={() => { act({ do: 'sign' }) }} {...about.hold(tell({ title: 'Sign it', text: ABOUT.sign }))}>Sign it</button>}
                  {her.partner && fight.bench.length > 0 && allows.has('tag') && <button type="button" className="qf-chip" aria-disabled={!!refusal(fight, { do: 'tag' }) || undefined} onClick={() => { if (!refusal(fight, { do: 'tag' })) act({ do: 'tag' }) }} {...about.hold(tell({ title: 'Tag', text: ABOUT.tag }))}>Tag {name(her.partner)}</button>}
                  {fight.gate && <button type="button" className="qf-chip warm" aria-pressed={fight.gate.guard === her.id} onClick={() => { act({ do: 'guard', gate: true }) }} aria-label="Guard the gate" {...about.hold(tell({ title: 'Guard the gate', text: ABOUT.gate }))}>Gate</button>}
                  {fight.lunch > 0 && allows.has('lunch') && standing.some((f) => f.power === 'fang') && <button type="button" className="qf-chip" onClick={() => { act({ do: 'lunch' }) }} {...about.hold(tell({ title: 'Lunch', text: ABOUT.lunch }))}>Lunch</button>}
                  {fight.partyCrown && allows.has('party-crown') && <button type="button" className="qf-chip gold" onClick={() => { act({ do: 'party-crown' }) }} {...about.hold(tell({ title: 'All five at once', text: ABOUT['party-crown'] }))}>All five</button>}
                  {her.perks.trueLove && !her.had.strike && allows.has('strike') && <button type="button" className="qf-chip gold" aria-disabled={her.focus < BOND.strike.focus || undefined} onClick={() => { if (aim) act({ do: 'strike', target: aim.id }) }} {...about.hold(tell({ title: 'The Crowned Strike', text: ABOUT.strike }))}>Strike</button>}
                  {her.gift && her.ring >= 100 && <button type="button" className="qf-chip rose" onClick={flourish} {...about.hold(tell({ title: GIFTS[her.gift].name, text: `${GIFTS[her.gift].flourish}.` }))}>Flourish</button>}
                  {fight.crown && allows.has('crown') && <button type="button" className={`qf-chip crown ${tip?.do === 'crown' ? 'tip' : ''}`} aria-disabled={fight.light < 1 || undefined} aria-label={`The Crown’s light: ${fight.light} of ${CROWN.holds}`} onClick={lend} {...about.hold(tell({ title: 'The Crown’s light', text: ABOUT.crown }))}><CrownMark light={fight.light} /></button>}
                  {fight.crown && (
                    <button type="button" className={`qf-chip focus ${tip && 'focus' in tip && tip.focus > spend ? 'tip' : ''}`}
                      aria-label={`Focus to spend: ${spend}. Tap for ${nextFocus}`} aria-disabled={!limit || undefined}
                      onClick={() => { if (limit) setFocus(nextFocus); else setNote({ title: 'Focus', text: ABOUT.focus }) }}
                      {...about.hold(tell({ title: 'Focus', text: ABOUT.focus }))}>
                      {offer > 1 && !spend ? `Use ${offer} Focus` : `Focus ${spend ? '+' + spend : '0'}`}
                    </button>
                  )}
                </div>
                <div className="qf-row">
                  {kindsNow(her).map((kind) => (
                    <Command key={kind} most={purseOf(her)} spend={spend} onSlide={setFocus} onGo={(n) => { attack(kind, n) }} name={`${KIND_WORDS[kind]}${aim ? `, at ${name(aim.id)}` : ''}`} hold={about.hold(tell({ title: KIND_WORDS[kind], text: ABOUT.attack }))}
                      className={`${aim && counts(aim, kind) ? 'good' : ''} ${tip?.do === 'attack' && tip.kind === kind ? 'tip' : ''}`}><Mark kind={kind} size={22} /><small>{KIND_WORDS[kind]}</small></Command>
                  ))}
                  {allows.has('skill') && <Command most={0} spend={0} onGo={() => { setOpen(!open) }} name="Skills" expanded={open} hold={about.hold(tell({ title: 'Skills', text: ABOUT.skills }))} className={`word ${tip?.do === 'skill' ? 'tip' : ''} ${open ? 'open' : ''}`}><small>Skills</small></Command>}
                  {allows.has('guard') && <Command most={0} spend={0} onGo={() => { act({ do: 'guard' }) }} name="Guard" hold={about.hold(tell({ title: 'Guard', text: ABOUT.guard }))} className={`word ${tip?.do === 'guard' ? 'tip' : ''}`}><small>Guard</small></Command>}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {note && !over && <aside className="qf-note" role="note"><b>{cap(note.title)}</b><p>{loud(note.text)}</p></aside>}
      {over && <End fight={fight} lines={lines} losses={losses} onAgain={onAgain} onDone={onDone} onLater={onLater} onCamp={onCamp} />}
    </div>
  )
}


/** Why a skill can't be used on anybody at all; null when it can. */
function reasonFor(fight: Fight, her: Heroine, skill: SkillId, aim: Foe | undefined) {
  const { to } = SKILLS[skill]
  if (to === 'foe') return aim ? refusal(fight, { do: 'skill', skill, target: aim.id, focus: 0 }) : 'no-target'
  if (to === 'friend' || to === 'fallen') { const all = fight.heroines.map((h) => refusal(fight, { do: 'skill', skill, target: h.id, focus: 0 })); return all.includes(null) ? null : all[fight.heroines.indexOf(her)] ?? all[0]! }
  if (to === 'two') return fight.heroines.some((a) => fight.heroines.some((b) => !refusal(fight, { do: 'skill', skill, target: a.id, other: b.id, focus: 0 }))) ? null : 'no-target'
  return refusal(fight, { do: 'skill', skill, focus: 0 })
}

/** A finger held on something says what it is. It lets go without doing anything. */
function useHold(show: (a: About) => void) {
  const timer = useRef(0), from = useRef<{ x: number; y: number } | null>(null), held = useRef(0)
  const stop = () => { window.clearTimeout(timer.current); from.current = null }
  useEffect(() => stop, [])
  return {
    on: {
      onPointerMove: (e: PointerEvent) => { if (from.current && Math.hypot(e.clientX - from.current.x, e.clientY - from.current.y) > 12) stop() },
      onPointerUp: stop, onPointerCancel: stop,
      onContextMenu: (e: { preventDefault(): void }) => { e.preventDefault() },
      onClickCapture: (e: { stopPropagation(): void; preventDefault(): void }) => { if (performance.now() - held.current < 700) { held.current = 0; e.stopPropagation(); e.preventDefault() } },
    },
    hold: (what: () => About) => ({ onPointerDownCapture: (e: PointerEvent) => { from.current = { x: e.clientX, y: e.clientY }; window.clearTimeout(timer.current); timer.current = window.setTimeout(() => { held.current = performance.now() + 60_000; show(what()); from.current = null }, 430) },
      onPointerUpCapture: () => { if (held.current > performance.now()) held.current = performance.now() } }),
  }
}
type Hold = ReturnType<ReturnType<typeof useHold>['hold']>

/** This round, then the next one, fainter. Somebody Broken is on it still, crossed out, so you can see what it cost her. */
function Ribbon({ fight, faces, name, hold }: { fight: Fight; faces: Readonly<Record<string, string>>; name(id: string): string; hold: Hold }) {
  const there = (ids: readonly string[]) => ids.filter((id) => { const h = fight.heroines.find((x) => x.id === id), f = fight.foes.find((x) => x.id === id); return h ? h.hp > 0 && !h.away : !!f && f.hp > 0 })
  const now = there(fight.turns.slice(fight.turn)), next = there(nextTurns(fight)), foe = (id: string) => fight.foes.find((f) => f.id === id)
  const face = (id: string, key: string, more: string, out: boolean) => <span key={key} className={`qf-face ${foe(id) ? 'foe' : 'her'} ${more} ${out ? 'out' : ''}`}>{faces[id] && !foe(id)?.hidden ? <img src={faces[id]} alt="" /> : <b>{foe(id)?.hidden ? '?' : name(id).replace(/^the /, '').charAt(0).toUpperCase()}</b>}</span>
  return (
    <div className="qf-ribbon" role="img" aria-label={`Now ${now.map(name).join(', ')}. Next round: ${next.map(name).join(', ')}`} style={{ '--many': now.length + next.length } as never} {...hold}>
      {now.map((id, i) => face(id, `now-${id}-${now.indexOf(id) === i}`, i ? '' : 'first', !!foe(id)?.broken))}
      <i>then</i>
      {next.map((id, i) => face(id, `next-${id}-${next.indexOf(id) === i}`, 'later', (foe(id)?.broken ?? 0) > 1))}
    </div>
  )
}

/** Her shield, and what gets through it: a question mark until something has. */
function Plate({ foe, aimed, name }: { foe: Foe; aimed: boolean; name(id: string): string }) {
  const open = openTo(foe)
  return (
    <div className={`qf-plate ${aimed ? 'aimed' : ''}`} role="group" aria-label={`${cap(name(foe.id))}: ${foe.broken ? 'Broken' : `shield ${foe.shield}`}`}>
      <Bar value={foe.hp} of={foe.maxHp} className="foe" />
      <div>
        <b className={foe.broken ? 'broken' : ''}>{foe.broken ? 'Broken' : foe.shield}</b>
        {!foe.hidden && !(foe.broken && foe.weak.length > 2) && foe.weak.map((k, i) => { const known = foe.known.includes(k), shut = known && !open.includes(k); return <i key={i} className={shut ? 'shut' : ''} title={known ? KIND_WORDS[k] : 'Not found yet'}>{known ? <Mark kind={k} size={13} /> : '?'}</i> })}
        <Signs of={foe} />
      </div>
    </div>
  )
}
/** What's the matter with somebody, or going well: always a word or a shape, never only a colour. */
function Signs({ of: u }: { of: Heroine | Foe }) {
  return (
    <>
      {(['might', 'ward', 'haste'] as const).map((k) => u[k] !== 0 && <s key={k} className={u[k] > 0 ? 'up' : 'less'} title={k === 'might' ? 'Might' : k === 'ward' ? 'Guard' : 'Haste'}>{k === 'might' ? 'M' : k === 'ward' ? 'G' : 'H'}{u[k] > 0 ? '↑' : '↓'}</s>)}
      {(Object.keys(u.is) as (keyof typeof u.is)[]).map((k) => <s key={k} className="matter">{TROUBLE_WORDS[k]}</s>)}
      {u.soaked && <Drop />}
    </>
  )
}

/** What she's about to do, over her head, while she still can. */
function Intends({ fight, foe, faces, name, short }: { fight: Fight; foe: Foe; faces: Readonly<Record<string, string>>; name(id: string): string; short: boolean }) {
  if (foe.eating && !foe.broken) return <span className="qf-intent">Busy eating</span>
  if (foe.broken) return null
  if (foe.hidden) return <span className="qf-intent">Hidden</span>
  const waits = fight.turns.indexOf(foe.id, fight.turn) >= 0, all = waits ? seenIntents(foe) : []
  const high = foe.raised > 0 && foe.look !== 'dragon' && foe.look !== 'bride' ? 'high' : ''
  if (!all.length) return foe.raised > 0 ? <span className={`qf-intent hot ${high}`}>{intentWords(foe, { move: 'hold', rounds: foe.raised })}</span> : null
  const intent = all[0]!, plain = intent.move === 'swing' || intent.move === 'shove', words = intentWords(foe, intent), whom = 'target' in intent ? [intent.target, ...('other' in intent && intent.other ? [intent.other] : [])] : []
  return (
    <span className={`qf-intent ${plain ? '' : 'hot'} ${high}`}>
      {(!short || !plain) && words}
      {whom.map((id) => (faces[id] ? <img key={id} src={faces[id]} alt={`at ${name(id)}`} /> : <b key={id}>{name(id)}</b>))}
      {foe.guise && <u>{KIND_WORDS[foe.guise.arm]}</u>}
    </span>
  )
}

function Card({ h, face, name, now, spend, aimedAt, may, sp, pips, hold, onTap }: { h: Heroine; face: string | undefined; name: string; now: boolean; spend: number; aimedAt: boolean; may: boolean; sp: boolean; pips: boolean; hold: Hold; onTap(): void }) {
  const down = h.hp <= 0, word = h.away ? (h.away.why === 'ring' ? 'Engaged' : 'Carried off') : down ? 'Kneeling' : aimedAt ? 'It’s for her' : h.dared ? 'Dared' : h.offer ? 'A contract' : h.signed ? 'Signed' : h.dares ? 'Daring' : h.guard ? 'Guarding' : null
  return (
    <button type="button" className={`qf-card ${now ? 'now' : ''} ${down || h.away ? 'down' : ''} ${may ? 'pick' : ''}`} aria-label={`${name}: ${h.hp} of ${h.maxHp} health${sp ? `, ${h.sp} SP` : ''}${pips ? `, ${h.focus} Focus` : ''}${word ? `, ${word}` : ''}`} onClick={onTap} {...hold}>
      <span className="qf-who" style={{ '--ring': h.gift ? h.ring / 100 : 0 } as never} data-full={h.ring >= 100 || undefined}>{face ? <img src={face} alt="" /> : <b>{name.charAt(0)}</b>}</span>
      <span className="qf-nums"><small className="qf-name">{name}</small><b>{h.hp}</b>{sp && <small className="sp">{h.sp}</small>}</span>
      <Bar value={h.hp} of={h.maxHp} />
      {sp && <Bar value={h.sp} of={h.maxSp} className="sp" />}
      {pips && <span className="qf-pips">{Array.from({ length: FOCUS.max }, (_, n) => <i key={n} className={`${n < h.focus ? 'on' : ''} ${n < h.focus && n >= h.focus - spend ? 'use' : ''}`} />)}</span>}
      {word && <u className={aimedAt ? 'named' : ''}>{word}</u>}
      {!down && <span className="qf-signs"><Signs of={h} /></span>}
    </button>
  )
}
const Bar = ({ value, of, className = '' }: { value: number; of: number; className?: string }) => <span className={`qf-bar ${className}`}><i style={{ width: `${(100 * value) / of}%` }} /></span>

/** A tap does it. A slide up adds Focus for every 26 px, and letting go does it: a phone sends no click after a slide, so this
 * acts by itself and swallows the click a mouse still sends. */
function Command({ most, spend, onSlide, onGo, name, hold, expanded, className = '', disabled = false, children }: { disabled?: boolean; most: number; spend: number; onSlide?: (n: number) => void; onGo(n: number): void; name: string; hold: Hold; expanded?: boolean; className?: string; children: ReactNode }) {
  const from = useRef<number | null>(null), slid = useRef<number | null>(null), done = useRef(0)
  // The frame turns on an upright phone, and up turns with it.
  const up = (e: PointerEvent<HTMLElement>) => (e.currentTarget.closest('[data-turned]') ? e.clientX : -e.clientY)
  return (
    <button type="button" className={`qf-command ${className}`} aria-label={name} aria-disabled={disabled || undefined} {...(expanded !== undefined && { 'aria-expanded': expanded })} {...hold}
      onPointerDown={(e) => { from.current = up(e); slid.current = null; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* the finger's gone already */ } }}
      onPointerMove={(e) => {
        if (from.current === null || !most || !onSlide) return
        const n = Math.max(0, Math.min(most, Math.floor((up(e) - from.current) / 26)))
        if (n || slid.current !== null) { slid.current = n; onSlide(n) }
      }}
      onPointerUp={() => { const n = slid.current; from.current = slid.current = null; if (n !== null) { done.current = performance.now(); if (n) onGo(n) } }}
      onPointerCancel={() => { from.current = slid.current = null }}
      onClick={() => { if (performance.now() - done.current > 400) onGo(spend) }}>{children}</button>
  )
}
function SkillRow({ id, her, why, spend, glows, onSlide, onGo, hold }: { id: SkillId; her: Heroine; why: ReturnType<typeof refusal>; spend: number; glows: boolean; onSlide(n: number): void; onGo(n: number): void; hold: Hold }) {
  const k = SKILLS[id]
  return (
    <Command name={`${k.name}: ${k.text}. ${k.sp} SP`} disabled={!!why} most={purseOf(her)} spend={spend} onSlide={onSlide} onGo={onGo} hold={hold} className={`skill ${glows ? 'tip' : ''}`}>
      <b>{k.name}{kindsOf(id, her).slice(0, 2).map((x) => <Mark key={x} kind={x} size={13} />)}</b><small>{k.text}</small><em>{k.sp}</em>
    </Command>
  )
}

/** The storyteller's lines on the end card: the won line (never after the first fight's lesson), or losing's own. The Dimmed's fights
 * end on the result alone (docs/foes.md, "The Dimmed"). */
export function endLines(fight: Fight, won: boolean, lines: Lines, losses: number): string[] {
  if (isHushed(fight)) return []
  if (won) return fight.order.encounter.startsWith('first.') ? [] : [lines.ending.wonText]
  return losingLines(fight, lines, losses)
}
function End({ fight, lines, losses, onAgain, onDone, onLater, onCamp }: { fight: Fight; lines: Lines; losses: number; onAgain(): void; onDone(): void; onLater?: (() => void) | undefined; onCamp?: (() => void) | undefined }) {
  const won = !!result(fight)?.won, { ending } = lines
  // Losing is a scene: the power's picture, and two lines, hers new for the first few losses (docs/rpg/definition.md, "Losing").
  const [hint] = useState(() => (won ? undefined : lines.hint(fight, losses + 1))), [told] = useState(() => endLines(fight, won, lines, losses))
  return (
    <div className="qf-end" data-end={won ? 'won' : 'lost'}>
      <div role="dialog" aria-label={won ? ending.won : ending.lost}>
        {!won && <LossPicture power={winnerOf(fight)} />}
        <h2>{won ? ending.won : ending.lost}</h2>
        {told.map((line) => <p key={line}>{loud(line)}</p>)}
        {hint && <p className="hint">{loud(hint)}</p>}
        <div>
          {!won && onLater && <button type="button" onClick={onLater}>Come back to it later</button>}
          {!won && onCamp && <button type="button" onClick={onCamp}>Camp at the last fire</button>}
          {won ? <button type="button" className="main" autoFocus onClick={onDone}>{ending.on}</button> : <button type="button" className="main" autoFocus onClick={onAgain}>Again, right now</button>}
        </div>
      </div>
    </div>
  )
}
