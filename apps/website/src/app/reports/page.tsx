import { formatNotRecorded } from "@lifeos/shared-utils";

export default function ReportsPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      <section className="rounded-[20px] border border-border bg-surface p-8">
        <h1 className="text-3xl font-semibold tracking-tight">Monthly Reports</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          Only published monthly reports will be publicly accessible. Unpublished reports
          stay private.
        </p>
      </section>

      <section className="rounded-[20px] border border-border bg-surface p-6">
        <h2 className="text-lg font-medium">Published reports</h2>
        <p className="mt-2 text-sm text-muted">{formatNotRecorded(null)}</p>
      </section>
    </main>
  );
}
