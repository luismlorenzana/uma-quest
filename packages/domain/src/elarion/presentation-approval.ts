import { contactsOf } from './contacts'
import type { Dialogue } from './dialogue'
import type { CampaignInput } from './input'
import { canonTextOnlySpeaker, dateArtAt, districtMap, sceneArt } from './presentation'

function speakers(steps: readonly Dialogue[]): string[] {
  return steps.flatMap(step => 'choice' in step ? step.options.flatMap(option => speakers(option.then))
    : 'when' in step ? [...speakers(step.then), ...speakers(step.else ?? [])] : step.speaker ? [step.speaker] : [])
}

/** Inventory the consumers reached by the graph, independent of the assets supplied by the release. */
export function presentationReview(input: CampaignInput) {
  const presentation = input.presentation
  const canon = input.schema === 2 && !!input.canon
  const consumers = new Map<string, Set<string>>()
  const textOnly = new Map<string, Set<string>>()
  const textOnlyFoes: string[] = []
  const noImage: string[] = []
  const silhouettes: string[] = []
  const registerSpeaker = (actor: string, consumer: string) => {
    const table = canonTextOnlySpeaker(input, actor) ? textOnly : consumers
    const uses = table.get(actor) ?? new Set()
    uses.add(consumer)
    table.set(actor, uses)
  }
  const background = (consumer: string, image?: string) => {
    if (!image) noImage.push(consumer)
  }
  for (const actor of new Set(Object.values(input.seats).map(seat => seat.actor))) {
    registerSpeaker(actor, 'roster')
    const looks = Object.values(presentation?.wardrobe?.[actor]?.looks ?? {})
    if (!presentation?.actors?.[actor]?.field && !looks.some(look => look.field)) silhouettes.push('field/' + actor)
    if (!presentation?.actors?.[actor]?.combat && !looks.some(look => look.combat)) silhouettes.push('battle/' + actor)
  }
  for (const [chapterId, chapter] of Object.entries(input.chapters)) {
    if (chapter.kind !== 'scene') continue
    const id = chapter.scene
    for (const actor of speakers(input.scenes[id]!.steps)) registerSpeaker(actor, 'scene/' + id)
    background('scene/' + id, sceneArt(input, chapterId)?.splash)
  }
  for (const [id, contact] of Object.entries(contactsOf(input))) {
    const events = { introduction: contact.introduction, recruitment: contact.recruitment,
      courtship: contact.courtship, revisit: contact.revisit, ...Object.fromEntries(contact.followups.map(step => [step.id, step])) }
    for (const [event, entry] of Object.entries(events)) {
      if (!entry) continue
      const consumer = 'contact/' + id + '/' + event
      for (const actor of speakers(entry.steps)) registerSpeaker(actor, consumer)
      background(consumer, presentation?.contacts?.[id]?.[event]?.splash)
    }
  }
  if (input.schema === 2) {
    for (const [id, date] of Object.entries(input.crownwheel.dates)) {
      for (const [phase, steps] of [['visit', date.visit], ['invitation', [date.invitation]],
        ['night', date.night], ['farewell', date.farewell ?? []]] as const) {
        if (!steps.length) continue
        for (const actor of speakers(steps)) registerSpeaker(actor, 'date/' + id + '/' + phase)
        for (const venue of date.venues) {
          const cue = dateArtAt(presentation, id, venue, phase)
          const fallback = cue?.splash ?? presentation?.venues?.[venue]
          if (!fallback && steps.some((_, cursor) => !cue?.beats?.[String(cursor)])) {
            noImage.push('date/' + id + '/' + phase + '/' + venue)
          }
        }
      }
    }
  }
  for (const district of Object.keys(input.districts)) {
    const map = districtMap(input, district)
    background('map/' + district, map.backdrop)
    for (const [id, place] of Object.entries(map.places)) background('place/' + district + '/' + id, place.image)
  }
  for (const [id, encounter] of Object.entries(input.encounters)) {
    const art = presentation?.encounters?.[id]
    background('encounter/' + id, art?.backdrop)
    for (const foe of encounter.foes) {
      const consumer = 'foe/' + id + '/' + foe.id
      if (canon) textOnlyFoes.push(consumer)
      else if (!art?.foes?.[foe.id]) silhouettes.push(consumer)
    }
  }
  const portraits = [...consumers].sort(([a], [b]) => a.localeCompare(b)).map(([actor, uses]) => {
    const wardrobe = presentation?.wardrobe?.[actor]
    // An outfit plate is not a finished portrait. A pinned Neutral or exact actor portrait qualifies.
    const binding = presentation?.actors?.[actor]?.portrait
      ?? (wardrobe?.roster ? wardrobe.looks[wardrobe.roster]?.expressions?.neutral : undefined)
    const media = binding ? presentation?.files?.[binding] : undefined
    return { actor, actorId: wardrobe?.actorId ?? actor, consumers: [...uses].sort(), media }
  })
  const textOnlySpeakers = Object.fromEntries([...textOnly].sort(([a], [b]) => a.localeCompare(b)).map(([actor, uses]) =>
    [actor, { actorId: actor, mode: 'text-only', consumers: [...uses].sort() }]))
  return { schema: 1, portraits, noImage: [...new Set(noImage)].sort(), silhouettes: [...new Set(silhouettes)].sort(),
    ...(canon && { textOnlySpeakers, textOnlyFoes: textOnlyFoes.sort() }) }
}

