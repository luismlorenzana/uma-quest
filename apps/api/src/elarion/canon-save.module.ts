import { Storage } from '@google-cloud/storage'
import { Module } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { ELARION_CANON_POINTER } from '@quest/domain/elarion'
import { CANON_SAVE_CONTENT, CanonSaveController } from './canon-save.controller'
import { CANON_SAVE_REPOSITORY, FirestoreCanonSaveRepository, MemoryCanonSaveRepository } from './canon-save.repository'
import { cloudElarionStorage, type ElarionStorage } from './publisher'

function canonRepository(config: ConfigService) {
  if (config.get<string>('PERSISTENCE') !== 'firestore') return new MemoryCanonSaveRepository()
  const name = config.get<string>('FIRESTORE_DATABASE')
  if (!name) throw new Error('FIRESTORE_DATABASE is required for the canon save')
  return new FirestoreCanonSaveRepository(name)
}

function canonContent(config: ConfigService): ElarionStorage {
  const bucket = config.get<string>('CONTENT_BUCKET')
  if (bucket) return cloudElarionStorage(new Storage().bucket(bucket), ELARION_CANON_POINTER)
  const dir = resolve(process.cwd(), config.get<string>('CONTENT_DIR') ?? '../../content')
  async function read(path: string) {
    try { return await readFile(resolve(dir, path)) } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
      throw error
    }
  }
  return {
    selector: ELARION_CANON_POINTER, read,
    async readPointer() {
      const body = await read(ELARION_CANON_POINTER)
      return body ? { body, generation: '1' } : null
    },
    async write() { throw new Error('Canon save only reads content') },
    async deletePointer() { throw new Error('Canon save only reads content') },
  }
}

@Module({
  controllers: [CanonSaveController],
  providers: [
    { provide: CANON_SAVE_REPOSITORY, inject: [ConfigService], useFactory: canonRepository },
    { provide: CANON_SAVE_CONTENT, inject: [ConfigService], useFactory: canonContent },
  ],
})
export class CanonSaveModule {}
