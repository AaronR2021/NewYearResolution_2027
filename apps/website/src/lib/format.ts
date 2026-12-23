import { formatNotRecorded, formatSleepDuration, formatZonedDateTime } from "@lifeos/shared-utils";

export function formatMinutes(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "Not recorded";
  }
  return formatSleepDuration(Math.round(value));
}

export function formatHoursFromMinutes(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "Not recorded";
  }
  return `${(value / 60).toFixed(1)}h`;
}

export function formatWorkHoursDetail(
  periodLabel: string,
  careerMinutes: number,
  startupMinutes: number,
): string {
  return `${periodLabel} · Career ${formatHoursFromMinutes(careerMinutes)} · Startup ${formatHoursFromMinutes(startupMinutes)}`;
}

export function formatConsistency(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "Not recorded";
  }
  return `${Math.round(value * 100)}%`;
}

export function formatStatus(value: string | null | undefined): string {
  if (!value || value === "not_recorded") {
    return "Not recorded";
  }
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function formatTimestamp(value: string | null | undefined, timeZone: string): string {
  return formatZonedDateTime(value ?? null, timeZone);
}

export { formatNotRecorded };
