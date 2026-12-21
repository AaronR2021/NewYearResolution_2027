import Image from "next/image";
import Link from "next/link";
import { AssetIcon } from "@/components/asset";
import { Card, ErrorCard } from "@/components/ui";
import { assets } from "@/lib/assets";
import { listPublishedReports } from "@/lib/data";
import { formatLocalDate, reportMonthSlug } from "@/lib/dates";
import { formatNotRecorded, formatTimestamp } from "@/lib/format";

export const revalidate = 60;

export default async function ReportsPage() {
  let reports: Awaited<ReturnType<typeof listPublishedReports>> = [];
  let errorMessage: string | null = null;

  try {
    reports = await listPublishedReports();
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Published reports could not be loaded.";
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      <section className="relative min-h-[220px] overflow-hidden rounded-[20px] border border-border">
        <Image
          src={assets.photography.atmosphere}
          alt=""
          fill
          className="object-cover"
          sizes="(min-width: 1024px) 1024px, 100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-background/20" />
        <div className="relative flex min-h-[220px] items-end p-8">
          <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">
            <AssetIcon src={assets.icons.reports} size={22} className="text-lavender" />
            Monthly Reports
          </h1>
        </div>
      </section>

      {errorMessage ? <ErrorCard message={errorMessage} /> : null}

      {reports.length > 0 ? (
        <section className="flex flex-col gap-4">
          {reports.map((report) => (
            <Card key={report.report_month}>
              <p className="flex items-center gap-2 text-sm uppercase tracking-[0.16em] text-lavender">
                <AssetIcon src={assets.icons.report} size={16} />
                {formatLocalDate(report.report_month)}
              </p>
              <h2 className="mt-3 text-2xl font-semibold">
                {report.reviewed_title?.trim() || formatLocalDate(report.report_month)}
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted">
                {formatNotRecorded(report.reviewed_description)}
              </p>
              <p className="mt-3 text-sm text-muted">
                Published {formatTimestamp(report.published_at, "Asia/Kolkata")}
              </p>
              <Link
                href={`/reports/${reportMonthSlug(report.report_month)}`}
                className="mt-5 inline-flex rounded-full border border-accent-soft bg-surface-selected px-4 py-2 text-sm text-lavender"
              >
                View report
              </Link>
            </Card>
          ))}
        </section>
      ) : null}
    </main>
  );
}
