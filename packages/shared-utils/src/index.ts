export { lifeOsColors, lifeOsRadii } from './theme';

export function formatNotRecorded(value: string | null | undefined): string {
  return value && value.trim().length > 0 ? value : 'Not recorded';
}
