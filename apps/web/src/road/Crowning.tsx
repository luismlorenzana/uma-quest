// docs/siege.md, "The crowning". At the castle's seal-stone: the district gathers to hear it, each of the five gives her word, you
// swear them and hold the Crown to the stone, the castle's old five shows for a breath, and the five choose a Law. A queen holds her
// seat by her own oath: the Crown swears and remembers, and never commands her. No jokes here, and no narrator.
import { useState } from 'react'
import { sheetOf, type HeroineId, type Sheet } from '@quest/rules/battle'
import { LAW_WORDS, type Law } from './laws'
import { CROWNING } from './words-siege'

export function Crowning({ party, sheets, laws, name, onCrown }: { party: readonly HeroineId[]; sheets?: readonly Sheet[] | undefined; laws: readonly Law[]; name: (id: HeroineId) => string; onCrown: (law: Law) => void }) {
  const lines = [CROWNING.gathered, CROWNING.word, ...party.map((id) => `${name(id)}: “${CROWNING.oaths[sheetOf(id, sheets).way]}”`), CROWNING.sworn, CROWNING.breath]
  const [at, setAt] = useState(0), told = at >= lines.length
  return (
    <section className="qk" aria-label={CROWNING.title} data-breath={lines[at] === CROWNING.breath || undefined}>
      <h2>{CROWNING.title}</h2>
      {!told && <p aria-live="polite">{lines[at]}</p>}
      {!told && <button type="button" className="ue-button" data-main onClick={() => setAt(at + 1)}>Next</button>}
      {told && (
        <>
          <p>{CROWNING.law}</p>
          <div className="qk-laws">{laws.map((law) => <button key={law.id} type="button" className="ue-button" data-main onClick={() => onCrown(law)}>
            <span>{law.text}</span>{law.does && <small>{LAW_WORDS[law.does].name}: {LAW_WORDS[law.does].does}</small>}
          </button>)}</div>
        </>
      )}
    </section>
  )
}
