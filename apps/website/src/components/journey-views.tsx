import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { AssetIcon } from "@/components/asset";
import { BarChart, StackedBarChart, StatusHeatmap, type ChartPoint, type StackedPoint } from "@/components/charts";
import { PeriodStats } from "@/components/period-stats";
import { Card, CardTitle } from "@/components/ui";
import { assets, statusIcon } from "@/lib/assets";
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
  formatStatus,
  formatTimestamp,
  formatWorkHoursDetail,
} from "@/lib/format";
import { localDateInTimeZone } from "@lifeos/shared-utils";

function DayLink({ date, children }: { date: string; children: ReactNode }) {
  return (
    <Link href={`/journey?view=daily&date=${date}`} className="hover:text-foreground">
      {children}
    </Link>
  );
}

function sleepPoint(day: DailySummary): ChartPoint {
  const complete = Boolean(day.sleep.complete && day.sleep.duration_minutes != null);
  return {
    key: day.date,
    label: day.date.slice(8),
    value: complete ? (day.sleep.duration_minutes ?? null) : null,
    href: `/journey?view=daily&date=${day.date}`,
    detail: complete ? formatMinutes(day.sleep.duration_minutes) : "Not recorded",
  };
}

function workPoint(day: DailySummary): StackedPoint {
  return {
    key: day.date,
    label: day.date.slice(8),
    career: day.career_minutes,
    startup: day.startup_minutes,
    href: `/journey?view=daily&date=${day.date}`,
    detail: formatWorkHoursDetail(formatLocalDate(day.date), day.career_minutes, day.startup_minutes),
  };
}

