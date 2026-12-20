import type { ReactNode } from "react";
import { AssetIcon, EmptyState } from "@/components/asset";
import { assets } from "@/lib/assets";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-[20px] border border-border bg-surface p-6 ${className}`}>
      {children}
    </section>
  );
}

export function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: string;
}) {
  return (
    <article className="rounded-[20px] border border-border bg-surface p-6">
      <div className="flex items-center gap-2">
        {icon ? <AssetIcon src={icon} size={18} /> : null}
        <h2 className="text-sm uppercase tracking-[0.16em] text-lavender">{label}</h2>
      </div>
      <p className="mt-3 text-2xl font-semibold">{value}</p>
    </article>
  );
}

export function ErrorCard({ message }: { message: string }) {
  return (
    <Card>
      <EmptyState src={assets.illustrations.error} title="Unable to load this page" copy={message} />
    </Card>
  );
}

export function CardTitle({ icon, children }: { icon: string; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-lg font-medium">
      <AssetIcon src={icon} size={20} />
      {children}
    </h2>
  );
}
