import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { AuthModule, authMode } from '@luismlorenzana/uma-server/auth'
import { DirectoryFileSource, PrivatePackModule, ReleaseProxyModule } from '@luismlorenzana/uma-server/content'
import { ELARION_ART_PATH, ELARION_CANON_POINTER } from '@quest/domain/elarion'
import { CONCORD_ART_FILE, CONCORD_ART_INDEX, CONCORD_WALKING_FILE } from '@quest/domain/quest-art'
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
// Master data is uma-platform's private release, proxied to the signed-in owner at /api/master/… (as uma-rpg does):
// MASTER_BUCKET in production, uma-platform's local release folder in dev.
// The game's own private pack (Q45, D42), the adult travelers' keys, at /api/content/…: CONTENT_BUCKET in production, the
// ignored `content/` folder in dev; only the index and hash-named sets and pages are served.
// Concord's story pack and Elarion's independently selected, hash-named campaign releases.
export const PACK_ALLOW = [
  'elarion/canon-roster-v2.json',
  'traveler-keys/index.json', /traveler-keys\/(sets|pages|stills)\/[a-z0-9-]+\.[a-f0-9]{16}\.(json|webp)/,
  CONCORD_ART_INDEX, CONCORD_ART_FILE, CONCORD_WALKING_FILE, QUEST_WARDROBE_INDEX,
  ELARION_CANON_POINTER, 'elarion/index.json', /elarion\/releases\/[a-z][a-z0-9-]{0,63}\.[a-f0-9]{64}\.json/,
  /elarion\/files\/(?:campaign|presentation)\.[a-f0-9]{64}\.json/, ELARION_ART_PATH,
  'story/index.json', /story\/(cast|opening|world|chapters\/[a-z0-9.-]{1,64})\.[a-f0-9]{16}\.json/,
]

function questContent(env = process.env, cwd = process.cwd()) {
  const dir = resolve(cwd, env.CONTENT_DIR ?? '../../content')
  const archive = resolve(cwd, env.UMA_PLATFORM_GAME_RELEASES ??
    '../../../uma-platform/content/authoring/ranker/game-releases', 'uma-quest')
  if (env.CONTENT_BUCKET || env.CONTENT_DIR || env.NODE_ENV === 'production' ||
      !existsSync(resolve(archive, ELARION_CANON_POINTER))) return { bucket: env.CONTENT_BUCKET, dir }
  const local = new DirectoryFileSource(dir)
  const mirror = new DirectoryFileSource(archive)
  return { source: { async read(path: string) {
    return (path.startsWith('elarion/') ? await mirror.read(path) : null) ?? local.read(path)
  } } }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ mode: authMode(config.get<string>('AUTH_MODE')), allowedEmail: config.get<string>('ALLOWED_EMAIL') ?? '' }),
    }),
    ReleaseProxyModule.forRoot({
      route: 'master',
      bucket: process.env.MASTER_BUCKET,
      dir: resolve(process.cwd(), process.env.MASTER_DIR ?? '../../../uma-platform/content/release'),
    }),
    PrivatePackModule.forRoot({
      route: 'content',
      ...questContent(),
      allow: PACK_ALLOW,
    }),
    SaveModule,
    CanonSaveModule,
    MeasurementsModule,
  ],
  controllers: [HealthController, FarmCheckController],
  providers: [{ provide: TOKEN_SOURCE, useValue: metadataToken }, { provide: POSTER, useValue: httpPost }],
})
export class AppModule {}
