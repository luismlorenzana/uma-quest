import { BadRequestException, Body, Controller, Get, HttpCode, Inject, Post } from '@nestjs/common'
import { CurrentUid } from '@luismlorenzana/uma-server/auth'
import { MeasurementParseError, parseMeasurement } from '@quest/domain'
import { MEASUREMENT_REPOSITORY, MEASUREMENTS_LISTED, type MeasurementRepository, type StoredMeasurement } from './measurement.repository'

// The owner's measured plays (R17, SL12), behind the owner guard. Written only from the owner's signed-in calls; never part
// of the save.
@Controller('measurements')
export class MeasurementsController {
  constructor(@Inject(MEASUREMENT_REPOSITORY) private readonly plays: MeasurementRepository) {}

  @Post()
  @HttpCode(200)
  async record(@CurrentUid() uid: string, @Body() body: unknown): Promise<{ ok: true; id: string }> {
    let m
    try {
      m = parseMeasurement(body)
    } catch (err) {
      if (err instanceof MeasurementParseError) throw new BadRequestException(err.message)
      throw err
    }
    await this.plays.put(uid, m)
    return { ok: true, id: m.id }
  }

  @Get()
  list(@CurrentUid() uid: string): Promise<StoredMeasurement[]> {
    return this.plays.list(uid, MEASUREMENTS_LISTED)
  }
}
