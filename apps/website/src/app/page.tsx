import { formatNotRecorded, lifeOsColors } from "@lifeos/shared-utils";

const highlights = [
  { label: "Sleep", value: null },
  { label: "Career and Startup", value: null },
  { label: "Gym attendance", value: null },
  { label: "Habits", value: null },
] as const;

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-10">
      <section className="rounded-[20px] border border-border bg-surface p-8">
        <p className="text-sm uppercase tracking-[0.2em] text-lavender">Public journey</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight">Life OS</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-muted">
          This public website will show daily activity, long-term progress, and published
          monthly reports. Missing information is displayed as not recorded.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {highlights.map((item) => (
          <article
            key={item.label}
            className="rounded-[20px] border border-border bg-surface p-6"
          >
            <h2 className="text-lg font-medium">{item.label}</h2>
            <p className="mt-2 text-sm text-muted">{formatNotRecorded(item.value)}</p>
          </article>
        ))}
      </section>

      <p className="text-xs text-muted">
        Theme foundation uses near-black backgrounds and purple accents such as{" "}
        {lifeOsColors.accent}.
      </p>
    </main>
  );
}
