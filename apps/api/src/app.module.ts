import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { AuthModule, authMode } from '@luismlorenzana/uma-server/auth'
import { DirectoryFileSource, PrivatePackModule } from '@luismlorenzana/uma-server/content'
import { NextModule } from '@luismlorenzana/uma-server/next'
import { ELARION_ART_PATH, ELARION_CANON_POINTER } from '@quest/domain/elarion'
import { CONCORD_ART_FILE } from '@quest/domain/quest-art'
import { QUEST_WARDROBE_INDEX } from '@quest/domain/quest-wardrobe'
import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { HealthController } from './health.controller'
import { CanonSaveModule } from './elarion/canon-save.module'
import { MeasurementsModule } from './measurements/measurements.module'
import { SaveModule } from './save/save.module'
import { FarmCheckController, httpPost, metadataToken, POSTER, TOKEN_SOURCE } from './farm-check.controller'

// Every route sits behind the shared owner guard (uma-platform P54): a Firebase ID token for the owner's email, or the
// fixed local user with AUTH_MODE=disabled. `@Public()` opens a route (only /api/health).
// The installed Quest edition serves the owner-authenticated Elarion release and canon wardrobe.
export const PACK_ALLOW = [
  'elarion/canon-roster-v2.json',
  CONCORD_ART_FILE, QUEST_WARDROBE_INDEX,
  ELARION_CANON_POINTER, /elarion\/releases\/[a-z][a-z0-9-]{0,63}\.[a-f0-9]{64}\.json/,
  /elarion\/files\/(?:campaign|presentation)\.[a-f0-9]{64}\.json/, ELARION_ART_PATH,
]

function questContent(env = process.env, cwd = process.cwd()) {
  const dir = resolve(cwd, env.CONTENT_DIR ?? '../../content')
  const archive = resolve(cwd, env.UMA_PLATFORM_GAME_RELEASES ??
    '../../../uma-platform/content/authoring/game-releases', 'uma-quest')
  if (env.CONTENT_BUCKET || env.CONTENT_DIR || env.NODE_ENV === 'production' ||
      !existsSync(resolve(archive, ELARION_CANON_POINTER))) return { bucket: env.CONTENT_BUCKET, dir }
  const local = new DirectoryFileSource(dir)
  const mirror = new DirectoryFileSource(archive)
  return { source: { async read(path: string) {
    const installed = path.startsWith('elarion/') || path === QUEST_WARDROBE_INDEX || CONCORD_ART_FILE.test(path)
    return (installed ? await mirror.read(path) : null) ?? local.read(path)
  } } }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ mode: authMode(config.get<string>('AUTH_MODE')), allowedEmail: config.get<string>('ALLOWED_EMAIL') ?? '' }),
    }),
    PrivatePackModule.forRoot({
      route: 'content',
      ...questContent(),
      allow: PACK_ALLOW,
    }),
    // The new edition's own saves and content at /api/next/… (uma-platform P263), apart from every live route: its packs are
    // under `next/` in the game's private bucket, or in the ignored `content/next/` folder locally.
    NextModule.forRoot({
      game: 'quest',
      content: { bucket: process.env.CONTENT_BUCKET, dir: resolve(process.cwd(), process.env.NEXT_DIR ?? '../../content/next') },
      saves: process.env.PERSISTENCE === 'firestore' ? { database: process.env.FIRESTORE_DATABASE }
        : { file: resolve(process.cwd(), `${process.env.LOCAL_SAVE_FILE ?? '.data/save.json'}.next`) },
    }),
    SaveModule,
    CanonSaveModule,
    MeasurementsModule,
  ],
  controllers: [HealthController, FarmCheckController],
  providers: [{ provide: TOKEN_SOURCE, useValue: metadataToken }, { provide: POSTER, useValue: httpPost }],
})
export class AppModule {}
