import Image from "next/image";
import Link from "next/link";
import { AssetIcon } from "@/components/asset";
import {
  DailyView,
  MonthlyView,
  WeeklyView,
  YearlyView,
  photoForDate,
} from "@/components/journey-views";
import { ErrorCard } from "@/components/ui";
import { assets } from "@/lib/assets";
import {
  getDailySummary,
  getMonthlySummary,
  getOwnerTimezone,
  getWeeklySummary,
  getYearlySummary,
  listDailySummaries,
  listProgressPhotos,
} from "@/lib/data";
import {
  daysInMonth,
  formatLocalDate,
  mondayOf,
  monthLabel,
  shiftLocalDate,
  todayInTimeZone,
} from "@/lib/dates";

const views = ["daily", "weekly", "monthly", "yearly"] as const;

export const revalidate = 60;

function isLocalDate(value: string | undefined): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

export default async function JourneyPage({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string;
    date?: string;
    week?: string;
    year?: string;
    month?: string;
  }>;
}) {
  const params = await searchParams;
  const view = views.includes(params.view as (typeof views)[number])
    ? (params.view as (typeof views)[number])
    : "daily";

  let timezone = "Asia/Kolkata";
  let errorMessage: string | null = null;

  try {
    timezone = await getOwnerTimezone();
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Public data could not be loaded.";
  }

  const today = todayInTimeZone(timezone);
  const date = isLocalDate(params.date) ? params.date : today;
  const weekStart = mondayOf(isLocalDate(params.week) ? params.week : date);
  const year = Number(params.year) || Number(today.slice(0, 4));
  const month = Number(params.month) || Number(today.slice(5, 7));

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      <section className="relative min-h-[240px] overflow-hidden rounded-[20px] border border-border">
        <Image
          src={assets.photography.journey}
          alt="Mountain ridge at twilight"
          fill
          priority
          className="object-cover"
          sizes="(min-width: 1024px) 1024px, 100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/55 to-background/15" />
        <div className="relative flex min-h-[240px] items-end p-8">
          <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">
            <AssetIcon src={assets.icons.calendar} size={22} className="text-lavender" />
            My Journey
          </h1>
        </div>
      </section>

      <section className="flex flex-wrap gap-2">
        {views.map((item) => (
          <Link
            key={item}
            href={journeyHref(item, { date, weekStart, year, month })}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm capitalize ${
              view === item
                ? "border-accent-soft bg-surface-selected text-lavender"
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            <AssetIcon src={assets.icons.calendar} size={16} className="text-lavender" />
            {item}
          </Link>
        ))}
      </section>

      {errorMessage ? <ErrorCard message={errorMessage} /> : null}

      {view === "daily" ? <DailySection date={date} /> : null}
      {view === "weekly" ? <WeeklySection weekStart={weekStart} /> : null}
      {view === "monthly" ? <MonthlySection year={year} month={month} /> : null}
      {view === "yearly" ? <YearlySection year={year} /> : null}
    </main>
  );
}

function journeyHref(
  view: (typeof views)[number],
  values: { date: string; weekStart: string; year: number; month: number },
) {
  if (view === "daily") {
    return `/journey?view=daily&date=${values.date}`;
  }
  if (view === "weekly") {
    return `/journey?view=weekly&week=${values.weekStart}`;
  }
  if (view === "monthly") {
    return `/journey?view=monthly&year=${values.year}&month=${values.month}`;
  }
  return `/journey?view=yearly&year=${values.year}`;
}