function hasConsumers(provided: unknown, expected: readonly string[]) {
  return Array.isArray(provided) && provided.length === expected.length && provided.every(value => typeof value === 'string')
    && [...provided].sort().every((value, index) => value === expected[index])
}

function verifyTextOnlyApproval(report: ReturnType<typeof presentationReview>, approval: Record<string, unknown>) {
  if (!report.textOnlySpeakers || !report.textOnlyFoes) return
  const raw = approval.textOnlySpeakers
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)
    || Object.keys(raw).length !== Object.keys(report.textOnlySpeakers).length) {
    throw new Error('Elarion text-only speaker approval does not match the dialogue')
  }
  const rows = raw as Record<string, { actorId?: string; mode?: string; consumers?: unknown } | undefined>
  for (const [id, expected] of Object.entries(report.textOnlySpeakers)) {
    const provided = Object.hasOwn(rows, id) ? rows[id] : undefined
    if (provided?.actorId !== expected.actorId || provided.mode !== 'text-only'
      || Object.keys(provided).length !== 3 || !hasConsumers(provided.consumers, expected.consumers)) {
      throw new Error('Elarion text-only speaker approval does not match ' + id)
    }
  }
  if (!hasConsumers(approval.textOnlyFoes, report.textOnlyFoes)) {
    throw new Error('Elarion text-only opponent approval does not match the encounters')
  }
}

/** The Art authority vouches for the exact source identity and media selected by each portrait binding. */
export function verifyPresentationApproval(input: CampaignInput, value: unknown) {
  const report = presentationReview(input)
  const approval = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined
  const missing = report.portraits.filter(row => !row.media)
  const raw = approval?.labelledSpeakers
  if (report.textOnlySpeakers && raw !== undefined) throw new Error('Canon NPCs use text-only presentation')
  if (raw !== undefined && (!raw || typeof raw !== 'object' || Array.isArray(raw))) {
    throw new Error('Invalid Elarion labelled speaker approval')
  }
  const labelled = (raw ?? {}) as Record<string, { actorId?: string; fallback?: string; consumers?: unknown } | undefined>
  const unapproved = missing.filter(({ actor, actorId, consumers }) => {
    const row = Object.hasOwn(labelled, actor) ? labelled[actor] : undefined
    return !Object.hasOwn(input.speakers, actor) || Object.hasOwn(input.actors, actor)
      || consumers.some(consumer => !consumer.startsWith('scene/'))
      || row?.actorId !== actorId || row.fallback !== 'labelled-silhouette'
      || !hasConsumers(row.consumers, consumers)
  })
  if (unapproved.length) throw new Error('Elarion active-cast portraits missing: ' + unapproved.map(row => row.actor).join(', '))
  if (Object.keys(labelled).length !== missing.length) throw new Error('Elarion labelled speaker approval does not match the active cast')
  if (!approval) throw new Error('Missing Elarion presentation approval')
  if (approval.schema !== 1 || !approval.portraits || typeof approval.portraits !== 'object' || Array.isArray(approval.portraits)) {
    throw new Error('Invalid Elarion presentation approval')
  }
  verifyTextOnlyApproval(report, approval)
  const rows = approval.portraits as Record<string, { actorId?: string; sha256?: string } | undefined>
  const claimed = new Set<string>()
  const illustrated = report.portraits.filter(row => row.media)
  if (Object.keys(rows).length !== illustrated.length || illustrated.some(({ actor, actorId, media }) => {
    const row = rows[actor]
    if (!row || row.actorId !== actorId || row.sha256 !== media!.sha256 || claimed.has(media!.sha256)) return true
    claimed.add(media!.sha256)
    return false
  })) throw new Error('Elarion presentation approval does not match the active-cast portraits')
  for (const key of ['noImage', 'silhouettes'] as const) {
    const provided = approval[key]
    const expected = report[key]
    if (!hasConsumers(provided, expected)) {
      throw new Error('Elarion presentation approval does not match the ' + key + ' fallback consumers')
    }
  }
}
