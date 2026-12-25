import Link from "next/link";
import type { CSSProperties } from "react";

export type ChartPoint = {
  key: string;
  label: string;
  value: number | null;
  href?: string;
  detail?: string;
};

export type StackedPoint = {
  key: string;
  label: string;
  career: number;
  startup: number;
  href?: string;
  detail?: string;
};

const RING = 2 * Math.PI * 34;

function labelStep(count: number): number {
  if (count <= 8) return 1;
  if (count <= 16) return 2;
  if (count <= 40) return 5;
  return 7;
}

export function RingStat({
  label,
  value,
  detail,
  ratio,
}: {
  label: string;
  value: string;
  detail: string;
  ratio: number | null;
}) {
  const safeRatio = ratio === null ? 0 : Math.max(0, Math.min(1, ratio));
  const offset = RING * (1 - safeRatio);

  return (
    <article className="card-interactive flex flex-col items-center rounded-[20px] border border-border bg-surface px-4 py-6 text-center">
      <div className="relative h-28 w-28">
        <svg viewBox="0 0 96 96" className="h-28 w-28 -rotate-90" aria-hidden="true">
          <circle cx="48" cy="48" r="34" fill="none" stroke="var(--surface-selected)" strokeWidth="8" />
          {ratio === null ? null : (
            <circle
              className="chart-ring"
              cx="48"
              cy="48"
              r="34"
              fill="none"
              stroke="var(--accent-soft)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={RING}
              strokeDashoffset={offset}
              style={
                {
                  "--ring-length": `${RING}`,
                  "--ring-offset": `${offset}`,
                } as CSSProperties
              }
            />
          )}
        </svg>
        <p className="absolute inset-0 flex items-center justify-center px-3 text-lg font-semibold tracking-tight">
          {value}
        </p>
      </div>
      <h2 className="mt-4 text-sm uppercase tracking-[0.16em] text-lavender">{label}</h2>
      <p className="mt-2 text-xs text-muted">{detail}</p>
    </article>
  );
}

export function WorkSplit({
  careerMinutes,
  startupMinutes,
  careerLabel,
  startupLabel,
}: {
  careerMinutes: number;
  startupMinutes: number;
  careerLabel: string;
  startupLabel: string;
}) {
  const total = careerMinutes + startupMinutes;
  const careerShare = total > 0 ? (careerMinutes / total) * 100 : 0;
  const startupShare = total > 0 ? (startupMinutes / total) * 100 : 0;

  return (
    <article className="card-interactive flex h-full flex-col justify-center rounded-[20px] border border-border bg-surface p-6">
      <h2 className="text-sm uppercase tracking-[0.16em] text-lavender">Work split</h2>
      <p className="mt-3 text-3xl font-semibold tracking-tight">
        {total > 0 ? `${(total / 60).toFixed(1)}h` : "0.0h"}
      </p>
      <div
        className="mt-5 flex h-3 overflow-hidden rounded-full bg-surface-selected"
        role="img"
        aria-label={`Career ${careerLabel}, startup ${startupLabel}`}
      >
        {total > 0 ? (
          <>
            <div className="meter-fill h-full bg-accent" style={{ width: `${careerShare}%` }} />
            <div className="meter-fill h-full bg-accent-soft" style={{ width: `${startupShare}%` }} />
          </>
        ) : null}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <p>
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-accent" />
          Career {careerLabel}
        </p>
        <p>
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-accent-soft" />
          Startup {startupLabel}
        </p>
      </div>
    </article>
  );
}

