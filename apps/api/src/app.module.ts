import { AuthModule, authMode } from '@luismlorenzana/uma-server/auth'
import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { HealthController } from './health.controller'
import { SaveController } from './save.controller'
import { FarmCheckController, httpPost, metadataToken, POSTER, TOKEN_SOURCE } from './farm-check.controller'

// Every route sits behind the shared owner guard (uma-platform P54): a Firebase ID token for the owner's email, or the
// fixed local user with AUTH_MODE=disabled. `@Public()` opens a route.
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({ mode: authMode(config.get<string>('AUTH_MODE')), allowedEmail: config.get<string>('ALLOWED_EMAIL') ?? '' }),
    }),
  ],
  controllers: [HealthController, SaveController, FarmCheckController],
  providers: [{ provide: TOKEN_SOURCE, useValue: metadataToken }, { provide: POSTER, useValue: httpPost }],
})
export class AppModule {}
