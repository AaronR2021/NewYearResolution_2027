"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AssetIcon, Logo } from "@/components/asset";
import { assets } from "@/lib/assets";

const links = [
  { href: "/", label: "Home", icon: assets.icons.home },
  { href: "/journey", label: "My Journey", icon: assets.icons.track },
  { href: "/timeline", label: "Timeline", icon: assets.icons.mind },
  { href: "/reports", label: "Monthly Reports", icon: assets.icons.reports },
] as const;

export function SiteHeader({ showReports = false }: { showReports?: boolean }) {
  const pathname = usePathname();
  const visibleLinks = links.filter((link) => link.href !== "/reports" || showReports);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="inline-flex items-center" aria-label="Life OS home">
          <Logo />
        </Link>
        <nav className="flex flex-wrap gap-2" aria-label="Primary">
          {visibleLinks.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors ${
                  active
                    ? "border-accent-soft bg-surface-selected text-foreground"
                    : "border-border bg-surface text-muted hover:border-accent-soft hover:text-foreground"
                }`}
              >
                <AssetIcon src={link.icon} size={16} className="text-lavender" />
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
