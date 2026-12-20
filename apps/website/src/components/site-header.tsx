import Link from "next/link";

const links = [
  { href: "/", label: "Home" },
  { href: "/journey", label: "My Journey" },
  { href: "/reports", label: "Monthly Reports" },
] as const;

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-background/90">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="text-lg font-semibold tracking-tight text-foreground">
          Life OS
        </Link>
        <nav className="flex flex-wrap gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-muted transition-colors hover:border-accent-soft hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
