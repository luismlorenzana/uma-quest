import type { DateOutcome } from '@quest/domain/elarion'
import type { Profile } from './save'

/** Old histories recorded completed and cancelled slots in order. New instances have their own stable IDs. */
export function dateMemoryRef(profile: Profile, outcome: DateOutcome, historyIndex: number) {
  const settled = profile.receipts.filter(receipt => receipt.kind === 'date' && receipt.result !== 'booked')
  const match = outcome.instance === undefined ? settled[historyIndex]
    : settled.find(receipt => receipt.kind === 'date' && receipt.instance === outcome.instance)
  if (match) {
    if (match.kind === 'date' && match.date === outcome.date && match.venue === outcome.venue && match.result === outcome.result) return match.ref
    throw new Error('Saved date does not match its receipt')
  }
  if (profile.receipts.some(receipt => receipt.kind === 'adoption')) throw new Error('Original date release unavailable')
  return profile.ref
}
