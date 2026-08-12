import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Heart, MessageCircle, Package, Palette } from "lucide-react";
import { toast } from "sonner";

import { ChatThread } from "@/components/chat/chat-thread";
import { PageHeading, SiteShell } from "@/components/site/site-shell";
import { StudioContact } from "@/components/site/studio-contact";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import {
  ensureConversation,
  messagePreview,
  type ChatMessage,
  type Conversation,
} from "@/lib/chat";
import { COMMISSION_STAGES } from "@/lib/studio";
import { formatDate, label, money } from "@/lib/studio";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/account")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Your Account — Mathewos Atelier" },
      {
        name: "description",
        content: "Saved works, commission progress and order history.",
      },
      { property: "og:title", content: "Your Account — Mathewos Atelier" },
      { property: "og:description", content: "Saved works, commissions and orders." },
    ],
  }),
  component: AccountPage,
});

const TRACK = COMMISSION_STAGES.filter((s) => s !== "cancelled");
const TABS = ["Overview", "Messages", "Commissions", "Orders", "Saved works"] as const;
type Tab = (typeof TABS)[number];

function AccountPage() {
  const { user, ready } = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("Overview");
  const [activeThread, setActiveThread] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (ready && !user) navigate({ to: "/auth", search: { redirect: "/account" }, replace: true });
  }, [ready, user, navigate]);

  const { data: favorites = [] } = useQuery({
    queryKey: ["my-favorites", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("favorites")
        .select("id, artworks(*)")
        .eq("user_id", user!.id);
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: commissions = [] } = useQuery({
    queryKey: ["my-commissions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("commissions")
        .select("*, commission_progress(*)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["my-orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, artworks(title, slug)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: conversations = [] } = useQuery({
    queryKey: ["chat-conversations", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<(Conversation & { messages: ChatMessage[] })[]> => {
      const { data, error } = await supabase
        .from("conversations")
        .select("*, messages(*)")
        .eq("user_id", user!.id)
        .order("last_message_at", { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row) => ({
        ...row,
        messages: (row.messages ?? []).sort((a, b) => a.created_at.localeCompare(b.created_at)),
      })) as (Conversation & { messages: ChatMessage[] })[];
    },
  });

  useEffect(() => {
    if (!activeThread && conversations.length) setActiveThread(conversations[0].id);
  }, [conversations, activeThread]);

  const openCommissions = useMemo(
    () => commissions.filter((c) => c.status !== "delivered" && c.status !== "cancelled").length,
    [commissions],
  );

  async function startThread() {
    if (!user) return;
    setStarting(true);
    try {
      const conversation = await ensureConversation({
        userId: user.id,
        subject: "Message the studio",
        contextType: "general",
      });
      await queryClient.invalidateQueries({ queryKey: ["chat-conversations"] });
      setActiveThread(conversation.id);
      setTab("Messages");
    } catch {
      toast.error("The chat couldn't open. Please try again.");
    }
    setStarting(false);
  }

  if (!user) {
    return (
      <SiteShell>
        <p className="mx-auto max-w-[1500px] px-6 pt-48 text-sm text-muted-foreground md:px-12">
          Checking your session…
        </p>
      </SiteShell>
    );
  }

  const stats = [
    { label: "Open commissions", value: openCommissions, icon: Palette },
    { label: "Orders", value: orders.length, icon: Package },
    { label: "Saved works", value: favorites.length, icon: Heart },
    { label: "Conversations", value: conversations.length, icon: MessageCircle },
  ];

  const commissionsSection = (
        <section>
          <h2 className="text-2xl md:text-3xl">Commissions</h2>
          {commissions.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              No commissions yet.{" "}
              <Link to="/commission" className="link-underline text-foreground">
                Start an enquiry
              </Link>
              .
            </p>
          ) : (
            <div className="mt-8 space-y-8">
              {commissions.map((c) => {
                const index = TRACK.indexOf(c.status as (typeof TRACK)[number]);
                return (
                  <div key={c.id} className="border border-border bg-card/40 p-8">
                    <div className="flex flex-wrap items-baseline justify-between gap-4">
                      <h3 className="text-xl">{c.subject}</h3>
                      <span className="text-[0.66rem] tracking-[0.24em] text-accent uppercase">
                        {label(c.status)}
                      </span>
                    </div>
                    {c.quote_amount != null && (
                      <p className="mt-2 text-sm text-muted-foreground">
                        Quoted at {money(Number(c.quote_amount))}
                        {c.quote_notes ? ` — ${c.quote_notes}` : ""}
                      </p>
                    )}

                    <div className="mt-8 flex flex-wrap gap-2">
                      {TRACK.map((stage, i) => (
                        <span
                          key={stage}
                          className={cn(
                            "border px-3 py-1 text-[0.58rem] tracking-[0.2em] uppercase",
                            i <= index
                              ? "border-accent text-accent"
                              : "border-border text-muted-foreground/60",
                          )}
                        >
                          {label(stage)}
                        </span>
                      ))}
                    </div>

                    {c.commission_progress?.length > 0 && (
                      <ul className="mt-8 space-y-4 border-t border-border pt-6">
                        {c.commission_progress
                          .slice()
                          .sort((a, b) => a.created_at.localeCompare(b.created_at))
                          .map((p) => (
                            <li key={p.id} className="text-sm">
                              <span className="text-[0.6rem] tracking-[0.24em] text-muted-foreground uppercase">
                                {formatDate(p.created_at)} · {label(p.stage)}
                              </span>
                              {p.note && <p className="mt-1 text-muted-foreground">{p.note}</p>}
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
  );

  const ordersSection = (
        <section>
          <h2 className="text-2xl md:text-3xl">Orders</h2>
          {orders.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <div className="mt-8 border-t border-border">
              {orders.map((o) => (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-5"
                >
                  <span>{o.artworks?.title ?? "Artwork"}</span>
                  <span className="text-sm text-muted-foreground">
                    {money(Number(o.amount), o.currency)}
                  </span>
                  <span className="text-[0.62rem] tracking-[0.24em] text-accent uppercase">
                    {label(o.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
  );

  const savedSection = (
        <section>
          <h2 className="text-2xl md:text-3xl">Saved works</h2>
          {favorites.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">
              Nothing saved yet.{" "}
              <Link to="/gallery" className="link-underline text-foreground">
                Browse the gallery
              </Link>
              .
            </p>
          ) : (
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {favorites.map((f) =>
                f.artworks ? (
                  <Link
                    key={f.id}
                    to="/gallery/$slug"
                    params={{ slug: f.artworks.slug }}
                    className="group"
                  >
                    <img
                      src={f.artworks.image_url ?? "/art/art-1.jpg"}
                      alt={f.artworks.title}
                      className="protected-art aspect-4/5 w-full object-cover transition-opacity group-hover:opacity-85"
                    />
                    <p className="mt-3 text-sm">{f.artworks.title}</p>
                  </Link>
                ) : null,
              )}
            </div>
          )}
        </section>
  );

  return (
    <SiteShell>
      <PageHeading
        eyebrow="Your account"
        title={user.email ?? "Collector"}
        lede="Talk to the studio, follow your commissions and keep the works you love."
      />

      <div className="mx-auto max-w-[1500px] space-y-14 px-6 md:px-12">
        <div className="grid grid-cols-2 gap-px border border-border bg-border lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-background p-6">
              <stat.icon className="size-4 text-accent" aria-hidden />
              <p className="mt-4 font-display text-3xl">{stat.value}</p>
              <p className="mt-1 text-[0.6rem] tracking-[0.24em] text-muted-foreground uppercase">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        <StudioContact note="Call Mathewos Atelier directly, or message in the chat below." />

        <div className="flex flex-wrap gap-x-8 gap-y-3 border-b border-border pb-4">
          {TABS.map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={cn(
                "text-[0.68rem] tracking-[0.24em] uppercase transition-colors",
                tab === item ? "text-accent" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item}
            </button>
          ))}
        </div>

        {tab === "Overview" && (
          <div className="space-y-20">
            <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
              <div className="border border-border bg-card/40 p-8">
                <h2 className="text-2xl">Studio chat</h2>
                <p className="mt-3 text-sm text-muted-foreground">
                  Share photos, files, voice notes, your location and emoji with the studio — replies
                  land here in real time.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button variant="gold" size="wide" onClick={startThread} disabled={starting}>
                    {starting ? "Opening…" : "Message the studio"}
                  </Button>
                  <Button asChild variant="gallery" size="wide">
                    <Link to="/commission">Start a commission</Link>
                  </Button>
                </div>
              </div>
              <div className="border border-border bg-card/40 p-8">
                <h2 className="text-2xl">Latest activity</h2>
                <ul className="mt-6 space-y-4 text-sm">
                  {conversations.slice(0, 3).map((conversation) => (
                    <li key={conversation.id} className="flex justify-between gap-4">
                      <span className="truncate">{conversation.subject}</span>
                      <span className="shrink-0 text-muted-foreground">
                        {messagePreview(conversation.messages.at(-1))}
                      </span>
                    </li>
                  ))}
                  {conversations.length === 0 && (
                    <li className="text-muted-foreground">Nothing yet — start a conversation.</li>
                  )}
                </ul>
              </div>
            </div>
            {commissionsSection}
          </div>
        )}

        {tab === "Messages" && (
          <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
            <div className="space-y-4">
              <Button variant="gold" size="wide" onClick={startThread} disabled={starting}>
                {starting ? "Opening…" : "New message"}
              </Button>
              <div className="max-h-[26rem] overflow-y-auto border border-border">
                {conversations.length === 0 && (
                  <p className="p-4 text-sm text-muted-foreground">No conversations yet.</p>
                )}
                {conversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    onClick={() => setActiveThread(conversation.id)}
                    className={cn(
                      "w-full border-b border-border px-4 py-4 text-left transition-colors last:border-0 hover:bg-foreground/5",
                      conversation.id === activeThread && "bg-foreground/5",
                    )}
                  >
                    <p className="truncate text-sm">{conversation.subject}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {messagePreview(conversation.messages.at(-1))}
                    </p>
                  </button>
                ))}
              </div>
            </div>
            {activeThread ? (
              <ChatThread
                key={activeThread}
                conversationId={activeThread}
                currentUserId={user.id}
                ownerUserId={user.id}
                heightClass="h-[26rem]"
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Open a conversation to start messaging.
              </p>
            )}
          </div>
        )}

        {tab === "Commissions" && commissionsSection}
        {tab === "Orders" && ordersSection}
        {tab === "Saved works" && savedSection}

        <div className="pb-10">
          <Button asChild variant="gallery" size="wide">
            <Link to="/gallery">Continue browsing</Link>
          </Button>
        </div>
      </div>
    </SiteShell>
  );
}