import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { SiteShell } from "@/components/site/site-shell";
import { postQuery } from "@/lib/queries";
import { formatDate } from "@/lib/studio";

export const Route = createFileRoute("/journal/$slug")({
  component: JournalEntry,
  errorComponent: () => (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-6 pt-48 pb-32">
        <h1 className="text-4xl">This entry couldn't be loaded</h1>
      </div>
    </SiteShell>
  ),
  notFoundComponent: () => (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-6 pt-48 pb-32">
        <h1 className="text-4xl">Entry not found</h1>
        <Link to="/journal" className="link-underline mt-6 inline-block text-sm">
          Back to the journal
        </Link>
      </div>
    </SiteShell>
  ),
});

function JournalEntry() {
  const { slug } = Route.useParams();
  const { data: post, isLoading } = useQuery(postQuery(slug));

  if (isLoading) {
    return (
      <SiteShell>
        <p className="mx-auto max-w-3xl px-6 pt-48 text-sm text-muted-foreground">Loading…</p>
      </SiteShell>
    );
  }
  if (!post) throw notFound();

  return (
    <SiteShell>
      <article className="mx-auto max-w-3xl px-6 pt-40 pb-16">
        <p className="text-[0.66rem] tracking-[0.3em] text-accent uppercase">
          {formatDate(post.published_at)}
        </p>
        <h1 className="mt-5 text-4xl leading-[1.08] md:text-5xl">{post.title}</h1>
        {post.excerpt && <p className="mt-6 text-lg text-muted-foreground">{post.excerpt}</p>}

        {post.cover_image_url && (
          <img
            src={post.cover_image_url}
            alt=""
            className="protected-art mt-12 w-full object-cover"
          />
        )}

        <div className="mt-12 space-y-6 leading-[1.85] text-muted-foreground">
          {(post.body ?? "").split(/\n{2,}/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        <Link to="/journal" className="link-underline mt-16 inline-block text-sm">
          ← All entries
        </Link>
      </article>
    </SiteShell>
  );
}