import { ServiceUnavailableException } from '@nestjs/common'
import { afterEach, describe, expect, it } from 'vitest'
import { FarmCheckController } from './farm-check.controller'

describe('farm-check', () => {
  afterEach(() => { delete process.env.FARM_API_URL })
  it('answers 503 not configured while FARM_API_URL is unset', () => {
    try {
      new FarmCheckController().check()
      expect.unreachable()
    } catch (error) {
      expect(error).toBeInstanceOf(ServiceUnavailableException)
      expect((error as ServiceUnavailableException).getResponse()).toEqual({ ok: false, reason: 'not configured' })
    }
  })
})
