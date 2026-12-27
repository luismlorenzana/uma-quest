// The game: uma-kit's shell with this game's look, words and parts. Everything it does alike in all three games is there.
import '@luismlorenzana/uma-engine/engine.css'
import '@luismlorenzana/uma-engine/themes/quest.css'
import '@luismlorenzana/uma-life/life.css'
import '@luismlorenzana/uma-life/quest.css'
import './look.css'
import { GameShell, type GameShellProps } from '@luismlorenzana/uma-kit/game'
import { use } from 'react'
import { FIREBASE } from './firebase'
import { EXTENSIONS, GAME, WORDS } from './settings'

/** An invented scene and its fight, played until a first pack is released. It's asked for at once, but stays out of the first load. */
const sample = import('./opening').then(({ openingPack }) => openingPack())

export default function Game({ registerSW }: Pick<GameShellProps, 'registerSW'>) {
  return <GameShell game={GAME} opening="story/first-day/scene" words={WORDS} extensions={EXTENSIONS} firebase={FIREBASE} sample={use(sample)} {...(registerSW && { registerSW })} />
}
