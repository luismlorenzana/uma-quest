import { Controller, Get, GoneException, Inject, Put } from '@nestjs/common'
import { CurrentUid } from '@luismlorenzana/uma-server/auth'
import type { SaveEnvelope } from '@quest/domain'
import { SAVE_REPOSITORY, type SaveRepository } from './save.repository'

/** Retired Concord storage remains readable for recovery. The canon client never uses this endpoint. */
@Controller('save')
export class SaveController {
  constructor(@Inject(SAVE_REPOSITORY) private readonly saves: SaveRepository) {}

  @Get()
  load(@CurrentUid() uid: string): Promise<SaveEnvelope> {
    return this.saves.load(uid)
  }

  @Put()
  put(): never {
    throw new GoneException('This Quest save format is retired.')
  }
}
