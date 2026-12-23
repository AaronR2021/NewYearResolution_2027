import { RingStat, WorkSplit } from "@/components/charts";
import type { PeriodSummary } from "@/lib/data";
import {
  formatConsistency,
  formatHoursFromMinutes,
  formatMinutes,
} from "@/lib/format";

function periodDayCount(summary: PeriodSummary): number {
  const start = Date.parse(`${summary.start_date}T00:00:00Z`);
  const end = Date.parse(`${summary.end_date}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) {
    return 1;
  }
  return Math.round((end - start) / 86_400_000) + 1;
}

export function PeriodStats({ summary }: { summary: PeriodSummary }) {
  const days = periodDayCount(summary);
  const sleepRecorded = summary.sleep_status !== "not_recorded";
  const habitsRecorded = summary.habit_status !== "not_recorded" && summary.habit_consistency !== null;

  return (
    <section className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
      <div className="grid gap-4 sm:grid-cols-3">
        <RingStat
          label="Average sleep"
          value={sleepRecorded ? formatMinutes(summary.sleep_average_minutes) : "—"}
          detail={
            sleepRecorded
              ? `Average of ${summary.sleep_nights} recorded ${summary.sleep_nights === 1 ? "day" : "days"}`
              : "Not recorded"
          }
          ratio={sleepRecorded ? summary.sleep_nights / days : null}
        />
        <RingStat
          label="Gym"
          value={`${summary.gym_attended_days}`}
          detail={`${summary.gym_attended_days} of ${days} days`}
          ratio={summary.gym_attended_days / days}
        />
        <RingStat
          label="Habits"
          value={habitsRecorded ? formatConsistency(summary.habit_consistency) : "—"}
          detail={habitsRecorded ? "Recorded consistency" : "Not recorded"}
          ratio={habitsRecorded ? summary.habit_consistency : null}
        />
      </div>
      <WorkSplit
        careerMinutes={summary.career_minutes}
        startupMinutes={summary.startup_minutes}
        careerLabel={formatHoursFromMinutes(summary.career_minutes)}
        startupLabel={formatHoursFromMinutes(summary.startup_minutes)}
      />
    </section>
  );
}
