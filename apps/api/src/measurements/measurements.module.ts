import { resolve } from 'node:path'
import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { FirestoreMeasurementRepository } from './firestore-measurement.repository'
import { LocalMeasurementRepository } from './local-measurement.repository'
import { MEASUREMENT_REPOSITORY, type MeasurementRepository } from './measurement.repository'
import { MeasurementsController } from './measurements.controller'

/** Firestore's `quest` database in production (the save's settings), a local JSON file otherwise. */
export function measurementRepository(config: Pick<ConfigService, 'get'>): MeasurementRepository {
  if ((config.get<string>('PERSISTENCE') ?? 'local') === 'firestore') {
    const database = config.get<string>('FIRESTORE_DATABASE')
    if (!database) throw new Error('FIRESTORE_DATABASE is required with PERSISTENCE=firestore')
    return new FirestoreMeasurementRepository(database)
  }
  return new LocalMeasurementRepository(resolve(process.cwd(), config.get<string>('LOCAL_MEASUREMENTS_FILE') ?? '.data/measurements.json'))
}

@Module({
  controllers: [MeasurementsController],
  providers: [{ provide: MEASUREMENT_REPOSITORY, inject: [ConfigService], useFactory: measurementRepository }],
})
export class MeasurementsModule {}
