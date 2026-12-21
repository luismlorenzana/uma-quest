import { battleWardrobe, GIFT_LABEL, OBJECTIVE, targetsOf, TECHNIQUE_LABEL, vowPerks, WEAPON_LABEL, type Action, type Battle, type Command, type Presentation } from '@quest/domain/elarion'
import { useState } from 'react'
import { ArtView } from './ArtView'

type Props = { battle: Battle; location: string; canFallBack: boolean; send: (command: Command) => void; textOnlyFoes?: boolean;
  presentation?: Presentation; art?: NonNullable<Presentation['encounters']>[string] }

const weaponMark = { blade: '⚔', bow: '➶', rite: '✦' } as const

export function BattleView({ battle, location, presentation, art, canFallBack, send, textOnlyFoes }: Props) {
  const [chosenActor, setChosenActor] = useState('')
  const [kind, setKind] = useState<Action['kind'] | null>(null)
  const available = battle.allies.filter(a => a.hp > 0 && !battle.acted.includes(a.id))
  const actor = battle.input.allies.find(a => a.id === (available.find(x => x.id === chosenActor)?.id ?? available[0]?.id))
  const objective = battle.input.objective
  const targets = actor && kind ? targetsOf(battle, actor.id, kind) : []
  const targetName = (id: string) => id === OBJECTIVE && objective.kind === 'hold' ? objective.name : battle.input.allies.find(a => a.id === id)?.name
  const act = (target: string) => {
    if (actor && kind && targets.includes(target)) {
      send({ kind: 'fight', action: { actor: actor.id, kind, target } })
      setKind(null)
    }
  }

  return (
    <section className="e-battle" aria-label="Battle">
      <div className="e-battle-status">
        <strong>{location} · Round {battle.round}</strong>
        {objective.kind === 'hold' && <span>{objective.name} · {battle.objectiveHp}/{objective.hp} · Hold {objective.rounds} rounds</span>}
        <span>Focus {battle.focus}/3</span>
      </div>
      <div className="e-foes" aria-label="Enemies">
        <ArtView binding={art?.backdrop} className="e-combat-backdrop" />
        {battle.input.foes.map((foe, i) => {
          const hp = battle.foes[i]?.hp ?? 0
          const shield = battle.foes[i]?.shield ?? 0
          const intent = battle.intents.find(x => x.foe === foe.id)
          return (
            <button type="button" className="e-enemy e-button" key={foe.id} disabled={!targets.includes(foe.id)} onClick={() => act(foe.id)}
              data-broken={hp > 0 && shield === 0} aria-label={foe.name + ', ' + hp + ' health'}>
              {!textOnlyFoes && <ArtView binding={art?.foes?.[foe.id]} className="e-combat-figure" fallback />}
              <strong>{foe.name}</strong>
              <meter aria-label={foe.name + ' health'} min={0} max={foe.maxHp} value={hp} />
              <span>{hp === 0 ? 'Down' : (shield === 0 ? 'Broken' : shield + ' shield · ' + WEAPON_LABEL[foe.weak])}</span>
              {intent && shield > 0 && hp > 0 && <span className="e-intent">→ {targetName(intent.target)} · {intent.power}</span>}
            </button>
          )
        })}
      </div>
      <div className="e-party" aria-label="The five">
        {battle.input.allies.map((ally, i) => {
          const hp = battle.allies[i]?.hp ?? 0
          const ready = available.some(a => a.id === ally.id)
          const targeting = !!kind && targets.includes(ally.id)
          const look = battleWardrobe(presentation, ally.id, art?.allies?.[ally.id])
          const perks = vowPerks(battle.input.preparation?.vows[ally.id])
          return (
            <button type="button" key={ally.id} className="e-button" aria-pressed={!kind && actor?.id === ally.id}
              data-target={targeting} disabled={kind ? !targeting : !ready || !!battle.result}
              onClick={() => { if (kind) act(ally.id); else setChosenActor(ally.id) }}>
              <ArtView binding={look.combat} pose={hp === 0 ? 'down' : battle.result === 'victory' ? 'victory' : 'ready'}
                className="e-combat-figure" armedWith={ally.weapon} fallback />
              <ArtView binding={look.portrait} backup={look.portraitBackup} className="e-battle-portrait" />
              <strong>{ally.name}</strong>
              <span><span aria-hidden="true">{weaponMark[ally.weapon]} </span>{WEAPON_LABEL[ally.weapon]}</span>
              <span>{hp}/{ally.maxHp}{hp > 0 && !ready ? ' · Acted' : ''}{perks > 0 ? ' · Vow ' + perks : ''}</span>
            </button>
          )
        })}
      </div>
      <div className="e-actions e-commands">
        {battle.result ? (
          <>
            <strong>{battle.result === 'victory' ? 'Victory' : 'Defeat'}</strong>
            {battle.result === 'defeat' && <button type="button" className="e-button e-primary" onClick={() => { setKind(null); send({ kind: 'retry' }) }}>Retry</button>}
            {(battle.result === 'victory' || canFallBack) &&
              <button type="button" className="e-button e-primary" onClick={() => send({ kind: 'resolve' })}>
                {battle.result === 'victory' ? 'Continue' : 'Fall back'}
              </button>}
          </>
        ) : actor && (
          <>
            {([['strike', 'Strike'], ['guard', 'Guard'], ['gift', GIFT_LABEL[actor.gift]], ['technique', TECHNIQUE_LABEL[actor.technique] + ' · 1']] as const).map(([action, label]) =>
              <button type="button" key={action} className="e-button" aria-pressed={kind === action}
                disabled={!targetsOf(battle, actor.id, action).length} onClick={() => setKind(kind === action ? null : action)}>{label}</button>
            )}
            {targets.includes(OBJECTIVE) && <button type="button" className="e-button e-primary" onClick={() => act(OBJECTIVE)}>Guard objective</button>}
          </>
        )}
      </div>
      <p className="e-event" aria-live="polite">{kind ? 'Choose a target' : battle.event || (actor ? actor.name + ' is ready' : '')}</p>
    </section>
  )
}
