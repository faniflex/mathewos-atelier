import { Link } from "@tanstack/react-router";

import { Reveal } from "@/components/site/reveal";
import { TiltFrame } from "@/components/site/tilt-frame";
import { label, money } from "@/lib/studio";
import type { Artwork } from "@/lib/queries";

export function ArtworkCard({ artwork, delay = 0 }: { artwork: Artwork; delay?: number }) {
  const unavailable = artwork.status !== "available";

  return (
    <Reveal delay={delay}>
      <Link
        to="/gallery/$slug"
        params={{ slug: artwork.slug }}
        className="group block"
        onContextMenu={(e) => e.preventDefault()}
      >
        <TiltFrame strength={7}>
          <div className="relative overflow-hidden bg-card">
            <img
              src={artwork.image_url ?? "/art/art-1.jpg"}
              alt={`${artwork.title} — ${artwork.medium} on canvas`}
              loading="lazy"
              className="protected-art aspect-4/5 w-full object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent opacity-70" />
            {unavailable && (
              <span className="absolute top-4 left-4 border border-foreground/40 bg-background/70 px-3 py-1 text-[0.6rem] tracking-[0.28em] uppercase backdrop-blur-sm">
                {label(artwork.status)}
              </span>
            )}
            {artwork.visibility === "private" && (
              <span className="absolute top-4 right-4 border border-accent/60 bg-background/70 px-3 py-1 text-[0.6rem] tracking-[0.28em] text-accent uppercase backdrop-blur-sm">
                Private
              </span>
            )}
          </div>
        </TiltFrame>

        <div className="mt-5 flex items-baseline justify-between gap-4">
          <div>
            <h3 className="text-lg leading-tight">{artwork.title}</h3>
            <p className="mt-1 text-xs tracking-[0.18em] text-muted-foreground uppercase">
              {artwork.medium} · {artwork.year ?? "—"}
            </p>
          </div>
          <p className="shrink-0 text-sm text-muted-foreground">
            {artwork.status === "sold" ? "Sold" : money(artwork.price, artwork.currency)}
          </p>
        </div>
      </Link>
    </Reveal>
  );
}