export function BarChart({
  title,
  points,
  formatValue,
}: {
  title: string;
  points: ChartPoint[];
  formatValue: (value: number) => string;
}) {
  const recorded = points.flatMap((point) => (point.value === null ? [] : [point.value]));
  const max = Math.max(...recorded, 1);
  const step = labelStep(points.length);

  return (
    <section className="card-interactive rounded-[20px] border border-border bg-surface p-6">
      <h2 className="text-lg font-medium">{title}</h2>
      <div className="mt-5 flex h-44 items-end gap-1" role="img" aria-label={title}>
        {points.map((point) => {
          const height =
            point.value === null ? 0 : point.value === 0 ? 4 : Math.max(8, (point.value / max) * 100);
          const bar = (
            <span
              className={`chart-bar block w-full rounded-t-md ${
                point.value === null ? "bg-transparent" : "bg-accent"
              }`}
              style={{ height: `${height}%` }}
            />
          );

          return (
            <div key={point.key} className="relative flex h-full min-w-0 flex-1 items-end">
              {point.href ? (
                <Link
                  href={point.href}
                  className="flex h-full w-full items-end"
                  title={point.detail ?? point.label}
                >
                  {bar}
                </Link>
              ) : (
                <span className="flex h-full w-full items-end" title={point.detail ?? point.label}>
                  {bar}
                </span>
              )}
              {point.value === null ? (
                <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1 rounded-full border border-dashed border-border" />
              ) : null}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex gap-1 text-[10px] text-muted">
        {points.map((point, index) => (
          <span key={point.key} className="min-w-0 flex-1 truncate text-center">
            {index % step === 0 ? point.label : ""}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {points.map((point) => (
            <tr key={point.key}>
              <th scope="row">{point.label}</th>
              <td>{point.value === null ? "Not recorded" : formatValue(point.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function StackedBarChart({
  title,
  points,
}: {
  title: string;
  points: StackedPoint[];
}) {
  const max = Math.max(...points.map((point) => point.career + point.startup), 1);
  const step = labelStep(points.length);

  return (
    <section className="card-interactive rounded-[20px] border border-border bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-medium">{title}</h2>
        <p className="flex gap-4 text-xs text-muted">
          <span>
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-accent" />
            Career
          </span>
          <span>
            <span className="mr-2 inline-block h-2 w-2 rounded-full bg-accent-soft" />
            Startup
          </span>
        </p>
      </div>
      <div className="mt-5 flex h-44 items-end gap-1" role="img" aria-label={title}>
        {points.map((point, index) => {
          const total = point.career + point.startup;
          const height = total === 0 ? 4 : Math.max(8, (total / max) * 100);
          const careerShare = total > 0 ? (point.career / total) * 100 : 0;
          const column = (
            <span className="chart-bar flex w-full flex-col justify-end overflow-hidden rounded-t-md" style={{ height: `${height}%` }}>
              <span className="block w-full bg-accent-soft" style={{ height: `${100 - careerShare}%` }} />
              <span className="block w-full bg-accent" style={{ height: `${careerShare}%` }} />
            </span>
          );

          const hoverText =
            point.detail ??
            `${point.label} · Career ${(point.career / 60).toFixed(1)}h · Startup ${(point.startup / 60).toFixed(1)}h`;
          const tooltipAlign =
            index < 3
              ? "left-0"
              : index > points.length - 4
                ? "right-0"
                : "left-1/2 -translate-x-1/2";

          return (
            <div key={point.key} className="group relative flex h-full min-w-0 flex-1 items-end">
              {point.href ? (
                <Link
                  href={point.href}
                  className="flex h-full w-full items-end"
                  aria-label={hoverText}
                >
                  {column}
                </Link>
              ) : (
                <span className="flex h-full w-full items-end" aria-label={hoverText}>
                  {column}
                </span>
              )}
              <span
                className={`pointer-events-none absolute bottom-full z-20 mb-2 hidden w-max max-w-64 rounded-lg border border-border bg-background px-2 py-1 text-center text-[11px] leading-4 text-foreground shadow-lg group-hover:block group-focus-within:block ${tooltipAlign}`}
              >
                {hoverText}
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex gap-1 text-[10px] text-muted">
        {points.map((point, index) => (
          <span key={point.key} className="min-w-0 flex-1 truncate text-center">
            {index % step === 0 ? point.label : ""}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{title}</caption>
        <tbody>
          {points.map((point) => (
            <tr key={point.key}>
              <th scope="row">{point.label}</th>
              <td>
                Career {(point.career / 60).toFixed(1)}h, startup {(point.startup / 60).toFixed(1)}h
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function StatusHeatmap({
  title,
  rows,
}: {
  title: string;
  rows: { name: string; cells: { key: string; label: string; status: string; href: string }[] }[];
}) {
  return (
    <section className="card-interactive rounded-[20px] border border-border bg-surface p-6">
      <h2 className="text-lg font-medium">{title}</h2>
      <div className="mt-4 flex flex-col gap-3">
        {rows.map((row) => (
          <div key={row.name} className="grid grid-cols-[7rem_1fr] items-center gap-3">
            <p className="truncate text-sm">{row.name}</p>
            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${row.cells.length}, minmax(0, 1fr))` }}>
              {row.cells.map((cell) => (
                <Link
                  key={cell.key}
                  href={cell.href}
                  title={`${row.name}: ${cell.label}`}
                  aria-label={`${row.name}, ${cell.label}`}
                  className={`h-8 rounded-md border ${statusTone(cell.status)}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
        <span>
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-accent" />
          Completed
        </span>
        <span>
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-surface-selected" />
          Not completed
        </span>
        <span>
          <span className="mr-2 inline-block h-2 w-2 rounded-full border border-dashed border-border" />
          Not recorded
        </span>
      </p>
    </section>
  );
}

function statusTone(status: string): string {
  if (status === "completed" || status === "attended") {
    return "border-accent-soft bg-accent";
  }
  if (status === "not_completed" || status === "not_attended" || status === "missed") {
    return "border-border bg-surface-selected";
  }
  return "border-dashed border-border bg-transparent";
}
