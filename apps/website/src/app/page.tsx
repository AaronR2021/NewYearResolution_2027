import Image from "next/image";
import Link from "next/link";
import { AssetIcon, EmptyState, Logo, SectionHeading } from "@/components/asset";
import { BarChart, StackedBarChart, type ChartPoint, type StackedPoint } from "@/components/charts";
import { PeriodStats } from "@/components/period-stats";
import { Reveal } from "@/components/reveal";
import { Card, ErrorCard } from "@/components/ui";
import { assets } from "@/lib/assets";
import {
  getOwnerTimezone,
  getProgressOverview,
  getPublicProfile,
  getYearlySummary,
  listJourneyDays,
  listProgressPhotos,
  listPublishedReports,
  photoUrl,
  type DailySummary,
  type PeriodSummary,
  type ProgressPhoto,
  type PublicProfile,
  type PublishedReport,
} from "@/lib/data";
import { formatLocalDate, monthLabel, reportMonthSlug } from "@/lib/dates";
import { formatMinutes, formatNotRecorded, formatWorkHoursDetail } from "@/lib/format";
import { localDateInTimeZone } from "@lifeos/shared-utils";

const periods = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "year", label: "This year" },
] as const;

export const revalidate = 60;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const params = await searchParams;
  const period = periods.some((item) => item.id === params.period)
    ? (params.period as (typeof periods)[number]["id"])
    : "30d";

  let profile: PublicProfile | null = null;
  let overview: PeriodSummary | null = null;
  let photos: ProgressPhoto[] = [];
  let reports: PublishedReport[] = [];
  let days: DailySummary[] = [];
  let months: PeriodSummary[] = [];
  let timezone = "Asia/Kolkata";
  let errorMessage: string | null = null;

  try {
    [profile, overview, photos, reports, timezone] = await Promise.all([
      getPublicProfile(),
      getProgressOverview(period),
      listProgressPhotos(),
      listPublishedReports(),
      getOwnerTimezone(),
    ]);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Public data could not be loaded.";
  }

  if (!errorMessage && overview) {
    try {
      if (period === "year") {
        const yearly = await getYearlySummary(Number(overview.end_date.slice(0, 4)));
        months = yearly.months.filter((month) => month.start_date <= overview.end_date);
      } else {
        days = await listJourneyDays(overview.start_date, overview.end_date);
      }
    } catch {
      days = [];
      months = [];
    }
  }

  const latestReport = reports[0] ?? null;
  const recentReports = reports.slice(0, 3);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      {errorMessage ? <ErrorCard message={errorMessage} /> : null}

      <Reveal>
      <section className="card-interactive relative min-h-[420px] overflow-hidden rounded-[20px] border border-border bg-surface">
        <Image
          src={assets.photography.hero}
          alt="A quiet desk at night"
          fill
          priority
          className="object-cover"
          sizes="(min-width: 1024px) 1024px, 100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-background/20 sm:bg-gradient-to-r sm:via-background/80 sm:to-background/20" />
        <div className="relative flex min-h-[420px] max-w-xl flex-col justify-end p-8">
          <Logo />
          <p className="mt-5 text-sm uppercase tracking-[0.2em] text-lavender">Public journey</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">
            {formatNotRecorded(profile?.headline) === "Not recorded"
              ? "Life OS"
              : profile?.headline}
          </h1>
          {profile?.introduction?.trim() ? (
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted">{profile.introduction}</p>
          ) : null}
        </div>
      </section>
      </Reveal>

      <Reveal>
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading icon={assets.icons.analytics} title="Progress overview" />
          <div className="flex flex-wrap gap-2">
            {periods.map((item) => (
              <Link
                key={item.id}
                href={item.id === "30d" ? "/" : `/?period=${item.id}`}
                className={`rounded-full border px-4 py-2 text-sm ${
                  period === item.id
                    ? "border-accent-soft bg-surface-selected text-lavender"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
        {overview ? <PeriodStats summary={overview} /> : null}
        {days.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <BarChart
              title="Sleep"
              points={days.map(sleepPoint)}
              formatValue={formatMinutes}
            />
            <StackedBarChart title="Work hours" points={days.map(workPoint)} />
          </div>
        ) : null}
        {months.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <BarChart
              title="Average sleep"
              points={months.map((month, index) => monthSleepPoint(overview?.end_date.slice(0, 4), index, month))}
              formatValue={formatMinutes}
            />
            <StackedBarChart
              title="Work hours"
              points={months.map((month, index) => monthWorkPoint(overview?.end_date.slice(0, 4), index, month))}
            />
          </div>
        ) : null}
      </section>
      </Reveal>

      <Reveal>
      <section className="flex flex-col gap-4">
        <SectionHeading icon={assets.icons.progressPhoto} title="Gym progress gallery" />
        {photos.length === 0 ? (
          <Card>
            <EmptyState
              src={assets.illustrations.emptyPhotos}
              title="Not recorded"
              copy="Progress photos appear here after they are uploaded."
            />
          </Card>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory">
            {photos.map((photo) => (
              <Card key={photo.id} className="w-[min(280px,80vw)] shrink-0 snap-start overflow-hidden p-0">
                <div className="relative aspect-[4/5] bg-surface-selected">
                  <Image
                    src={photoUrl(photo.storage_path)}
                    alt={`Gym progress photo from ${formatLocalDate(localDateInTimeZone(photo.captured_at, timezone))}`}
                    fill
                    className="object-cover"
                    sizes="280px"
                  />
                </div>
                <div className="p-6">
                  <p className="text-sm text-lavender">
                    {formatLocalDate(localDateInTimeZone(photo.captured_at, timezone))}
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    {photo.weight_kg ? `${photo.weight_kg} kg` : "Weight not recorded"}
                  </p>
                  {photo.notes?.trim() ? (
                    <p className="mt-2 text-sm text-muted">{photo.notes}</p>
                  ) : null}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>
      </Reveal>

      {reports.length > 0 ? (
        <Reveal>
        <section className="grid gap-4 lg:grid-cols-2">
          {latestReport ? (
            <Card>
              <p className="flex items-center gap-2 text-sm uppercase tracking-[0.16em] text-lavender">
                <AssetIcon src={assets.icons.report} size={16} />
                Latest monthly report
              </p>
              <h2 className="mt-3 text-2xl font-semibold">
                {latestReport.reviewed_title?.trim() ||
                  formatLocalDate(latestReport.report_month)}
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted">
                {formatNotRecorded(latestReport.reviewed_description)}
              </p>
              <Link
                href={`/reports/${reportMonthSlug(latestReport.report_month)}`}
                className="mt-5 inline-flex rounded-full border border-accent-soft bg-surface-selected px-4 py-2 text-sm text-lavender"
              >
                Open report
              </Link>
            </Card>
          ) : null}

          <Card>
            <p className="flex items-center gap-2 text-sm uppercase tracking-[0.16em] text-lavender">
              <AssetIcon src={assets.icons.reports} size={16} className="text-lavender" />
              Recent reports
            </p>
            <ul className="mt-4 flex flex-col gap-3">
              {recentReports.map((report) => (
                <li key={report.report_month}>
                  <Link
                    href={`/reports/${reportMonthSlug(report.report_month)}`}
                    className="text-sm text-lavender hover:text-foreground"
                  >
                    {report.reviewed_title?.trim() || formatLocalDate(report.report_month)}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>
        </Reveal>
      ) : null}
    </main>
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

function monthSleepPoint(
  year: string | undefined,
  index: number,
  month: PeriodSummary,
): ChartPoint {
  const monthNumber = index + 1;
  return {
    key: month.start_date,
    label: monthLabel(Number(year), monthNumber).slice(0, 3),
    value: month.sleep_status === "not_recorded" ? null : month.sleep_average_minutes,
    href: `/journey?view=monthly&year=${year}&month=${monthNumber}`,
    detail:
      month.sleep_status === "not_recorded"
        ? "Not recorded"
        : formatMinutes(month.sleep_average_minutes),
  };
}

function monthWorkPoint(
  year: string | undefined,
  index: number,
  month: PeriodSummary,
): StackedPoint {
  const monthNumber = index + 1;
  return {
    key: month.start_date,
    label: monthLabel(Number(year), monthNumber).slice(0, 3),
    career: month.career_minutes,
    startup: month.startup_minutes,
    href: `/journey?view=monthly&year=${year}&month=${monthNumber}`,
    detail: formatWorkHoursDetail(
      monthLabel(Number(year), monthNumber),
      month.career_minutes,
      month.startup_minutes,
    ),
  };
}