function StatusChip({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-selected px-3 py-1 text-sm">
      <AssetIcon src={statusIcon(status)} size={16} />
      {formatStatus(status)}
    </span>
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
  const sleepComplete = Boolean(summary.sleep.complete);

  return (
    <div className="flex flex-col gap-4">
      <section className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardTitle icon={assets.icons.sleep}>Sleep</CardTitle>
          <p className="mt-4 text-3xl font-semibold tracking-tight">
            {sleepComplete ? formatMinutes(summary.sleep.duration_minutes) : "Not recorded"}
          </p>
          {summary.sleep.sessions && summary.sleep.sessions.length > 0 ? (
            <div className="mt-4 flex flex-col gap-3">
              {summary.sleep.sessions.map((session) => (
                <div key={session.id} className="flex items-center justify-between gap-3 text-sm text-muted">
                  <span>{formatTimestamp(session.bedtime_at, summary.timezone)}</span>
                  <span className="h-1.5 flex-1 rounded-full bg-accent" />
                  <span>
                    {session.complete
                      ? `${formatTimestamp(session.wake_at, summary.timezone)} · ${formatMinutes(session.duration_minutes)}`
                      : "In progress"}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </Card>

        <Card>
          <CardTitle icon={assets.icons.habit}>Morning Routine</CardTitle>
          <p className="mt-4 text-3xl font-semibold tracking-tight">
            {summary.morning_routine?.status === "recorded" && summary.morning_routine.duration_minutes != null
              ? formatMinutes(summary.morning_routine.duration_minutes)
              : summary.morning_routine?.status === "in_progress"
                ? "In progress"
                : "Not recorded"}
          </p>
          {summary.morning_routine?.status && summary.morning_routine.status !== "not_recorded" ? (
            <p className="mt-3 text-sm text-muted">
              {summary.morning_routine.tasks_done ?? 0}/{summary.morning_routine.tasks_total ?? 0} tasks
            </p>
          ) : null}
        </Card>

        <Card>
          <CardTitle icon={assets.icons.duration}>Breaks</CardTitle>
          <p className="mt-4 text-3xl font-semibold tracking-tight">
            {summary.breaks?.status === "recorded" && summary.breaks.duration_minutes
              ? formatMinutes(summary.breaks.duration_minutes)
              : summary.breaks?.status === "recorded"
                ? "In progress"
                : "Not recorded"}
          </p>
          {summary.breaks?.sessions && summary.breaks.sessions.length > 0 ? (
            <div className="mt-4 flex flex-col gap-3">
              {summary.breaks.sessions.map((session) => (
                <div key={session.id} className="flex flex-col gap-1 text-sm text-muted">
                  <div className="flex items-center justify-between gap-3">
                    <span>{formatTimestamp(session.started_at, summary.timezone)}</span>
                    <span>
                      {session.complete
                        ? `${formatTimestamp(session.ended_at, summary.timezone)} · ${formatMinutes(session.duration_minutes)}`
                        : "In progress"}
                    </span>
                  </div>
                  {session.reason ? <span>{session.reason}</span> : null}
                </div>
              ))}
            </div>
          ) : null}
        </Card>

        <Card>
          <CardTitle icon={assets.icons.morningWorkout}>Home workout</CardTitle>
          <div className="mt-4">
            <StatusChip
              status={
                summary.morning_workout.sessions && summary.morning_workout.sessions.length > 0
                  ? "completed"
                  : "missed"
              }
            />
          </div>
          {summary.morning_workout.sessions && summary.morning_workout.sessions.length > 0 ? (
            <div className="mt-4 flex flex-col gap-3">
              {summary.morning_workout.sessions.map((session) => (
                <p key={session.id} className="text-sm text-muted">
                  {session.activity_description?.trim() || "Logged"}
                </p>
              ))}
            </div>
          ) : null}
        </Card>

        <Card>
          <CardTitle icon={assets.icons.gym}>Gym</CardTitle>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <StatusChip status={summary.gym.status} />
            {summary.gym.duration_minutes ? (
              <span className="text-sm text-lavender">{formatMinutes(summary.gym.duration_minutes)}</span>
            ) : null}
          </div>
          {summary.gym.notes?.trim() ? (
            <p className="mt-3 text-sm text-muted">{summary.gym.notes}</p>
          ) : null}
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
            {photo.weight_kg ? (
              <p className="mt-2 text-sm text-muted">{photo.weight_kg} kg</p>
            ) : null}
            {photo.notes?.trim() ? (
              <p className="mt-2 text-sm text-muted">{photo.notes}</p>
            ) : null}
          </div>
        </Card>
      ) : null}

      <ActivityList
        title="Career"
        icon={assets.icons.career}
        activities={career}
        timezone={summary.timezone}
      />
      <Card>
        <CardTitle icon={assets.icons.mind}>Upskill everyday</CardTitle>
        <p className="mt-4 text-3xl font-semibold tracking-tight">
          {summary.upskill?.status === "recorded"
            ? `${summary.upskill.tasks_done ?? 0}/${summary.upskill.tasks_total ?? 3}`
            : "Not recorded"}
        </p>
        {summary.upskill?.status === "recorded" ? (
          <p className="mt-3 text-sm text-muted">tasks completed</p>
        ) : null}
      </Card>
      <Card>
        <CardTitle icon={assets.icons.activitiesStartup}>Startup time</CardTitle>
        <p className="mt-4 text-3xl font-semibold tracking-tight">
          {summary.startup_time?.status === "recorded" && summary.startup_time.duration_minutes
            ? formatMinutes(summary.startup_time.duration_minutes)
            : summary.startup_time?.status === "recorded"
              ? "In progress"
              : "Not recorded"}
        </p>
        {summary.startup_time?.sessions && summary.startup_time.sessions.length > 0 ? (
          <div className="mt-4 flex flex-col gap-3">
            {summary.startup_time.sessions.map((session) => (
              <div key={session.id} className="flex items-center justify-between gap-3 text-sm text-muted">
                <span>{formatTimestamp(session.started_at, summary.timezone)}</span>
                <span>
                  {session.complete
                    ? `${formatTimestamp(session.ended_at, summary.timezone)} · ${formatMinutes(session.duration_minutes)}`
                    : "In progress"}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </Card>
      <ActivityList
        title="Startup"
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
  if (activities.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardTitle icon={icon}>{title}</CardTitle>
      <ul className="mt-4 flex flex-col gap-4">
        {activities.map((activity) => (
          <li key={activity.id} className="rounded-2xl border border-border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-medium">{activity.title}</h3>
              <span className="text-sm text-lavender">
                {formatMinutes(activity.duration_minutes)}
              </span>
            </div>
            {activity.description?.trim() ? (
              <p className="mt-2 text-sm text-muted">{activity.description}</p>
            ) : null}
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
    </Card>
  );
}

export function WeeklyView({ summary }: { summary: WeeklySummary }) {
  return (
    <div className="flex flex-col gap-4">
      <PeriodStats summary={summary} />

      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart title="Sleep" points={summary.days.map(sleepPoint)} formatValue={formatMinutes} />
        <StackedBarChart title="Work hours" points={summary.days.map(workPoint)} />
      </div>

      <Card>
        <CardTitle icon={assets.icons.calendar}>This week</CardTitle>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
          {summary.days.map((day) => (
            <Link
              key={day.date}
              href={`/journey?view=daily&date=${day.date}`}
              className="rounded-2xl border border-border bg-surface-selected p-4 hover:border-accent-soft"
            >
              <p className="text-sm text-lavender">{day.date.slice(8)}</p>
              <p className="mt-3 text-lg font-medium">
                {day.sleep.complete ? formatMinutes(day.sleep.duration_minutes) : "—"}
              </p>
              <div className="mt-3 flex gap-1">
                <span
                  className={`h-2 flex-1 rounded-full ${
                    day.gym.status === "attended"
                      ? "bg-accent"
                      : day.gym.status === "not_attended"
                        ? "bg-border"
                        : "border border-dashed border-border"
                  }`}
                  title={`Gym: ${formatStatus(day.gym.status)}`}
                />
                <span
                  className="h-2 flex-1 rounded-full bg-accent-soft"
                  style={{ opacity: Math.min(1, day.combined_minutes / 240) || 0.15 }}
                  title={`Work: ${formatHoursFromMinutes(day.combined_minutes)}`}
                />
              </div>
            </Link>
          ))}
        </div>
      </Card>

      <StatusHeatmap
        title="Gym attendance"
        rows={[
          {
            name: "Gym attendance",
            cells: summary.days.map((day) => ({
              key: day.date,
              label: formatStatus(day.gym.status),
              status: day.gym.status,
              href: `/journey?view=daily&date=${day.date}`,
            })),
          },
        ]}
      />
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

      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart title="Sleep" points={days.map(sleepPoint)} formatValue={formatMinutes} />
        <StackedBarChart title="Work hours" points={days.map(workPoint)} />
      </div>

      <Card>
        <CardTitle icon={assets.icons.calendar}>{monthLabel(year, month)}</CardTitle>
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
                title={
                  day && recorded
                    ? `${formatLocalDate(date)} · ${formatHoursFromMinutes(day.combined_minutes)}`
                    : `${formatLocalDate(date)} · Not recorded`
                }
                className={`rounded-xl border px-2 py-3 ${
                  recorded ? "border-accent-soft text-foreground" : "border-border text-muted"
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

      {summary.milestones.length > 0 ? (
        <Card>
          <CardTitle icon={assets.icons.milestone}>Milestones</CardTitle>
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
        </Card>
      ) : null}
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

      <div className="grid gap-4 lg:grid-cols-2">
        <BarChart
          title="Average sleep"
          points={summary.months.map((month, index) => ({
            key: month.start_date,
            label: monthLabel(year, index + 1).slice(0, 3),
            value: month.sleep_status === "not_recorded" ? null : month.sleep_average_minutes,
            href: `/journey?view=monthly&year=${year}&month=${index + 1}`,
            detail:
              month.sleep_status === "not_recorded"
                ? "Not recorded"
                : formatMinutes(month.sleep_average_minutes),
          }))}
          formatValue={formatMinutes}
        />
        <StackedBarChart
          title="Work hours"
          points={summary.months.map((month, index) => ({
            key: month.start_date,
            label: monthLabel(year, index + 1).slice(0, 3),
            career: month.career_minutes,
            startup: month.startup_minutes,
            href: `/journey?view=monthly&year=${year}&month=${index + 1}`,
            detail: formatWorkHoursDetail(
              monthLabel(year, index + 1),
              month.career_minutes,
              month.startup_minutes,
            ),
          }))}
        />
      </div>

      <BarChart
        title="Gym days"
        points={summary.months.map((month, index) => ({
          key: month.start_date,
          label: monthLabel(year, index + 1).slice(0, 3),
          value: month.gym_attended_days,
          href: `/journey?view=monthly&year=${year}&month=${index + 1}`,
          detail: `${month.gym_attended_days} days`,
        }))}
        formatValue={(value) => `${value} days`}
      />

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {summary.months.map((monthSummary, index) => {
          const month = index + 1;
          return (
            <Link
              key={monthSummary.start_date}
              href={`/journey?view=monthly&year=${year}&month=${month}`}
              className="rounded-[20px] border border-border bg-surface p-4 hover:border-accent-soft"
            >
              <h3 className="font-medium">{monthLabel(year, month).split(" ")[0]}</h3>
              <p className="mt-2 text-2xl font-semibold">{monthSummary.gym_attended_days}</p>
              <p className="text-xs text-muted">Gym days</p>
            </Link>
          );
        })}
      </div>

      {previousHasData && previous ? (
        <Card>
          <CardTitle icon={assets.icons.analytics}>Compared with {year - 1}</CardTitle>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <CompareBar
              label="Gym days"
              current={summary.gym_attended_days}
              previous={previous.gym_attended_days}
            />
            <CompareBar
              label="Career hours"
              current={summary.career_minutes / 60}
              previous={previous.career_minutes / 60}
            />
            <CompareBar
              label="Startup hours"
              current={summary.startup_minutes / 60}
              previous={previous.startup_minutes / 60}
            />
          </div>
        </Card>
      ) : null}
    </div>
  );
}

function CompareBar({
  label,
  current,
  previous,
}: {
  label: string;
  current: number;
  previous: number;
}) {
  const max = Math.max(current, previous, 1);
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <div className="mt-2 flex flex-col gap-2">
        <div className="flex items-center gap-3 text-sm">
          <span className="w-10 text-muted">Now</span>
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-selected">
            <span className="meter-fill block h-full bg-accent" style={{ width: `${(current / max) * 100}%` }} />
          </span>
          <span className="w-12 text-right">{current.toFixed(current % 1 === 0 ? 0 : 1)}</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span className="w-10 text-muted">Then</span>
          <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-selected">
            <span
              className="meter-fill block h-full bg-accent-soft"
              style={{ width: `${(previous / max) * 100}%` }}
            />
          </span>
          <span className="w-12 text-right">{previous.toFixed(previous % 1 === 0 ? 0 : 1)}</span>
        </div>
      </div>
    </div>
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
