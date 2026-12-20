import Link from "next/link";
import { AssetIcon, Logo } from "@/components/asset";
import { assets } from "@/lib/assets";

const links = [
  { href: "/", label: "Home", icon: assets.icons.home },
  { href: "/journey", label: "My Journey", icon: assets.icons.track },
  { href: "/reports", label: "Monthly Reports", icon: assets.icons.reports },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-background/90">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="inline-flex items-center" aria-label="Life OS home">
          <Logo />
        </Link>
        <nav className="flex flex-wrap gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted transition-colors hover:border-accent-soft hover:text-foreground"
            >
              <AssetIcon src={link.icon} size={16} className="text-lavender" />
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
