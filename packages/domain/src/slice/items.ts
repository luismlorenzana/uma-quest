// DN14's field items (Q12): a tonic, a party meal and a revive, bought at the shop with gold and used from the Party sheet
// between fights (no MP item, DN14). Their prices and strengths are stand-ins until the design spec's economy (Q17, D23).
import type { Bag, ItemId } from '../save/save'
import type { PartyRun } from '../save/party'
import type { PartyBuilder } from '../growth/build'
import { runStatus } from './run'

export interface ItemDef { id: ItemId; label: string; price: number; what: string }
export const ITEMS: Readonly<Record<ItemId, ItemDef>> = {
  tonic: { id: 'tonic', label: 'Tonic', price: 30, what: 'One Uma: +50% HP' },
  'party-meal': { id: 'party-meal', label: 'Party meal', price: 80, what: 'Everyone standing: +30% HP' },
  revive: { id: 'revive', label: 'Revive', price: 120, what: 'One fallen Uma: up at 50% HP' },
}
/** The most of one item the bag holds. */
export const BAG_MAX = 99

/** Buys one: the gold and the bag after it, or why not. */
export function buyItem(wallet: { gold: number; bag: Bag }, item: ItemId): { gold: number; bag: Bag } | { error: 'gold' | 'full' } {
  const def = ITEMS[item]
  if (wallet.bag[item] >= BAG_MAX) return { error: 'full' }
  if (wallet.gold < def.price) return { error: 'gold' }
  return { gold: wallet.gold - def.price, bag: { ...wallet.bag, [item]: wallet.bag[item] + 1 } }
}

export type ItemError = 'none-left' | 'no-target' | 'nothing-to-do'

/**
 * Uses one on the run's party: the run after it and who it helped, or why not (spending nothing). A tonic
 * needs a standing Uma who's hurt, a revive a fallen one; a party meal helps everyone standing who's hurt.
 */
export function applyItem(run: PartyRun, build: PartyBuilder, bag: Bag, item: ItemId, target?: number):
  { run: PartyRun; bag: Bag; helped: number[] } | { error: ItemError } {
  if (bag[item] <= 0) return { error: 'none-left' }
  const status = runStatus(run, build)
  const heal = (pick: (u: (typeof status)[number]) => boolean, share: number, revive: boolean) => {
    const helped: number[] = []
    const party = status.map((u) => {
      if (!pick(u)) return { outfitId: u.outfitId, hp: u.hp, mp: u.mp, down: u.down }
      const hp = revive ? Math.max(1, Math.floor(u.maxHp * share)) : Math.min(u.maxHp, u.hp + Math.max(1, Math.floor(u.maxHp * share)))
      helped.push(u.outfitId)
      return { outfitId: u.outfitId, hp, mp: u.mp, down: false }
    })
    return { party, helped }
  }
  let out: { party: PartyRun['party']; helped: number[] }
  if (item === 'party-meal') {
    out = heal((u) => !u.down && u.hp < u.maxHp, 0.3, false)
  } else {
    const who = status.find((u) => u.outfitId === target)
    if (!who) return { error: 'no-target' }
    if (item === 'tonic' && (who.down || who.hp >= who.maxHp)) return { error: 'nothing-to-do' }
    if (item === 'revive' && !who.down) return { error: 'nothing-to-do' }
    out = item === 'tonic' ? heal((u) => u.outfitId === target, 0.5, false) : heal((u) => u.outfitId === target, 0.5, true)
  }
  if (out.helped.length === 0) return { error: 'nothing-to-do' }
  return { run: { ...run, party: out.party }, bag: { ...bag, [item]: bag[item] - 1 }, helped: out.helped }
}

/** The inn's rest (R13): the run's party full and revived. A party already full spends nothing. */
export function restAtInn(run: PartyRun, build: PartyBuilder): PartyRun | null {
  const status = runStatus(run, build)
  if (status.every((u) => u.hp >= u.maxHp && u.mp >= u.maxMp)) return null
  return { ...run, party: status.map((u) => ({ outfitId: u.outfitId, hp: u.maxHp, mp: u.maxMp, down: false })) }
}
