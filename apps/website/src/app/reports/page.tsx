import Link from "next/link";
import { AssetIcon, EmptyState, SectionHeading } from "@/components/asset";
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
      <section className="rounded-[20px] border border-border bg-surface p-8">
        <SectionHeading
          as="h1"
          icon={assets.icons.reports}
          title="Monthly Reports"
          copy="Only published monthly reports are publicly accessible. Unpublished reports stay private."
        />
      </section>

      {errorMessage ? <ErrorCard message={errorMessage} /> : null}

      {reports.length === 0 && !errorMessage ? (
        <Card>
          <EmptyState
            src={assets.illustrations.emptyReports}
            title="Published reports"
            copy="Not recorded"
          />
        </Card>
      ) : (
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
      )}
    </main>
  );
}
