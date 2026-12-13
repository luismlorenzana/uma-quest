import Dexie, { type Table } from 'dexie'
import { applyCommand, newCampaign, SAVE_VERSION, type Campaign, type Command } from '@quest/domain/elarion'

class ElarionDatabase extends Dexie {
  declare expeditions: Table<Campaign, string>

  constructor() {
    super('uma-quest-elarion')
    this.version(1).stores({ expeditions: '' })
  }
}

function compatible(saved: Campaign | undefined): Campaign {
  if (saved && saved.version !== SAVE_VERSION) throw new Error('This expedition needs a compatible game build.')
  return saved ?? newCampaign()
}

export const elarionDB = new ElarionDatabase()

export async function loadExpedition(profile: string) {
  return compatible(await elarionDB.expeditions.get(profile))
}

/** A stale tab may read the winner's state, but it cannot apply its action to that newer state. */
export async function saveExpeditionAction(profile: string, revision: number, command: Command) {
  return elarionDB.transaction('rw', elarionDB.expeditions, async () => {
    const current = compatible(await elarionDB.expeditions.get(profile))
    const next = applyCommand(current, command, revision)
    if (next !== current) await elarionDB.expeditions.put(next, profile)
    return next
  })
}
