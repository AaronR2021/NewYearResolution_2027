import { AssetIcon, Logo } from "@/components/asset";
import { assets } from "@/lib/assets";
import { getPublicProfile, type SocialLink } from "@/lib/data";

export async function SiteFooter() {
  let socialLinks: SocialLink[] = [];

  try {
    const profile = await getPublicProfile();
    socialLinks = profile?.social_links ?? [];
  } catch {
    socialLinks = [];
  }

  return (
    <footer className="mt-auto border-t border-border">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-6 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <AssetIcon src={assets.branding.icon} size={28} />
          <div>
            <Logo className="h-8 w-auto" />
            <p className="mt-1">Public journey. Missing records are shown as not recorded.</p>
          </div>
        </div>
        {socialLinks.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {socialLinks.map((link) => (
              <a
                key={`${link.platform}-${link.url}`}
                href={link.url}
                className="text-lavender hover:text-foreground"
                rel="noreferrer"
                target="_blank"
              >
                {link.label}
              </a>
            ))}
          </div>
        ) : null}
      </div>
    </footer>
  );
}
