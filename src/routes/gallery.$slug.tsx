import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Heart, X, ZoomIn } from "lucide-react";
import { toast } from "sonner";

import { ArtworkCard } from "@/components/site/artwork-card";
import { ChatThread } from "@/components/chat/chat-thread";
import { Reveal } from "@/components/site/reveal";
import { SiteShell } from "@/components/site/site-shell";
import { StudioContact } from "@/components/site/studio-contact";
import { TiltFrame } from "@/components/site/tilt-frame";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { ensureConversation, sendChatMessage } from "@/lib/chat";
import { artworkQuery, artworksQuery } from "@/lib/queries";
import { dims, label, money } from "@/lib/studio";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/gallery/$slug")({
  component: ArtworkDetail,
  errorComponent: () => (
    <SiteShell>
      <div className="mx-auto max-w-[1500px] px-6 pt-48 pb-32 md:px-12">
        <h1 className="text-4xl">This work couldn't be loaded</h1>
        <p className="mt-4 text-muted-foreground">Please return to the gallery and try again.</p>
      </div>
    </SiteShell>
  ),
  notFoundComponent: () => (
    <SiteShell>
      <div className="mx-auto max-w-[1500px] px-6 pt-48 pb-32 md:px-12">
        <h1 className="text-4xl">Work not found</h1>
        <Link to="/gallery" className="link-underline mt-6 inline-block text-sm">
          Back to the gallery
        </Link>
      </div>
    </SiteShell>
  ),
});

