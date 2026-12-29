import { shiftLocalDate } from '@lifeos/shared-utils';

const FIRST_MILESTONE = '2027-03-30';
const FINAL_MILESTONE = '2028-01-01';
const MILESTONE_INTERVAL_DAYS = 90;

function milestoneDates(): string[] {
  const dates = [FIRST_MILESTONE];
  let current = FIRST_MILESTONE;

  while (true) {
    const next = shiftLocalDate(current, MILESTONE_INTERVAL_DAYS);
    if (next >= FINAL_MILESTONE) {
      break;
    }
    dates.push(next);
    current = next;
  }

  dates.push(FINAL_MILESTONE);
  return dates;
}

function daysBetween(startDate: string, endDate: string): number {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  return Math.round((end - start) / 86_400_000);
}

export function daysLeftUntilNextMilestone(today: string): number {
  if (today >= FINAL_MILESTONE) {
    return 0;
  }

  const nextMilestone = milestoneDates().find((date) => date > today) ?? FINAL_MILESTONE;
  return daysBetween(today, nextMilestone);
}

export function milestoneCountdownLabel(today: string): string {
  return `${daysLeftUntilNextMilestone(today)} days left`;
}
