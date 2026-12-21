import { contactsOf } from './contacts'
import type { Dialogue } from './dialogue'
import type { CampaignInput } from './input'
import { dateArtAt, districtMap } from './presentation'

function speakers(steps: readonly Dialogue[]): string[] {
  return steps.flatMap(step => 'choice' in step ? step.options.flatMap(option => speakers(option.then))
    : 'when' in step ? [...speakers(step.then), ...speakers(step.else ?? [])] : step.speaker ? [step.speaker] : [])
}

/** Inventory the consumers reached by the graph, independent of the assets supplied by the release. */
export function presentationReview(input: CampaignInput) {
  const presentation = input.presentation
  const consumers = new Map<string, Set<string>>()
  const noImage: string[] = []
  const silhouettes: string[] = []
  const requirePortrait = (actor: string, consumer: string) => {
    const uses = consumers.get(actor) ?? new Set()
    uses.add(consumer)
    consumers.set(actor, uses)
  }
  const background = (consumer: string, image?: string) => {
    if (!image) noImage.push(consumer)
  }
  for (const actor of new Set(Object.values(input.seats).map(seat => seat.actor))) {
    requirePortrait(actor, 'roster')
    const looks = Object.values(presentation?.wardrobe?.[actor]?.looks ?? {})
    if (!presentation?.actors?.[actor]?.field && !looks.some(look => look.field)) silhouettes.push('field/' + actor)
    if (!presentation?.actors?.[actor]?.combat && !looks.some(look => look.combat)) silhouettes.push('battle/' + actor)
  }
  const sceneIds = new Set(Object.values(input.chapters).flatMap(chapter => chapter.kind === 'scene' ? [chapter.scene] : []))
  for (const id of sceneIds) {
    for (const actor of speakers(input.scenes[id]!.steps)) requirePortrait(actor, 'scene/' + id)
    background('scene/' + id, presentation?.scenes?.[id]?.splash)
  }
  for (const [id, contact] of Object.entries(contactsOf(input))) {
    const events = { introduction: contact.introduction, recruitment: contact.recruitment,
      courtship: contact.courtship, revisit: contact.revisit, ...Object.fromEntries(contact.followups.map(step => [step.id, step])) }
    for (const [event, entry] of Object.entries(events)) {
      if (!entry) continue
      const consumer = 'contact/' + id + '/' + event
      for (const actor of speakers(entry.steps)) requirePortrait(actor, consumer)
      background(consumer, presentation?.contacts?.[id]?.[event]?.splash)
    }
  }
  if (input.schema === 2) {
    for (const [id, date] of Object.entries(input.crownwheel.dates)) {
      for (const [phase, steps] of [['visit', date.visit], ['invitation', [date.invitation]],
        ['night', date.night], ['farewell', date.farewell ?? []]] as const) {
        if (!steps.length) continue
        for (const actor of speakers(steps)) requirePortrait(actor, 'date/' + id + '/' + phase)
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
    for (const foe of encounter.foes) if (!art?.foes?.[foe.id]) silhouettes.push('foe/' + id + '/' + foe.id)
  }
  const portraits = [...consumers].sort(([a], [b]) => a.localeCompare(b)).map(([actor, uses]) => {
    const wardrobe = presentation?.wardrobe?.[actor]
    // An outfit plate is not a finished portrait. A pinned Neutral or exact actor portrait qualifies.
    const binding = presentation?.actors?.[actor]?.portrait
      ?? (wardrobe?.roster ? wardrobe.looks[wardrobe.roster]?.expressions?.neutral : undefined)
    const media = binding ? presentation?.files?.[binding] : undefined
    return { actor, actorId: wardrobe?.actorId ?? actor, consumers: [...uses].sort(), media }
  })
  return { schema: 1, portraits, noImage: [...new Set(noImage)].sort(), silhouettes: [...new Set(silhouettes)].sort() }
}

/** The Art authority vouches for the exact source identity and media selected by each portrait binding. */
export function verifyPresentationApproval(input: CampaignInput, value: unknown) {
  const report = presentationReview(input)
  const approval = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined
  const missing = report.portraits.filter(row => !row.media)
  const raw = approval?.labelledSpeakers
  if (raw !== undefined && (!raw || typeof raw !== 'object' || Array.isArray(raw))) {
    throw new Error('Invalid Elarion labelled speaker approval')
  }
  const labelled = (raw ?? {}) as Record<string, { actorId?: string; fallback?: string; consumers?: unknown } | undefined>
  const unapproved = missing.filter(({ actor, actorId, consumers }) => {
    const row = Object.hasOwn(labelled, actor) ? labelled[actor] : undefined
    return !Object.hasOwn(input.speakers, actor) || Object.hasOwn(input.actors, actor)
      || consumers.some(consumer => !consumer.startsWith('scene/'))
      || row?.actorId !== actorId || row.fallback !== 'labelled-silhouette'
      || !Array.isArray(row.consumers) || row.consumers.length !== consumers.length
      || [...row.consumers].sort().some((consumer, index) => consumer !== consumers[index])
  })
  if (unapproved.length) throw new Error('Elarion active-cast portraits missing: ' + unapproved.map(row => row.actor).join(', '))
  if (Object.keys(labelled).length !== missing.length) throw new Error('Elarion labelled speaker approval does not match the active cast')
  if (!approval) throw new Error('Missing Elarion presentation approval')
  if (approval.schema !== 1 || !approval.portraits || typeof approval.portraits !== 'object' || Array.isArray(approval.portraits)) {
    throw new Error('Invalid Elarion presentation approval')
  }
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
    if (!Array.isArray(provided) || provided.length !== expected.length
      || [...provided].sort().some((value, index) => value !== expected[index])) {
      throw new Error('Elarion presentation approval does not match the ' + key + ' fallback consumers')
    }
  }
}
