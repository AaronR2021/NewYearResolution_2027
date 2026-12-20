import type { RecordStatus } from '@lifeos/shared-types';

const RECORD_STATUSES: readonly RecordStatus[] = [
  'completed',
  'not_completed',
  'not_recorded',
];

export function isRecordStatus(value: unknown): value is RecordStatus {
  return typeof value === 'string' && RECORD_STATUSES.includes(value as RecordStatus);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
