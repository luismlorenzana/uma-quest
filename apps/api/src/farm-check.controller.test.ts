import { BadGatewayException, ServiceUnavailableException } from '@nestjs/common'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FarmCheckController, type Poster, type TokenSource } from './farm-check.controller'

const FARM = 'https://farm-api-abc.a.run.app'
// No network: the token source and the poster are injected.
let audiences: string[] = []
let posted: { url: string; token: string }[] = []
const token: TokenSource = async (audience) => { audiences.push(audience); return 'id-token' }
const answer = (status: number, body: unknown): Poster => async (url, t) => { posted.push({ url, token: t }); return { status, body } }

describe('GET /api/farm-check', () => {
  beforeEach(() => { audiences = []; posted = []; process.env.FARM_API_URL = FARM })
  afterEach(() => { delete process.env.FARM_API_URL })

  it('asks for a token whose audience is farm-api', async () => {
    await new FarmCheckController(token, answer(200, { ok: true })).check()
    expect(audiences).toEqual([FARM])
    expect(posted).toEqual([{ url: `${FARM}/api/post/ping`, token: 'id-token' }])
  })
  it("returns the farm's ok", async () => expect(await new FarmCheckController(token, answer(200, { ok: true })).check()).toEqual({ ok: true }))
  it('reports a refusal as a bad gateway', async () => {
    await expect(new FarmCheckController(token, answer(401, null)).check()).rejects.toBeInstanceOf(BadGatewayException)
  })
  it('answers 503 not configured without FARM_API_URL or a metadata server', async () => {
    const noMetadata: TokenSource = async () => { throw new Error('ENOTFOUND') }
    await expect(new FarmCheckController(noMetadata, answer(200, {})).check()).rejects.toBeInstanceOf(ServiceUnavailableException)
    delete process.env.FARM_API_URL
    await expect(new FarmCheckController(token, answer(200, {})).check()).rejects.toBeInstanceOf(ServiceUnavailableException)
  })
})
