import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { Reveal } from "@/components/site/reveal";
import { PageHeading, SiteShell } from "@/components/site/site-shell";
import { postsQuery } from "@/lib/queries";
import { formatDate } from "@/lib/studio";

export const Route = createFileRoute("/journal/")({
  head: () => ({
    meta: [
      { title: "Journal — Notes from the Studio" },
      {
        name: "description",
        content:
          "Process notes, material experiments and exhibition news from painter Mathewos Atelier's studio.",
      },
      { property: "og:title", content: "Journal — Notes from the Studio" },
      { property: "og:description", content: "Process notes and studio news." },
    ],
  }),
  component: JournalPage,
});

function JournalPage() {
  const { data: posts = [], isLoading } = useQuery(postsQuery);
  const published = posts.filter((p) => p.published);

  return (
    <SiteShell>
      <PageHeading
        eyebrow="Journal"
        title="Notes written between coats."
        lede="Materials, weather, failures and the occasional finished painting."
      />

      <div className="mx-auto max-w-[1500px] px-6 md:px-12">
        {isLoading ? (
          <p className="py-16 text-sm text-muted-foreground">Loading…</p>
        ) : published.length === 0 ? (
          <p className="py-16 text-sm text-muted-foreground">No entries yet.</p>
        ) : (
          <div className="border-t border-border">
            {published.map((post, i) => (
              <Reveal key={post.id} delay={i * 60}>
                <Link
                  to="/journal/$slug"
                  params={{ slug: post.slug }}
                  className="group grid gap-4 border-b border-border py-10 md:grid-cols-[12rem_1fr] md:gap-10"
                >
                  <span className="text-[0.66rem] tracking-[0.26em] text-muted-foreground uppercase">
                    {formatDate(post.published_at)}
                  </span>
                  <div>
                    <h2 className="text-2xl transition-colors group-hover:text-accent md:text-3xl">
                      {post.title}
                    </h2>
                    <p className="mt-3 max-w-2xl text-muted-foreground">{post.excerpt}</p>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </SiteShell>
  );
}