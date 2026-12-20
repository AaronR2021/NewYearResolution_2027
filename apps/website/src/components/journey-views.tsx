import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AssetIcon, EmptyState } from "@/components/asset";
import { PeriodStats } from "@/components/period-stats";
import { Card, CardTitle } from "@/components/ui";
import { assets, habitIcon, statusIcon } from "@/lib/assets";
import {
  photoUrl,
  type DailySummary,
  type MonthlySummary,
  type ProgressPhoto,
  type WeeklySummary,
  type YearlySummary,
} from "@/lib/data";
import {
  daysInMonth,
  formatLocalDate,
  hasDailyRecord,
  monthLabel,
  weekdayIndex,
} from "@/lib/dates";
import {
  formatHoursFromMinutes,
  formatMinutes,
  formatNotRecorded,
  formatStatus,
  formatTimestamp,
} from "@/lib/format";
import { localDateInTimeZone } from "@lifeos/shared-utils";

function DayLink({ date, children }: { date: string; children: ReactNode }) {
  return (
    <Link href={`/journey?view=daily&date=${date}`} className="hover:text-foreground">
      {children}
    </Link>
  );
}

export function DailyView({
  summary,
  photo,
}: {
  summary: DailySummary;
  photo: ProgressPhoto | null;
}) {
  const career = summary.activities.filter((activity) => activity.workstream === "career");
  const startup = summary.activities.filter((activity) => activity.workstream === "startup");

  return (
    <div className="flex flex-col gap-4">
      <section className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardTitle icon={assets.icons.sleep}>Sleep</CardTitle>
          <dl className="mt-4 grid gap-3 text-sm">
            <div>
              <dt className="text-muted">Bedtime</dt>
              <dd>{formatTimestamp(summary.sleep.bedtime_at, summary.timezone)}</dd>
            </div>
            <div>
              <dt className="text-muted">Phone off</dt>
              <dd>
                {summary.sleep.status === "not_recorded"
                  ? "Not recorded"
                  : summary.sleep.phone_off
                    ? "Yes"
                    : "No"}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Wake-up</dt>
              <dd>{formatTimestamp(summary.sleep.wake_at, summary.timezone)}</dd>
            </div>
            <div>
              <dt className="text-muted">Duration</dt>
              <dd>
                {summary.sleep.complete
                  ? formatMinutes(summary.sleep.duration_minutes)
                  : "Not recorded"}
              </dd>
            </div>
          </dl>
        </Card>

        <Card>
          <CardTitle icon={assets.icons.morningWorkout}>Morning workout</CardTitle>
          <p className="mt-3 flex items-center gap-2 text-sm">
            <AssetIcon src={statusIcon(summary.morning_workout.status)} size={16} />
            {formatStatus(summary.morning_workout.status)}
          </p>
          <p className="mt-2 text-sm text-muted">
            {formatNotRecorded(summary.morning_workout.activity_description)}
          </p>
        </Card>

        <Card>
          <CardTitle icon={assets.icons.gym}>Gym</CardTitle>
          <p className="mt-3 flex items-center gap-2 text-sm">
            <AssetIcon src={statusIcon(summary.gym.status)} size={16} />
            {formatStatus(summary.gym.status)}
          </p>
          <p className="mt-2 text-sm text-muted">
            Duration:{" "}
            {summary.gym.duration_minutes
              ? formatMinutes(summary.gym.duration_minutes)
              : "Not recorded"}
          </p>
          <p className="mt-2 text-sm text-muted">{formatNotRecorded(summary.gym.notes)}</p>
        </Card>

        <Card>
          <CardTitle icon={assets.icons.habit}>Habits</CardTitle>
          <ul className="mt-4 flex flex-col gap-2 text-sm">
            {summary.habits.map((habit) => (
              <li key={habit.habit_id} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2">
                  <AssetIcon src={habitIcon(habit.name)} size={16} />
                  {habit.name}
                </span>
                <span className="flex items-center gap-2 text-muted">
                  <AssetIcon src={statusIcon(habit.status)} size={16} />
                  {formatStatus(habit.status)}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {photo ? (
        <Card className="overflow-hidden p-0">
          <div className="relative aspect-[4/5] max-h-[480px] bg-surface-selected sm:aspect-[16/9]">
            <Image
              src={photoUrl(photo.storage_path)}
              alt={`Progress photo from ${formatLocalDate(summary.date)}`}
              fill
              className="object-cover"
              sizes="100vw"
            />
          </div>
          <div className="p-6">
            <CardTitle icon={assets.icons.progressPhoto}>Progress photo</CardTitle>
            <p className="mt-2 text-sm text-muted">
              Weight: {photo.weight_kg ? `${photo.weight_kg} kg` : "Not recorded"}
            </p>
            <p className="mt-2 text-sm text-muted">{formatNotRecorded(photo.notes)}</p>
          </div>
        </Card>
      ) : null}

      <ActivityList
        title="Career activities"
        icon={assets.icons.career}
        activities={career}
        timezone={summary.timezone}
      />
      <ActivityList
        title="Startup activities"
        icon={assets.icons.activitiesStartup}
        activities={startup}
        timezone={summary.timezone}
      />
    </div>
  );
}

function ActivityList({
  title,
  icon,
  activities,
  timezone,
}: {
  title: string;
  icon: string;
  activities: DailySummary["activities"];
  timezone: string;
}) {
  return (
    <Card>
      <CardTitle icon={icon}>{title}</CardTitle>
      {activities.length === 0 ? (
        <EmptyState
          src={assets.illustrations.emptyActivities}
          title="Not recorded"
          copy="No activities are recorded for this date."
        />
      ) : (
        <ul className="mt-4 flex flex-col gap-4">
          {activities.map((activity) => (
            <li key={activity.id} className="rounded-2xl border border-border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-medium">{activity.title}</h3>
                <span className="text-sm text-lavender">
                  {formatMinutes(activity.duration_minutes)}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">
                {formatNotRecorded(activity.description)}
              </p>
              {activity.started_at || activity.ended_at ? (
                <p className="mt-2 text-sm text-muted">
                  {formatTimestamp(activity.started_at, timezone)} –{" "}
                  {formatTimestamp(activity.ended_at, timezone)}
                </p>
              ) : null}
              {activity.notes ? (
                <p className="mt-2 text-sm text-muted">{activity.notes}</p>
              ) : null}
              {activity.is_milestone ? (
                <p className="mt-2 flex items-center gap-2 text-sm text-lavender">
                  <AssetIcon src={assets.icons.milestone} size={16} />
                  Milestone
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function WeeklyView({ summary }: { summary: WeeklySummary }) {
  return (
    <div className="flex flex-col gap-4">
      <PeriodStats summary={summary} />

      <Card>
        <CardTitle icon={assets.icons.calendar}>Seven-day activity grid</CardTitle>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {summary.days.map((day) => (
            <Link
              key={day.date}
              href={`/journey?view=daily&date=${day.date}`}
              className="rounded-2xl border border-border bg-surface-selected p-4 hover:border-accent-soft"
            >
              <p className="text-sm text-lavender">{formatLocalDate(day.date)}</p>
              <p className="mt-2 text-sm text-muted">
                Sleep: {day.sleep.complete ? formatMinutes(day.sleep.duration_minutes) : "Not recorded"}
              </p>
              <p className="mt-1 text-sm text-muted">Gym: {formatStatus(day.gym.status)}</p>
              <p className="mt-1 text-sm text-muted">
                Work: {formatHoursFromMinutes(day.combined_minutes)}
              </p>
            </Link>
          ))}
        </div>
      </Card>

      <TrendTable
        title="Sleep trends"
        rows={summary.days.map((day) => ({
          date: day.date,
          value: day.sleep.complete ? formatMinutes(day.sleep.duration_minutes) : "Not recorded",
        }))}
      />
      <TrendTable
        title="Work-hour trends"
        rows={summary.days.map((day) => ({
          date: day.date,
          value: formatHoursFromMinutes(day.combined_minutes),
        }))}
      />
      <TrendTable
        title="Gym attendance"
        rows={summary.days.map((day) => ({
          date: day.date,
          value: formatStatus(day.gym.status),
        }))}
      />
      <Card>
        <CardTitle icon={assets.icons.progressHabit}>Habit consistency</CardTitle>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-muted">
              <tr>
                <th className="pb-3 font-medium">Habit</th>
                {summary.days.map((day) => (
                  <th key={day.date} className="pb-3 font-medium">
                    <DayLink date={day.date}>{day.date.slice(8)}</DayLink>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(summary.days[0]?.habits ?? []).map((habit, index) => (
                <tr key={habit.habit_id} className="border-t border-border">
                  <td className="py-3">
                    <span className="flex items-center gap-2">
                      <AssetIcon src={habitIcon(habit.name)} size={16} />
                      {habit.name}
                    </span>
                  </td>
                  {summary.days.map((day) => (
                    <td key={day.date} className="py-3 text-muted">
                      {formatStatus(day.habits[index]?.status)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export function MonthlyView({
  year,
  month,
  summary,
  days,
}: {
  year: number;
  month: number;
  summary: MonthlySummary;
  days: DailySummary[];
}) {
  const leadingBlanks = weekdayIndex(`${year}-${String(month).padStart(2, "0")}-01`);
  const dayCount = daysInMonth(year, month);
  const byDate = new Map(days.map((day) => [day.date, day]));

  return (
    <div className="flex flex-col gap-4">
      <PeriodStats summary={summary} />

      <Card>
        <CardTitle icon={assets.icons.calendar}>Monthly calendar</CardTitle>
        <p className="mt-2 text-sm text-muted">
          Empty days have no records. They are not treated as low-activity days.
        </p>
        <div className="mt-4 grid grid-cols-7 gap-2 text-center text-xs text-muted">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => (
            <div key={label}>{label}</div>
          ))}
          {Array.from({ length: leadingBlanks }).map((_, index) => (
            <div key={`blank-${index}`} />
          ))}
          {Array.from({ length: dayCount }).map((_, index) => {
            const date = `${year}-${String(month).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`;
            const day = byDate.get(date);
            const recorded = day ? hasDailyRecord(day) : false;
            const intensity = recorded ? Math.min(day?.combined_minutes ?? 0, 240) / 240 : 0;

            return (
              <Link
                key={date}
                href={`/journey?view=daily&date=${date}`}
                className={`rounded-xl border px-2 py-3 ${
                  recorded
                    ? "border-accent-soft text-foreground"
                    : "border-border text-muted"
                }`}
                style={
                  recorded
                    ? { backgroundColor: `rgba(124, 58, 237, ${0.18 + intensity * 0.55})` }
                    : undefined
                }
              >
                {index + 1}
              </Link>
            );
          })}
        </div>
      </Card>

      <TrendTable
        title="Bedtime and wake-up trends"
        rows={days.map((day) => ({
          date: day.date,
          value:
            day.sleep.status === "not_recorded"
              ? "Not recorded"
              : `${formatTimestamp(day.sleep.bedtime_at, day.timezone)} → ${formatTimestamp(day.sleep.wake_at, day.timezone)}`,
        }))}
      />
      <TrendTable
        title="Monthly activity trends"
        rows={days.map((day) => ({
          date: day.date,
          value: hasDailyRecord(day)
            ? `${formatHoursFromMinutes(day.career_minutes)} career · ${formatHoursFromMinutes(day.startup_minutes)} startup`
            : "Not recorded",
        }))}
      />

      <Card>
        <CardTitle icon={assets.icons.milestone}>Milestones</CardTitle>
        {summary.milestones.length === 0 ? (
          <EmptyState
            src={assets.illustrations.emptyMilestones}
            title="Not recorded"
            copy="Milestones recorded this month will appear here."
          />
        ) : (
          <ul className="mt-4 flex flex-col gap-3">
            {summary.milestones.map((milestone) => (
              <li key={milestone.id} className="flex flex-wrap justify-between gap-2 text-sm">
                <DayLink date={milestone.activity_date}>
                  {milestone.title} · {formatStatus(milestone.workstream)}
                </DayLink>
                <span className="text-muted">{formatLocalDate(milestone.activity_date)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

export function YearlyView({
  year,
  summary,
  previous,
}: {
  year: number;
  summary: YearlySummary;
  previous: YearlySummary | null;
}) {
  const previousHasData = previous
    ? previous.sleep_nights > 0 ||
      previous.gym_attended_days > 0 ||
      previous.habit_status === "recorded" ||
      previous.combined_minutes > 0
    : false;

  return (
    <div className="flex flex-col gap-4">
      <PeriodStats summary={summary} />

      <Card>
        <CardTitle icon={assets.icons.analytics}>Year at a glance</CardTitle>
        <p className="mt-2 text-sm text-muted">
          {summary.sleep_nights} complete sleep {summary.sleep_nights === 1 ? "night" : "nights"} and{" "}
          {summary.gym_attended_days} gym {summary.gym_attended_days === 1 ? "day" : "days"} recorded in{" "}
          {year}.
        </p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {summary.months.map((monthSummary, index) => {
          const month = index + 1;
          return (
            <Link
              key={monthSummary.start_date}
              href={`/journey?view=monthly&year=${year}&month=${month}`}
              className="rounded-[20px] border border-border bg-surface p-6 hover:border-accent-soft"
            >
              <h3 className="text-lg font-medium">{monthLabel(year, month)}</h3>
              <p className="mt-3 text-sm text-muted">
                Gym: {monthSummary.gym_attended_days} days
              </p>
              <p className="mt-1 text-sm text-muted">
                Sleep:{" "}
                {monthSummary.sleep_status === "not_recorded"
                  ? "Not recorded"
                  : formatMinutes(monthSummary.sleep_average_minutes)}
              </p>
              <p className="mt-1 text-sm text-muted">
                Career: {formatHoursFromMinutes(monthSummary.career_minutes)} · Startup:{" "}
                {formatHoursFromMinutes(monthSummary.startup_minutes)}
              </p>
              <p className="mt-1 text-sm text-muted">
                Habits:{" "}
                {monthSummary.habit_status === "not_recorded"
                  ? "Not recorded"
                  : `${Math.round((monthSummary.habit_consistency ?? 0) * 100)}%`}
              </p>
            </Link>
          );
        })}
      </div>

      {previousHasData && previous ? (
        <Card>
          <CardTitle icon={assets.icons.analytics}>Year-over-year comparison</CardTitle>
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
            <p>
              Gym days: {summary.gym_attended_days} vs {previous.gym_attended_days}
            </p>
            <p>
              Average sleep:{" "}
              {summary.sleep_status === "not_recorded"
                ? "Not recorded"
                : formatMinutes(summary.sleep_average_minutes)}{" "}
              vs{" "}
              {previous.sleep_status === "not_recorded"
                ? "Not recorded"
                : formatMinutes(previous.sleep_average_minutes)}
            </p>
            <p>
              Career hours: {formatHoursFromMinutes(summary.career_minutes)} vs{" "}
              {formatHoursFromMinutes(previous.career_minutes)}
            </p>
            <p>
              Startup hours: {formatHoursFromMinutes(summary.startup_minutes)} vs{" "}
              {formatHoursFromMinutes(previous.startup_minutes)}
            </p>
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function TrendTable({
  title,
  rows,
}: {
  title: string;
  rows: { date: string; value: string }[];
}) {
  return (
    <Card>
      <CardTitle icon={assets.icons.analytics}>{title}</CardTitle>
      <ul className="mt-4 flex flex-col gap-2 text-sm">
        {rows.map((row) => (
          <li key={row.date} className="flex flex-wrap justify-between gap-2 border-t border-border pt-2">
            <DayLink date={row.date}>{formatLocalDate(row.date)}</DayLink>
            <span className="text-muted">{row.value}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function photoForDate(
  photos: ProgressPhoto[],
  date: string,
  timeZone: string,
): ProgressPhoto | null {
  return (
    photos.find((photo) => localDateInTimeZone(photo.captured_at, timeZone) === date) ?? null
  );
}
