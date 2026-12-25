import { BadRequestException, Body, ConflictException, Controller, Get, Header, Inject, Put } from '@nestjs/common'
import { CurrentUid } from '@luismlorenzana/uma-server/auth'
import { canonSaveUpload, checkCanonCheckpoint, sameContent, type CanonSnapshot } from '@quest/domain/elarion'
import { CANON_SAVE_REPOSITORY, CanonSaveConflict, type CanonSaveRepository } from './canon-save.repository'
import { readHostedSelection, readVerifiedCampaign, type ElarionStorage } from './publisher'

export const CANON_SAVE_CONTENT = Symbol('CANON_SAVE_CONTENT')

@Controller('elarion/save-souls')
export class CanonSaveController {
  constructor(@Inject(CANON_SAVE_REPOSITORY) private readonly saves: CanonSaveRepository,
    @Inject(CANON_SAVE_CONTENT) private readonly content: ElarionStorage) {}

  @Get()
  @Header('Cache-Control', 'private, no-store')
  load(@CurrentUid() uid: string) {
    return this.saves.load(uid)
  }

  @Put()
  @Header('Cache-Control', 'private, no-store')
  async put(@CurrentUid() uid: string, @Body() raw: unknown) {
    const current = await this.saves.load(uid)
    let upload: ReturnType<typeof canonSaveUpload>
    try {
      upload = canonSaveUpload(raw)
      if (Buffer.byteLength(JSON.stringify(upload.snapshot)) > 900_000) throw new Error('Save exceeds the size limit')
      if (current.revision !== upload.baseRevision && JSON.stringify(current.snapshot) === JSON.stringify(upload.snapshot)) return current
      if (current.revision !== upload.baseRevision) throw new CanonSaveConflict(current)
      await this.checkRelease(upload.snapshot, current.snapshot)
    } catch (error) {
      if (error instanceof CanonSaveConflict) throw new ConflictException({ current: error.current })
      throw new BadRequestException('The canon checkpoint could not be verified.')
    }
    try {
      return await this.saves.put(uid, upload.baseRevision, upload.snapshot)
    } catch (error) {
      if (error instanceof CanonSaveConflict) throw new ConflictException({ current: error.current })
      throw error
    }
  }

  private async checkRelease(snapshot: CanonSnapshot, previous: CanonSnapshot | null) {
    if (previous && sameContent(previous.ref, snapshot.ref)) {
      const release = await readVerifiedCampaign(previous.ref, this.content.read)
      checkCanonCheckpoint(snapshot, release.input)
      return
    }
    const observed = await readHostedSelection(this.content)
    if (!observed.selected || !('kind' in observed.selected) || !sameContent(observed.selected, snapshot.ref)) {
      throw new Error('The release is outside the selected canon lineage')
    }
    const release = await readVerifiedCampaign(snapshot.ref, this.content.read)
    checkCanonCheckpoint(snapshot, release.input)
    const adoption = release.manifest.adoptFrom
    if (previous && (!adoption || !sameContent(adoption.ref, previous.ref))) {
      throw new Error('The saved release does not match the predecessor')
    }
    const after = await readHostedSelection(this.content)
    if (after.generation !== observed.generation || !after.selected || !('kind' in after.selected)
      || !sameContent(after.selected, snapshot.ref)) throw new Error('The canon selection changed')
  }
}
