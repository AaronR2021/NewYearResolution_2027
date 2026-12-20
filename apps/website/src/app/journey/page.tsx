import { formatNotRecorded } from "@lifeos/shared-utils";

const views = ["Daily", "Weekly", "Monthly", "Yearly"] as const;

export default function JourneyPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      <section className="rounded-[20px] border border-border bg-surface p-8">
        <h1 className="text-3xl font-semibold tracking-tight">My Journey</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          Daily, weekly, monthly, and yearly views will appear here. Product data is not
          connected yet.
        </p>
      </section>

      <section className="flex flex-wrap gap-2">
        {views.map((view) => (
          <span
            key={view}
            className="rounded-full border border-border bg-surface-selected px-4 py-2 text-sm text-lavender"
          >
            {view}
          </span>
        ))}
      </section>

      <section className="rounded-[20px] border border-border bg-surface p-6">
        <h2 className="text-lg font-medium">Progress</h2>
        <p className="mt-2 text-sm text-muted">{formatNotRecorded(null)}</p>
      </section>
    </main>
  );
}
