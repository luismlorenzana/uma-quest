// How she fights, the Battle tab on her page (docs/rpg/definition.md, "Five Ways, five parts"; uma-platform's pillars call U1): her
// Way and her hits, the skills she knows and the Habits and charms she wears, and her post and move on the walls. The rules decide it
// all; this only shows it, from her sheet in the pack (or the game's own stand-in sheet) and the save.
import { useEffect, useState } from 'react'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { FIRST_SKILLS, handsOf, HABITS, MOVES, sheetOf, SKILLS, SUITS, type RpgState, type Sheet } from '@quest/rules/battle'
import { CHARM_WORDS } from '../road/words-town'
import { SIEGE_WORDS } from '../road/words-siege'
import { KIND_WORDS } from './words'
import './her.css'

export const HER_BATTLE = {
  ways: { warrior: 'Warrior', spellblade: 'Spellblade', mage: 'Mage', summoner: 'Summoner', healer: 'Healer' },
  hits: 'Hits with', skills: 'Skills', habits: 'Habits worn', charms: 'Charms worn', none: 'None yet',
  walls: (post: string, move: string) => `On the walls: ${post}, and her move is ${move}`,
  points: (n: number) => `${n} skill points to spend`,
} as const

export default function HerBattle({ heroine }: { heroine: string }) {
  const { library, state } = useGame(), rpg = state<RpgState>('rpg')
  const [sheet, setSheet] = useState<Sheet>(() => sheetOf(heroine))
  useEffect(() => {
    let live = true
    void library.find(`sheet/${heroine}`, 'sheet').then((found) => { if (live && found) setSheet({ id: heroine, ...(found.data as Omit<Sheet, 'id'>) }) }).catch(() => {})
    return () => { live = false }
  }, [library, heroine])
  return <HowSheFights sheet={sheet} rpg={rpg} />
}

/** Her sheet as she fights with it: what the pack's sheet says, and what she's learned and wears in the save. */
export function HowSheFights({ sheet, rpg }: { sheet: Sheet; rpg: RpgState | undefined }) {
  const w = HER_BATTLE, her = sheet.id
  const skills = [...FIRST_SKILLS[sheet.way], ...(rpg?.learned?.[her] ?? [])], habits = rpg?.habits?.[her] ?? [], charms = rpg?.charms?.[her] ?? []
  return <div className="qb-her" data-way={sheet.way}>
    <h3>{w.ways[sheet.way]}</h3>
    <p>{w.hits} {handsOf(sheet).map((k) => KIND_WORDS[k]).join(', ')}</p>
    <p>{w.walls(SIEGE_WORDS.posts[SUITS[sheet.way]], SIEGE_WORDS.moves[MOVES[sheet.way]])}</p>
    <h4>{w.skills}</h4>
    <ul>{skills.map((id) => <li key={id}><b>{SKILLS[id].name}</b> {SKILLS[id].text}</li>)}</ul>
    <h4>{w.habits}</h4>
    {habits.length ? <ul>{habits.map((h) => <li key={h}><b>{HABITS[h].name}</b> {HABITS[h].text}</li>)}</ul> : <p>{w.none}</p>}
    <h4>{w.charms}</h4>
    {charms.length ? <ul>{charms.map((c) => <li key={c}><b>{CHARM_WORDS[c].name}</b> {CHARM_WORDS[c].does}</li>)}</ul> : <p>{w.none}</p>}
    {(rpg?.points?.[her] ?? 0) > 0 && <p>{w.points(rpg!.points![her]!)}</p>}
  </div>
}
