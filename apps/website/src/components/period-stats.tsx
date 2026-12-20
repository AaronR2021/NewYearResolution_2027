import { Stat } from "@/components/ui";
import { assets } from "@/lib/assets";
import type { PeriodSummary } from "@/lib/data";
import {
  formatConsistency,
  formatHoursFromMinutes,
  formatMinutes,
} from "@/lib/format";

export function PeriodStats({ summary }: { summary: PeriodSummary }) {
  return (
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Stat
        icon={assets.icons.progressSleep}
        label="Average sleep"
        value={
          summary.sleep_status === "not_recorded"
            ? "Not recorded"
            : formatMinutes(summary.sleep_average_minutes)
        }
      />
      <Stat
        icon={assets.icons.progressGym}
        label="Gym attendance"
        value={`${summary.gym_attended_days} days`}
      />
      <Stat
        icon={assets.icons.career}
        label="Career hours"
        value={formatHoursFromMinutes(summary.career_minutes)}
      />
      <Stat
        icon={assets.icons.activitiesStartup}
        label="Startup hours"
        value={formatHoursFromMinutes(summary.startup_minutes)}
      />
      <Stat
        icon={assets.icons.progressHabit}
        label="Habit consistency"
        value={
          summary.habit_status === "not_recorded"
            ? "Not recorded"
            : formatConsistency(summary.habit_consistency)
        }
      />
      <Stat
        icon={assets.icons.analytics}
        label="Combined work"
        value={formatHoursFromMinutes(summary.combined_minutes)}
      />
    </section>
  );
}
