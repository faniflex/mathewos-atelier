import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { ArtworkCard } from "@/components/site/artwork-card";
import { Reveal } from "@/components/site/reveal";
import { SiteShell } from "@/components/site/site-shell";
import { Button } from "@/components/ui/button";
import { artworksQuery, postsQuery } from "@/lib/queries";
import { ARTIST_NAME, formatDate } from "@/lib/studio";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mathewos Atelier — Paintings, Commissions & Studio Notes" },
      {
        name: "description",
        content:
          "Original oil and mixed-media paintings by Mathewos Atelier. Browse the gallery, commission a piece, and follow the studio journal.",
      },
      { property: "og:title", content: "Mathewos Atelier — Paintings, Commissions & Studio Notes" },
      {
        property: "og:description",
        content: "Original oil and mixed-media paintings by Mathewos Atelier. Browse the gallery, commission a piece, and follow the studio journal.",
      },
    ],
  }),
  component: Index,
});

const HERO_WORDS = ["Weather,", "water,", "and", "slow", "light."];

function Index() {
  const { data: artworks = [] } = useQuery(artworksQuery);
  const { data: posts = [] } = useQuery(postsQuery);

  const featured = artworks.filter((a) => a.visibility === "public").slice(0, 6);
  const latest = posts.filter((p) => p.published).slice(0, 3);

  return (
    <SiteShell>
      {/* Hero */}
      <section className="relative flex min-h-[92vh] items-end overflow-hidden">
        <img
          src="/art/studio.jpg"
          alt="The artist's studio at dusk, canvases leaning against a plaster wall"
          className="protected-art absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" />
        <div className="relative mx-auto w-full max-w-[1500px] px-6 pb-24 md:px-12">
          <p className="text-[0.66rem] tracking-[0.34em] text-accent uppercase">
            {ARTIST_NAME} — Studio & Gallery
          </p>
          <h1 className="mt-6 max-w-5xl text-5xl leading-[0.98] md:text-8xl">
            {HERO_WORDS.map((word, i) => (
              <span
                key={word + i}
                className="kinetic mr-[0.28em]"
                style={{ animationDelay: `${120 + i * 110}ms` }}
              >
                {word}
              </span>
            ))}
          </h1>
          <p className="mt-8 max-w-xl text-muted-foreground md:text-lg">
            Paintings made slowly, in layers, from the coastline north of the studio. Each work is
            one of one — available to acquire or to commission.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Button asChild variant="gold" size="wide">
              <Link to="/gallery">View the gallery</Link>
            </Button>
            <Button asChild variant="gallery" size="wide">
              <Link to="/commission">Commission a piece</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Featured works */}
      <section className="mx-auto max-w-[1500px] px-6 pt-32 md:px-12">
        <Reveal className="flex items-end justify-between gap-6">
          <div>
            <p className="text-[0.66rem] tracking-[0.34em] text-accent uppercase">Selected works</p>
            <h2 className="mt-4 text-3xl md:text-5xl">Currently in the studio</h2>
          </div>
          <Link
            to="/gallery"
            className="link-underline hidden shrink-0 text-[0.68rem] tracking-[0.24em] text-muted-foreground uppercase md:block"
          >
            All works
          </Link>
        </Reveal>

        <div className="mt-16 grid gap-x-10 gap-y-20 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((artwork, i) => (
            <ArtworkCard key={artwork.id} artwork={artwork} delay={i * 70} />
          ))}
        </div>
      </section>

      {/* Commission strip */}
      <section className="mt-40 border-y border-border bg-card/40">
        <div className="mx-auto grid max-w-[1500px] gap-12 px-6 py-24 md:grid-cols-2 md:px-12">
          <Reveal>
            <h2 className="text-3xl leading-tight md:text-5xl">
              A painting made for one wall, one room, one story.
            </h2>
          </Reveal>
          <Reveal delay={120} className="flex flex-col justify-between gap-8">
            <p className="text-muted-foreground md:text-lg">
              Commissions begin with a conversation about subject, scale and palette. You'll receive
              a quote, then follow the work through sketch, underpainting and final varnish from
              your own progress page.
            </p>
            <div>
              <Button asChild variant="gallery" size="wide">
                <Link to="/commission">Start an enquiry</Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Journal */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-[1500px] px-6 pt-32 md:px-12">
          <Reveal>
            <p className="text-[0.66rem] tracking-[0.34em] text-accent uppercase">From the studio</p>
            <h2 className="mt-4 text-3xl md:text-5xl">Journal</h2>
          </Reveal>
          <div className="mt-14 grid gap-px overflow-hidden border border-border bg-border md:grid-cols-3">
            {latest.map((post, i) => (
              <Reveal key={post.id} delay={i * 90} className="bg-background">
                <Link to="/journal/$slug" params={{ slug: post.slug }} className="group block p-8">
                  <p className="text-[0.62rem] tracking-[0.26em] text-muted-foreground uppercase">
                    {formatDate(post.published_at)}
                  </p>
                  <h3 className="mt-4 text-2xl leading-snug transition-colors group-hover:text-accent">
                    {post.title}
                  </h3>
                  <p className="mt-4 line-clamp-3 text-sm text-muted-foreground">{post.excerpt}</p>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </SiteShell>
  );
}
