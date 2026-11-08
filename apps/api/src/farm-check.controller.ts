import { Controller, Get, ServiceUnavailableException } from '@nestjs/common'

// The parcel ping's check (IN18): behind the owner guard. Q2 makes it mint a Google ID token for FARM_API_URL and call
// farm-api's POST /api/post/ping. Until then, and whenever FARM_API_URL is unset, it answers 503.
@Controller('farm-check')
export class FarmCheckController {
  @Get()
  check(): never {
    if (!process.env.FARM_API_URL) throw new ServiceUnavailableException({ ok: false, reason: 'not configured' })
    throw new ServiceUnavailableException({ ok: false, reason: 'not wired yet (Q2)' })
  }
}
