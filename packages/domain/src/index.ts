// uma-quest's rules: pure, no I/O. Q14 brings save v1.
export const GAME = 'uma-quest' as const

export {
  newSave, parseSave, parseSaveEnvelope, parseSavePut, resolveConflict, SAVE_VERSION, SaveParseError, touched, versionOf,
  type Account, type Save, type SaveEnvelope, type SavePut, type SaveV1,
} from './save/save'

export { batteryPerTenMinutes, MEASUREMENT_MAX_MS, MeasurementParseError, parseMeasurement, type Measurement } from './measure/measurement'
