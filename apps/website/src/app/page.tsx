import Image from "next/image";
import Link from "next/link";
import { AssetIcon, AssetIllustration, EmptyState, Logo, SectionHeading } from "@/components/asset";
import { PeriodStats } from "@/components/period-stats";
import { Card, CardTitle, ErrorCard } from "@/components/ui";
import { assets } from "@/lib/assets";
import {
  getOwnerTimezone,
  getProgressOverview,
  getPublicProfile,
  listProgressPhotos,
  listPublishedReports,
  photoUrl,
  type PeriodSummary,
  type ProgressPhoto,
  type PublicProfile,
  type PublishedReport,
} from "@/lib/data";
import { formatLocalDate, reportMonthSlug } from "@/lib/dates";
import { formatNotRecorded } from "@/lib/format";
import { localDateInTimeZone } from "@lifeos/shared-utils";

const periods = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "year", label: "This year" },
] as const;

const dimensions = [
  {
    title: "Body",
    copy: "Sleep, morning workouts, gym attendance, and progress photos.",
    icon: assets.icons.body,
    illustration: assets.illustrations.body,
  },
  {
    title: "Work",
    copy: "Career activities, durations, and recorded milestones.",
    icon: assets.icons.work,
    illustration: assets.illustrations.work,
  },
  {
    title: "Startup",
    copy: "Startup work recorded separately from career activity.",
    icon: assets.icons.startup,
    illustration: assets.illustrations.startup,
  },
  {
    title: "Mind and Soul",
    copy: "Daily habits, with missing records shown as not recorded.",
    icon: assets.icons.mind,
    illustration: assets.illustrations.mind,
  },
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

  const latestReport = reports[0] ?? null;
  const recentReports = reports.slice(0, 3);

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      {errorMessage ? <ErrorCard message={errorMessage} /> : null}

      <section className="overflow-hidden rounded-[20px] border border-border bg-surface">
        <div className="grid gap-6 p-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <Logo />
            <p className="mt-5 text-sm uppercase tracking-[0.2em] text-lavender">Public journey</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight">
              {formatNotRecorded(profile?.headline) === "Not recorded"
                ? "Life OS"
                : profile?.headline}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
              {profile?.introduction?.trim()
                ? profile.introduction
                : "This public website shows daily activity, long-term progress, and published monthly reports. Missing information is displayed as not recorded."}
            </p>
          </div>
          <AssetIllustration
            src={assets.illustrations.lifeBalance}
            alt="Life OS balance across body, mind, soul, and work"
            className="mx-auto max-w-[280px]"
          />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {dimensions.map((item) => (
          <Card key={item.title} className="overflow-hidden p-0">
            <AssetIllustration src={item.illustration} alt="" className="rounded-none" />
            <div className="p-6">
              <CardTitle icon={item.icon}>{item.title}</CardTitle>
              <p className="mt-2 text-sm leading-6 text-muted">{item.copy}</p>
            </div>
          </Card>
        ))}
      </section>

      <Card>
        <div className="flex items-start gap-3">
          <AssetIcon src={assets.icons.focus} size={22} />
          <div>
            <p className="text-sm uppercase tracking-[0.16em] text-lavender">Current focus</p>
            <p className="mt-3 text-lg leading-7">
              {formatNotRecorded(profile?.current_focus)}
            </p>
          </div>
        </div>
      </Card>

      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            icon={assets.icons.analytics}
            title="Progress overview"
            copy="Sleep averages use complete nights only. Missing habit records are excluded."
          />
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
      </section>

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
                    Weight: {photo.weight_kg ? `${photo.weight_kg} kg` : "Not recorded"}
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    {formatNotRecorded(photo.notes)}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card>
          <p className="flex items-center gap-2 text-sm uppercase tracking-[0.16em] text-lavender">
            <AssetIcon src={assets.icons.report} size={16} />
            Latest monthly report
          </p>
          {latestReport ? (
            <>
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
            </>
          ) : (
            <EmptyState
              src={assets.illustrations.emptyReports}
              title="Not recorded"
              copy="Published monthly reports will appear here."
            />
          )}
        </Card>

        <Card>
          <p className="flex items-center gap-2 text-sm uppercase tracking-[0.16em] text-lavender">
            <AssetIcon src={assets.icons.reports} size={16} className="text-lavender" />
            Recent reports
          </p>
          {recentReports.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Not recorded</p>
          ) : (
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
          )}
        </Card>
      </section>
    </main>
  );
}
