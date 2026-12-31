// docs/life.md, "Vow, on Quest's own pace": every Quest number in the table, as the page gives it. A change here is a change to the page.
import { describe, expect, it } from 'vitest'
import { QUEST_BAR } from './vow'

describe('Vow, on Quest’s own pace', () => {
  it('fills by the page’s table: a talk, her hand, a meal, an outing and the rest', () => {
    expect(QUEST_BAR).toEqual({
      talk: 5, // A talk
      hand: 5, // Her hand
      eat: 10, // A meal
      outing: 10, // An outing, and the rest day's tourney, which is one
      introduce: 5, // An introduction
      road: 5, // A call on the way
      lands: 5, // When it lands: 5 more
      supper: 10, // Supper, the feast
      out: 10, // An evening out
      festival: 15, // A festival
      birthday: 15, // Her birthday
      notTonight: 5, // "Not tonight"
    })
  })
  it('leaves a night together out, so it fills her bar as in every game', () => {
    expect(QUEST_BAR).not.toHaveProperty('night')
  })
})
