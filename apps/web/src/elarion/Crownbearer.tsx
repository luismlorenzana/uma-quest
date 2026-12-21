import { crownbearerWords, type CrownbearerIdentity } from '@quest/domain/elarion'
import { createContext, useContext, type ReactNode } from 'react'

const Identity = createContext<CrownbearerIdentity | undefined>(undefined)

export function Crownbearer({ identity, children }: { identity?: CrownbearerIdentity; children: ReactNode }) {
  return <Identity.Provider value={identity}>{children}</Identity.Provider>
}

export function useCrownbearerWords() {
  const identity = useContext(Identity)
  return (text: string) => crownbearerWords(text, identity)
}