function ArtworkDetail() {
  const { slug } = Route.useParams();
  const { user } = useSession();
  const queryClient = useQueryClient();
  const [zoom, setZoom] = useState(false);
  const [busy, setBusy] = useState(false);
  const [threadId, setThreadId] = useState<string | null>(null);

  const { data: artwork, isLoading } = useQuery(artworkQuery(slug));
  const { data: all = [] } = useQuery(artworksQuery);

  const { data: favourited } = useQuery({
    queryKey: ["favorite", artwork?.id, user?.id],
    enabled: !!artwork && !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("favorites")
        .select("id")
        .eq("artwork_id", artwork!.id)
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });

  useEffect(() => {
    if (!artwork) return;
    supabase.rpc("increment_artwork_views", { _slug: artwork.slug });
  }, [artwork?.id]);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setZoom(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  if (isLoading) {
    return (
      <SiteShell>
        <p className="mx-auto max-w-[1500px] px-6 pt-48 text-sm text-muted-foreground md:px-12">
          Loading…
        </p>
      </SiteShell>
    );
  }
  if (!artwork) throw notFound();

  const related = all
    .filter((a) => a.id !== artwork.id && a.visibility === "public" && a.category === artwork.category)
    .slice(0, 3);

  async function toggleFavourite() {
    if (!user) {
      toast("Sign in to save works to your collection.");
      return;
    }
    if (favourited) {
      await supabase.from("favorites").delete().eq("artwork_id", artwork!.id).eq("user_id", user.id);
    } else {
      await supabase.from("favorites").insert({ artwork_id: artwork!.id, user_id: user.id });
    }
    queryClient.invalidateQueries({ queryKey: ["favorite", artwork!.id, user.id] });
    queryClient.invalidateQueries({ queryKey: ["my-favorites"] });
  }

  async function enquire() {
    if (!user) {
      toast("Sign in to reserve this painting.");
      return;
    }
    setBusy(true);
    const { data: order, error } = await supabase
      .from("orders")
      .insert({
      artwork_id: artwork!.id,
      user_id: user.id,
      amount: artwork!.price ?? 0,
      currency: artwork!.currency,
      customer_email: user.email,
      status: "pending",
      })
      .select("id")
      .single();
    if (error || !order) {
      setBusy(false);
      toast.error("That didn't go through. Please try again.");
      return;
    }

    try {
      const conversation = await ensureConversation({
        userId: user.id,
        subject: `Reserved · ${artwork!.title}`,
        contextType: "order",
        orderId: order.id,
      });
      await sendChatMessage({
        conversationId: conversation.id,
        senderId: user.id,
        fromAdmin: false,
        kind: "text",
        body: `I've reserved "${artwork!.title}". Please confirm payment and delivery.`,
      });
      setThreadId(conversation.id);
    } catch {
      toast.error("Reserved, but the chat couldn't open. Try your account page.");
    }
    setBusy(false);
    toast.success("Reserved — chat with the studio below.");
    queryClient.invalidateQueries({ queryKey: ["my-orders"] });
  }

  return (
    <SiteShell>
      <div className="mx-auto grid max-w-[1500px] gap-16 px-6 pt-36 md:px-12 lg:grid-cols-[1.35fr_1fr] lg:gap-24">
        <div>
          <TiltFrame strength={5}>
            <button
              onClick={() => setZoom(true)}
              className="group relative block w-full cursor-zoom-in overflow-hidden bg-card"
              aria-label="Zoom into the painting"
            >
              <img
                src={artwork.image_url ?? "/art/art-1.jpg"}
                alt={`${artwork.title}, ${artwork.medium}, ${dims(artwork.width_cm, artwork.height_cm) ?? ""}`}
                className="protected-art w-full object-cover"
                onContextMenu={(e) => e.preventDefault()}
              />
              <span className="absolute right-5 bottom-5 flex items-center gap-2 border border-foreground/30 bg-background/70 px-3 py-1.5 text-[0.6rem] tracking-[0.24em] uppercase opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                <ZoomIn className="size-3" /> Zoom
              </span>
            </button>
          </TiltFrame>
        </div>

        <div className="lg:sticky lg:top-32 lg:self-start">
          <p className="text-[0.66rem] tracking-[0.34em] text-accent uppercase">
            {artwork.category}
          </p>
          <h1 className="mt-5 text-4xl leading-tight md:text-5xl">{artwork.title}</h1>
          <p className="mt-4 text-sm tracking-[0.18em] text-muted-foreground uppercase">
            {artwork.medium} · {artwork.year ?? "—"}
            {dims(artwork.width_cm, artwork.height_cm)
              ? ` · ${dims(artwork.width_cm, artwork.height_cm)}`
              : ""}
          </p>

          {artwork.description && (
            <p className="mt-8 leading-relaxed text-muted-foreground">{artwork.description}</p>
          )}

          <dl className="hairline mt-10 grid grid-cols-2 gap-y-5 pt-8 text-sm">
            <dt className="text-muted-foreground">Status</dt>
            <dd>{label(artwork.status)}</dd>
            <dt className="text-muted-foreground">Price</dt>
            <dd>{artwork.status === "sold" ? "—" : money(artwork.price, artwork.currency)}</dd>
          </dl>

          <div className="mt-10 flex flex-wrap gap-3">
            {artwork.status === "available" ? (
              <Button variant="gold" size="wide" onClick={enquire} disabled={busy}>
                {busy ? "Reserving…" : "Reserve this work"}
              </Button>
            ) : (
              <Button asChild variant="gold" size="wide">
                <Link to="/commission">Commission something similar</Link>
              </Button>
            )}
            <Button variant="gallery" size="wide" onClick={toggleFavourite}>
              <Heart className={cn("size-4", favourited && "fill-accent text-accent")} />
              {favourited ? "Saved" : "Save"}
            </Button>
          </div>

          {threadId && user && (
            <div className="mt-10 space-y-5">
              <StudioContact note="Reserved. Call the studio or message below." />
              <ChatThread
                conversationId={threadId}
                currentUserId={user.id}
                ownerUserId={user.id}
                heightClass="h-72"
              />
              <Link to="/account" className="link-underline inline-block text-sm">
                Track it in your account
              </Link>
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-[1500px] px-6 pt-40 md:px-12">
          <Reveal>
            <h2 className="text-2xl md:text-4xl">In the same key</h2>
          </Reveal>
          <div className="mt-14 grid gap-x-10 gap-y-20 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item, i) => (
              <ArtworkCard key={item.id} artwork={item} delay={i * 70} />
            ))}
          </div>
        </section>
      )}

      {zoom && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-background/95 p-6 backdrop-blur-md"
          onClick={() => setZoom(false)}
        >
          <button
            className="absolute top-6 right-6 text-muted-foreground hover:text-foreground"
            aria-label="Close zoom"
          >
            <X className="size-6" />
          </button>
          <img
            src={artwork.image_url ?? "/art/art-1.jpg"}
            alt={artwork.title}
            className="protected-art max-h-[88vh] max-w-full object-contain"
          />
        </div>
      )}
    </SiteShell>
  );
}