import { usesCurrentColor } from "@/lib/assets";

type AssetImageProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
};

export function AssetImage({ src, alt, width, height, className = "" }: AssetImageProps) {
  return (
    // Local SVG assets are served from /public and do not need the Next image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} width={width} height={height} className={className} />
  );
}

export function AssetIcon({
  src,
  alt = "",
  size = 20,
  className = "",
}: {
  src: string;
  alt?: string;
  size?: number;
  className?: string;
}) {
  if (usesCurrentColor(src)) {
    return (
      <span
        aria-hidden={alt ? undefined : true}
        aria-label={alt || undefined}
        role={alt ? "img" : undefined}
        className={`inline-block shrink-0 bg-current ${className}`}
        style={{
          width: size,
          height: size,
          maskImage: `url(${src})`,
          WebkitMaskImage: `url(${src})`,
          maskRepeat: "no-repeat",
          WebkitMaskRepeat: "no-repeat",
          maskPosition: "center",
          WebkitMaskPosition: "center",
          maskSize: "contain",
          WebkitMaskSize: "contain",
        }}
      />
    );
  }

  return <AssetImage src={src} alt={alt} width={size} height={size} className={`shrink-0 ${className}`} />;
}

export function AssetIllustration({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return <AssetImage src={src} alt={alt} width={320} height={240} className={`h-auto w-full ${className}`} />;
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <AssetImage
      src="/assets/branding/logo-primary.svg"
      alt="Life OS"
      width={148}
      height={51}
      className={className}
    />
  );
}

export function EmptyState({
  src,
  title,
  copy,
}: {
  src: string;
  title: string;
  copy: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center">
      <AssetIllustration src={src} alt="" className="max-w-[240px]" />
      <h2 className="text-lg font-medium">{title}</h2>
      <p className="max-w-md text-sm text-muted">{copy}</p>
    </div>
  );
}

export function SectionHeading({
  icon,
  title,
  copy,
  as = "h2",
}: {
  icon: string;
  title: string;
  copy?: string;
  as?: "h1" | "h2";
}) {
  const Heading = as;
  return (
    <div className="flex items-start gap-3">
      <span className="mt-1 flex h-10 w-10 items-center justify-center rounded-[14px] bg-surface-selected text-lavender">
        <AssetIcon src={icon} size={22} />
      </span>
      <div>
        <Heading className={as === "h1" ? "text-3xl font-semibold tracking-tight" : "text-2xl font-semibold"}>
          {title}
        </Heading>
        {copy ? <p className="mt-2 text-sm text-muted">{copy}</p> : null}
      </div>
    </div>
  );
}
