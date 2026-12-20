import Link from "next/link";
import { notFound } from "next/navigation";
import { AssetIcon } from "@/components/asset";
import { Card, ErrorCard } from "@/components/ui";
import { assets } from "@/lib/assets";
import {
  getPublishedReport,
  listPublishedReports,
  reportPdfUrl,
} from "@/lib/data";
import {
  formatLocalDate,
  reportMonthFromSlug,
  reportMonthSlug,
} from "@/lib/dates";
import { formatNotRecorded, formatTimestamp } from "@/lib/format";

export const revalidate = 60;

export default async function ReportDetailPage({
  params,
}: {
  params: Promise<{ month: string }>;
}) {
  const { month } = await params;
  const reportMonth = reportMonthFromSlug(month);

  if (!reportMonth) {
    notFound();
  }

  let errorMessage: string | null = null;
  let report: Awaited<ReturnType<typeof getPublishedReport>> = null;
  let reports: Awaited<ReturnType<typeof listPublishedReports>> = [];

  try {
    [report, reports] = await Promise.all([
      getPublishedReport(reportMonth),
      listPublishedReports(),
    ]);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "This report could not be loaded.";
  }

  if (!errorMessage && !report) {
    notFound();
  }

  const index = reports.findIndex((item) => item.report_month === reportMonth);
  const newer = index > 0 ? reports[index - 1] : null;
  const older = index >= 0 && index < reports.length - 1 ? reports[index + 1] : null;
  const pdfUrl = report ? reportPdfUrl(report.public_storage_path) : null;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      <Link href="/reports" className="text-sm text-lavender hover:text-foreground">
        Back to reports
      </Link>

      {errorMessage ? <ErrorCard message={errorMessage} /> : null}

      {report && pdfUrl ? (
        <>
          <Card>
            <p className="flex items-center gap-2 text-sm uppercase tracking-[0.16em] text-lavender">
              <AssetIcon src={assets.icons.report} size={16} />
              {formatLocalDate(report.report_month)}
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight">
              {report.reviewed_title?.trim() || formatLocalDate(report.report_month)}
            </h1>
            <p className="mt-4 text-base leading-7 text-muted">
              {formatNotRecorded(report.reviewed_description)}
            </p>
            <p className="mt-3 text-sm text-muted">
              Published {formatTimestamp(report.published_at, "Asia/Kolkata")}
            </p>
            <a
              href={pdfUrl}
              download
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-accent-soft bg-surface-selected px-4 py-2 text-sm text-lavender"
            >
              <AssetIcon src={assets.icons.reports} size={16} className="text-lavender" />
              Download PDF
            </a>
          </Card>

          <Card className="overflow-hidden p-0">
            <iframe
              title={`${report.reviewed_title?.trim() || formatLocalDate(report.report_month)} PDF`}
              src={pdfUrl}
              className="h-[80vh] w-full bg-surface"
            />
          </Card>

          <div className="flex flex-wrap justify-between gap-3">
            {older ? (
              <Link
                href={`/reports/${reportMonthSlug(older.report_month)}`}
                className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted hover:text-foreground"
              >
                Previous report
              </Link>
            ) : (
              <span />
            )}
            {newer ? (
              <Link
                href={`/reports/${reportMonthSlug(newer.report_month)}`}
                className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted hover:text-foreground"
              >
                Next report
              </Link>
            ) : null}
          </div>
        </>
      ) : null}
    </main>
  );
}
