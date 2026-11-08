import { BadGatewayException, Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common'

/** Mints a Google ID token for an audience (on Cloud Run, from the metadata server). */
export type TokenSource = (audience: string) => Promise<string>
/** POSTs to a URL with a bearer token and returns the status and JSON body. */
export type Poster = (url: string, token: string) => Promise<{ status: number; body: unknown }>
export const TOKEN_SOURCE = Symbol('TOKEN_SOURCE')
export const POSTER = Symbol('POSTER')

const METADATA = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity'
export const metadataToken: TokenSource = async (audience) => {
  const res = await fetch(`${METADATA}?audience=${encodeURIComponent(audience)}`, { headers: { 'Metadata-Flavor': 'Google' } })
  if (!res.ok) throw new Error(`metadata server answered ${res.status}`)
  return res.text()
}
export const httpPost: Poster = async (url, token) => {
  const res = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}` } })
  return { status: res.status, body: await res.json().catch(() => null) }
}

// The parcel ping's check (IN18, IN20), behind the owner guard: quest-api signs in to farm-api as its own runtime
// account, with farm-api's URL as the token's audience, and returns the farm's answer.
@Controller('farm-check')
export class FarmCheckController {
  constructor(@Inject(TOKEN_SOURCE) private readonly token: TokenSource, @Inject(POSTER) private readonly post: Poster) {}

  @Get()
  async check(): Promise<unknown> {
    const audience = process.env.FARM_API_URL
    if (!audience) throw new ServiceUnavailableException({ ok: false, reason: 'not configured' })
    let token: string
    try {
      token = await this.token(audience)
    } catch {
      // Locally there's no metadata server.
      throw new ServiceUnavailableException({ ok: false, reason: 'not configured' })
    }
    const answer = await this.post(`${audience.replace(/\/$/, '')}/api/post/ping`, token)
    if (answer.status !== 200) throw new BadGatewayException({ ok: false, status: answer.status, body: answer.body })
    return answer.body
  }
}