async function DailySection({ date }: { date: string }) {
  let summary: Awaited<ReturnType<typeof getDailySummary>> | null = null;
  let photo: ReturnType<typeof photoForDate> = null;
  let errorMessage: string | null = null;

  try {
    const [daily, photos] = await Promise.all([getDailySummary(date), listProgressPhotos()]);
    summary = daily;
    photo = photoForDate(photos, date, daily.timezone);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Daily journey could not be loaded.";
  }

  if (errorMessage || !summary) {
    return <ErrorCard message={errorMessage ?? "Daily journey could not be loaded."} />;
  }

  return (
    <>
      <NavRow
        previousHref={`/journey?view=daily&date=${shiftLocalDate(date, -1)}`}
        nextHref={`/journey?view=daily&date=${shiftLocalDate(date, 1)}`}
        label={formatLocalDate(date)}
      />
      <DailyView summary={summary} photo={photo} />
    </>
  );
}

async function WeeklySection({ weekStart }: { weekStart: string }) {
  let summary: Awaited<ReturnType<typeof getWeeklySummary>> | null = null;
  let errorMessage: string | null = null;

  try {
    summary = await getWeeklySummary(weekStart);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Weekly journey could not be loaded.";
  }

  if (errorMessage || !summary) {
    return <ErrorCard message={errorMessage ?? "Weekly journey could not be loaded."} />;
  }

  return (
    <>
      <NavRow
        previousHref={`/journey?view=weekly&week=${shiftLocalDate(weekStart, -7)}`}
        nextHref={`/journey?view=weekly&week=${shiftLocalDate(weekStart, 7)}`}
        label={`${formatLocalDate(weekStart)} – ${formatLocalDate(shiftLocalDate(weekStart, 6))}`}
      />
      <WeeklyView summary={summary} />
    </>
  );
}

async function MonthlySection({ year, month }: { year: number; month: number }) {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const end = `${year}-${String(month).padStart(2, "0")}-${String(daysInMonth(year, month)).padStart(2, "0")}`;
  const previousMonth = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  const nextMonth = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
  let summary: Awaited<ReturnType<typeof getMonthlySummary>> | null = null;
  let days: Awaited<ReturnType<typeof listDailySummaries>> = [];
  let errorMessage: string | null = null;

  try {
    [summary, days] = await Promise.all([
      getMonthlySummary(year, month),
      listDailySummaries(start, end),
    ]);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Monthly journey could not be loaded.";
  }

  if (errorMessage || !summary) {
    return <ErrorCard message={errorMessage ?? "Monthly journey could not be loaded."} />;
  }

  return (
    <>
      <NavRow
        previousHref={`/journey?view=monthly&year=${previousMonth.year}&month=${previousMonth.month}`}
        nextHref={`/journey?view=monthly&year=${nextMonth.year}&month=${nextMonth.month}`}
        label={monthLabel(year, month)}
      />
      <MonthlyView year={year} month={month} summary={summary} days={days} />
    </>
  );
}

async function YearlySection({ year }: { year: number }) {
  let summary: Awaited<ReturnType<typeof getYearlySummary>> | null = null;
  let previous: Awaited<ReturnType<typeof getYearlySummary>> | null = null;
  let errorMessage: string | null = null;

  try {
    [summary, previous] = await Promise.all([
      getYearlySummary(year),
      getYearlySummary(year - 1),
    ]);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Yearly journey could not be loaded.";
  }

  if (errorMessage || !summary) {
    return <ErrorCard message={errorMessage ?? "Yearly journey could not be loaded."} />;
  }

  return (
    <>
      <NavRow
        previousHref={`/journey?view=yearly&year=${year - 1}`}
        nextHref={`/journey?view=yearly&year=${year + 1}`}
        label={String(year)}
      />
      <YearlyView year={year} summary={summary} previous={previous} />
    </>
  );
}

function NavRow({
  previousHref,
  nextHref,
  label,
}: {
  previousHref: string;
  nextHref: string;
  label: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Link
        href={previousHref}
        className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted hover:text-foreground"
      >
        Previous
      </Link>
      <p className="text-lg font-medium">{label}</p>
      <Link
        href={nextHref}
        className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted hover:text-foreground"
      >
        Next
      </Link>
    </div>
  );
}
