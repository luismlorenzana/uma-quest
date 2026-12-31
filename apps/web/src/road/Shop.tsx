// The smith's shop (docs/rpg/definition.md, "Growing, spending and resting"; docs/road.md, "The town"): food for the road, which
// the town keeps, and charms and the armoury's grades, which the save keeps from road to road. All of it for the town's gold.
import { useState } from 'react'
import {
  ARMOURY, CHARM_IDS, CHARMS, GATHER, GOODS, gradeOf, gradePrice, GRADES, HOME, isWorn, priceOf, smithPrice, UPKEEP,
  type Charm, type Forge, type GoodId, type HeroineId, type RpgState, type Town,
} from '@quest/rules/battle'
import { Paper } from './Panels'
import { CHARM_WORDS, FORGE_WORDS, SHOP, SHOP_TITLE } from './words-town'
import { HOME_WORDS } from './words-siege'
import { UPKEEP_WORDS } from './words-upkeep'

export function Shop({ town, rpg, home, stores, name, onBuy, onCharm, onForge, onProvision, onMend, onClose }: {
  town: Town; rpg: RpgState; /** A crowned castle's home shop: the charms for half, and two of its five can forge together. */ home?: boolean
  /** The kingdom's stores (docs/upkeep.md). */ stores: { rations: number; materials: number }
  name?: (id: HeroineId) => string
  onBuy: (good: GoodId) => void; onCharm: (charm: Charm) => void; onForge: (kind: Forge, pay?: 'materials', together?: readonly [HeroineId, HeroineId]) => void
  onProvision: (store: 'rations' | 'materials') => void; onMend: () => void; onClose: () => void
}) {
  // Forging together (docs/upkeep.md): two of the castle's own five at the forge, picked here; the materials raise then takes both.
  const [pair, setPair] = useState<HeroineId[]>([]), together = home && pair.length === 2 ? [pair[0]!, pair[1]!] as const : undefined
  const pick = (id: HeroineId) => setPair((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2)))
  return (
    <Paper title={home ? HOME_WORDS.shop : SHOP_TITLE.title} text={home ? HOME_WORDS.shopNote : SHOP_TITLE.text} onClose={onClose}>
      <p className="qr-crown">{town.gold} gold</p>
      <p className="qr-shelf">{SHOP_TITLE.food}</p>
      <ul className="qr-lessons">{(Object.keys(GOODS) as GoodId[]).map((good) => (
        <li key={good}><span><b>{SHOP[good].name}</b> {SHOP[good].does}</span>
          <button type="button" className="ue-button" disabled={town.bag.includes(good) || town.gold < priceOf(town, good)} onClick={() => onBuy(good)}>{SHOP_TITLE.buy(priceOf(town, good))}</button></li>
      ))}</ul>
      <p className="qr-shelf">{UPKEEP_WORDS.shelf}</p>
      <p className="qr-note">{UPKEEP_WORDS.shelfNote}</p>
      <ul className="qr-lessons">{(['rations', 'materials'] as const).map((store) => (
        <li key={store}><span><b>{UPKEEP_WORDS[store].name}</b> {UPKEEP_WORDS[store].does} · <i>{UPKEEP_WORDS.have(stores[store])}</i></span>
          <button type="button" className="ue-button" disabled={town.gold < UPKEEP.price[store] || stores[store] >= UPKEEP.cap[store]} onClick={() => onProvision(store)}>{SHOP_TITLE.buy(UPKEEP.price[store])}</button></li>
      ))}
        <li><span>{UPKEEP_WORDS.mendNote(isWorn(rpg.wear))}</span>
          <button type="button" className="ue-button" disabled={!rpg.wear || stores.materials < UPKEEP.mend} onClick={onMend}>{UPKEEP_WORDS.mend(UPKEEP.mend)}</button></li>
      </ul>
      <p className="qr-shelf">{SHOP_TITLE.charms}</p>
      <p className="qr-note">{SHOP_TITLE.charmsNote}</p>
      <ul className="qr-lessons">{CHARM_IDS.map((c) => {
        const price = home ? Math.round(CHARMS[c].price * HOME.shop) : smithPrice(town, CHARMS[c].price), owned = SHOP_TITLE.owned(rpg.owned?.[c] ?? 0)
        return <li key={c}><span><b>{CHARM_WORDS[c].name}</b> {CHARM_WORDS[c].does}{owned && <i> · {owned}</i>}</span>
          <button type="button" className="ue-button" disabled={town.gold < price} onClick={() => onCharm(c)}>{SHOP_TITLE.buy(price)}</button></li>
      })}</ul>
      <p className="qr-shelf">{SHOP_TITLE.armoury}</p>
      <p className="qr-note">{SHOP_TITLE.armouryNote}</p>
      {home && name && <div className="qr-sash" role="group" aria-label={UPKEEP_WORDS.together}><b>{UPKEEP_WORDS.together}</b>{town.party.map((id) =>
        <button key={id} type="button" className="ue-button" aria-pressed={pair.includes(id)} onClick={() => pick(id)}>{name(id)}</button>)}</div>}
      <ul className="qr-lessons">{ARMOURY.map((k) => {
        const grade = gradeOf(rpg.armoury, k), price = smithPrice(town, gradePrice(grade + 1))
        return <li key={k}><span><b>{FORGE_WORDS[k]}</b> grade {grade}</span>
          {grade >= GRADES ? <i>{SHOP_TITLE.best}</i> : <>
            <button type="button" className="ue-button" disabled={town.gold < price} onClick={() => onForge(k)}>{SHOP_TITLE.raise(price)}</button>
            <button type="button" className="ue-button" disabled={stores.materials < GATHER.forge + grade} onClick={() => onForge(k, 'materials', together)}>{together ? UPKEEP_WORDS.forgeTogether(GATHER.forge + grade) : UPKEEP_WORDS.forge(GATHER.forge + grade)}</button>
          </>}</li>
      })}</ul>
    </Paper>
  )
}
