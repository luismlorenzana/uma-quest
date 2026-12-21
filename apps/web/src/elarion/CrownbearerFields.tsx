import { PLAYER_PRONOUNS, type CrownbearerIdentity } from '@quest/domain/elarion'

const labels = { they: 'They / them', she: 'She / her', he: 'He / him' }

export function CrownbearerFields({ name, pronouns, setName, setPronouns, busy }: CrownbearerIdentity & {
  setName: (value: string) => void; setPronouns: (value: CrownbearerIdentity['pronouns']) => void; busy: boolean
}) {
  return <>
    <label htmlFor="crownbearer-name">Name</label>
    <input id="crownbearer-name" className="e-button" value={name} onChange={event => setName(event.currentTarget.value)}
      autoComplete="off" required disabled={busy} />
    <fieldset className="e-actions" disabled={busy}><legend>Pronouns</legend>
      {PLAYER_PRONOUNS.map(value => <label className="e-button" key={value}>
        <input type="radio" name="pronouns" value={value} checked={value === pronouns} onChange={() => setPronouns(value)} />
        {labels[value]}
      </label>)}
    </fieldset>
  </>
}
