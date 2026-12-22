// What the five say along the Toll Road. The slice's own lines, by Way until each of them has her own: stand-in story and then
// the real one take their place by the same keys.
import type { Way } from '@quest/domain/battle'

type ByWay = Readonly<Record<Way, string>>
/** Said in passing, over her head, and never in the way. `who` is the leader or whoever's behind her. */
export interface Remark { at: number; who: 'leader' | 'friend'; when: 'two' | 'five'; says: ByWay }
export const REMARKS: readonly Remark[] = [
  { at: 4.2, who: 'friend', when: 'two', says: {
    warrior: 'I saw the trough. I’m not saying I’d have caught it. I’m saying I’d have *tried.*',
    spellblade: 'I was going to help. I was finding the right moment. It was a very good moment.',
    mage: 'You’re dripping on my notes. Walk on the other side.',
    summoner: 'I brought sandwiches! There were six. There are four. Don’t ask.',
    healer: 'Sit down, let me look at you. Fine. Walk, then. I’ll look at you *walking.*' } },
  { at: 8.4, who: 'leader', when: 'two', says: { warrior: '“Sorry about it.” At least they’re polite.', spellblade: '“Sorry about it.” I respect the sign.', mage: '“Sorry about it.” That isn’t even a sentence.', summoner: '“Sorry about it.” Aw.', healer: '“Sorry about it.” They will be.' } },
  { at: 12.4, who: 'friend', when: 'two', says: { warrior: 'Do you smell pie?', spellblade: 'Nobody move. *Pie.*', mage: 'That is a pie. Statistically, it’s a trap.', summoner: 'Pie! Hello, pie!', healer: 'Somebody’s left a pie out. In *this* weather.' } },
  { at: 20.2, who: 'leader', when: 'two', says: { warrior: 'Two of them. They keep looking *round*, though. I could just wait.', spellblade: 'They look this way. Then *that* way. You see it too?', mage: 'About three seconds each way. I counted. Twice.', summoner: 'They’re taking turns to look! That’s so organised.', healer: 'Let’s wait till they’re looking the other way, and be *quick.*' } },
  { at: 36.6, who: 'friend', when: 'two', says: { warrior: 'Something’s shining, back there. Behind the hedge.', spellblade: 'There’s a gap in that hedge. I notice gaps.', mage: 'Glinting. Behind the hedge. Not my problem. Is it our problem?', summoner: 'Ooh. Sparkly. Behind the hedge!', healer: 'Is that somebody’s? It *looks* like somebody’s.' } },
  { at: 50.4, who: 'leader', when: 'two', says: { warrior: 'A fire. And somebody waving at it. At *us.*', spellblade: 'Smoke. Three of them. Good boots.', mage: 'Three people and one blanket. This’ll go well.', summoner: 'Friends! Probably!', healer: 'They’ve let that fire get far too big.' } },
  { at: 60.2, who: 'friend', when: 'five', says: { warrior: 'Straight through the front, or round the back? I’ve got a *preference.*', spellblade: 'There’s a path behind the hedge. I’m only saying what I see.', mage: 'Four of them, one gate, and nobody watching the back. *Amateurs.*', summoner: 'We could knock! Or we could go round behind and *then* knock!', healer: 'If we go round the back, nobody has to get hurt. As much.' } },
]
/** Three seconds of looking the other way is a long time. */
export const NOTICED: readonly string[] = ['“Oi! *You!* The pretty ones!”', '“Customers!”', '“There’s *five* of them! It’s my lucky night!”']

export const PIE = {
  title: 'A pie, on a windowsill',
  text: 'It’s still warm. There’s nobody about. You put it to the vote.',
  votes: { warrior: 'Take it.', spellblade: 'I already have. I’m *asking* whether to put it back.', mage: 'It’s bait. I vote we fall for it.', summoner: 'We should ask first! *(She asks the pie.)*', healer: 'We could leave a note. And a coin. And then take it.' } satisfies ByWay,
  take: 'Take the pie', leave: 'Leave it',
  took: 'You have a pie. It’s heavier than it looks, and everybody’s walking a bit closer to you.',
  left: 'You left the pie. Nobody’s talking about it. *Everybody’s* thinking about it.',
} as const
export const CHEST = 'Forty gold, and a note: “Whoever finds this, I’ve moved. Keep the chest. It’s haunted.”'
export const FIRE = {
  title: 'Three women and one blanket',
  opens: 'They’d been told there’d be two of you, and to look out for a Crown. They’d been looking out for *ages*. It got dark.',
  says: {
    warrior: 'We heard there’s a toll. I don’t like tolls. I brought a big axe about it.',
    spellblade: 'There’s four at the gate. The big one’s in charge. The big one is *very* in charge.',
    mage: 'If we stand in the right order I can hit all four at once. I’ve drawn a diagram. Nobody’s looked at it.',
    summoner: 'I’m so glad you’re here! I’ve been doing everyone’s voices.',
    healer: 'You two sit *down.* You’re bleeding on the good log.' } satisfies ByWay,
  closes: 'So then there were five, which is the right number of anything. They’d agreed on a plan before the fire was out, and on a different one after.',
  go: 'Set out',
} as const
export const ARRIVED = { title: 'Town’s over the hill', text: 'You can see its lights from here. The sergeant’s still waving. That’s as far as this road’s been built: the town comes next.', again: 'Walk it again' } as const
