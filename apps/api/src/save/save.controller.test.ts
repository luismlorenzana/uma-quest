import { GoneException } from '@nestjs/common'
import { describe, expect, it, vi } from 'vitest'
import { SaveController } from './save.controller'
import { EMPTY_ENVELOPE } from './save.repository'

describe('retired Quest save API', () => {
  function fake() {
    const repo = { load: vi.fn(async () => EMPTY_ENVELOPE), put: vi.fn(), rescue: vi.fn() }
    return { repo, controller: new SaveController(repo) }
  }

  it('keeps authenticated recovery reads available', async () => {
    const { repo, controller } = fake()
    await expect(controller.load('example-owner')).resolves.toEqual({ revision: 0, save: null })
    expect(repo.load).toHaveBeenCalledWith('example-owner')
  })

  it('rejects old clients before any main, backup or rescue write', () => {
    const { repo, controller } = fake()
    expect(() => controller.put()).toThrow(GoneException)
    expect(repo.load).not.toHaveBeenCalled()
    expect(repo.put).not.toHaveBeenCalled()
    expect(repo.rescue).not.toHaveBeenCalled()
  })
})
