import { localDateInTimeZone, shiftLocalDate } from "@lifeos/shared-utils";

export function todayInTimeZone(timeZone = "Asia/Kolkata"): string {
  return localDateInTimeZone(new Date(), timeZone);
}

export function mondayOf(localDate: string): string {
  const [year, month, day] = localDate.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const weekday = utc.getUTCDay();
  const offset = weekday === 0 ? -6 : 1 - weekday;
  utc.setUTCDate(utc.getUTCDate() + offset);
  return utc.toISOString().slice(0, 10);
}

export function formatLocalDate(localDate: string): string {
  const [year, month, day] = localDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(
    new Date(year, month - 1, day),
  );
}

export function monthLabel(year: number, month: number): string {
  return new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(
    new Date(year, month - 1, 1),
  );
}

export function reportMonthSlug(reportMonth: string): string {
  return reportMonth.slice(0, 7);
}

export function reportMonthFromSlug(slug: string): string | null {
  if (!/^\d{4}-\d{2}$/.test(slug)) {
    return null;
  }

  const month = Number(slug.slice(5, 7));
  if (month < 1 || month > 12) {
    return null;
  }

  return `${slug}-01`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function weekdayIndex(localDate: string): number {
  const [year, month, day] = localDate.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return weekday === 0 ? 6 : weekday - 1;
}

export function hasDailyRecord(day: {
  sleep: { status: string };
  breaks?: { status: string };
  morning_routine?: { status: string };
  morning_workout: { status: string };
  upskill?: { status: string };
  startup_time?: { status: string };
  gym: { status: string };
  activities: unknown[];
  side_quests?: unknown[];
}): boolean {
  return (
    day.sleep.status !== "not_recorded" ||
    day.breaks?.status === "recorded" ||
    (day.morning_routine?.status !== undefined && day.morning_routine.status !== "not_recorded") ||
    day.morning_workout.status === "completed" ||
    (day.upskill?.status !== undefined && day.upskill.status !== "not_recorded") ||
    day.startup_time?.status === "recorded" ||
    day.gym.status !== "not_recorded" ||
    day.activities.length > 0 ||
    (day.side_quests?.length ?? 0) > 0
  );
}

export { shiftLocalDate };
