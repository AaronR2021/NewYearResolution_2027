import { weekdayInTimeZone } from '@/lib/owner-weekday';

type CycleTarget = {
  hour: number;
  minute: number;
};

const TARGET_430PM: CycleTarget = { hour: 16, minute: 30 };
const TARGET_530PM: CycleTarget = { hour: 17, minute: 30 };
const TARGET_230PM: CycleTarget = { hour: 14, minute: 30 };
const TARGET_930PM: CycleTarget = { hour: 21, minute: 30 };
const TARGET_4AM: CycleTarget = { hour: 4, minute: 0 };

function zonedClock(now: Date, timeZone: string): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(now);

  return {
    hour: Number(parts.find((part) => part.type === 'hour')?.value ?? '0'),
    minute: Number(parts.find((part) => part.type === 'minute')?.value ?? '0'),
  };
}

function minutesOfDay(hour: number, minute: number): number {
  return hour * 60 + minute;
}

function afternoonTargetForWeekday(weekday: number): CycleTarget {
  if (weekday === 0) {
    return TARGET_230PM;
  }

  if (weekday === 6) {
    return TARGET_530PM;
  }

  return TARGET_430PM;
}

function nextTarget(hour: number, minute: number, weekday: number): CycleTarget {
  const nowMinutes = minutesOfDay(hour, minute);
  const morningStart = minutesOfDay(TARGET_4AM.hour, TARGET_4AM.minute);
  const afternoonTarget = afternoonTargetForWeekday(weekday);
  const afternoonMinutes = minutesOfDay(afternoonTarget.hour, afternoonTarget.minute);
  const eveningTarget = minutesOfDay(TARGET_930PM.hour, TARGET_930PM.minute);

  if (nowMinutes >= morningStart && nowMinutes < afternoonMinutes) {
    return afternoonTarget;
  }

  if (nowMinutes >= afternoonMinutes && nowMinutes < eveningTarget) {
    return TARGET_930PM;
  }

  return TARGET_4AM;
}

function formatRemaining(hours: number, minutes: number): string {
  const hourLabel = hours === 1 ? '1 hour' : `${hours} hours`;
  const minuteLabel = minutes === 1 ? '1 minute' : `${minutes} minutes`;

  if (hours === 0) {
    return `${minuteLabel} till next milestone`;
  }

  if (minutes === 0) {
    return `${hourLabel} till next milestone`;
  }

  return `${hourLabel} ${minuteLabel} till next milestone`;
}

export function dayCycleCountdownLabel(now: Date, timeZone: string): string {
  const clock = zonedClock(now, timeZone);
  const target = nextTarget(clock.hour, clock.minute, weekdayInTimeZone(now, timeZone));
  const nowMinutes = minutesOfDay(clock.hour, clock.minute);
  const targetMinutes = minutesOfDay(target.hour, target.minute);
  const remaining =
    targetMinutes > nowMinutes ? targetMinutes - nowMinutes : 24 * 60 - nowMinutes + targetMinutes;

  return formatRemaining(Math.floor(remaining / 60), remaining % 60);
}
