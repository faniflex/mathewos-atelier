import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { SiteShell } from "@/components/site/site-shell";
import { AdminArtworks } from "@/components/admin/admin-artworks";
import { AdminChat } from "@/components/admin/admin-chat";
import { AdminCommissions } from "@/components/admin/admin-commissions";
import { AdminJournal } from "@/components/admin/admin-journal";
import { AdminOrders } from "@/components/admin/admin-orders";
import { AdminPricing } from "@/components/admin/admin-pricing";
import { AdminStudio } from "@/components/admin/admin-studio";
import { Button } from "@/components/ui/button";
import { useIsAdmin, useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { artworksQuery, postsQuery } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Studio Desk — Admin" },
      { name: "description", content: "Manage artworks, commissions, orders and journal entries." },
      { property: "og:title", content: "Studio Desk — Admin" },
      { property: "og:description", content: "Private studio management." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const TABS = [
  "Messages",
  "Artworks",
  "Commissions",
  "Orders",
  "Journal",
  "Pricing",
  "About page",
] as const;

function AdminPage() {
  const { user, ready } = useSession();
  const { isAdmin, checking } = useIsAdmin();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Messages");
  const [claiming, setClaiming] = useState(false);

  useEffect(() => {
    if (ready && !user) navigate({ to: "/auth", search: { redirect: "/admin" }, replace: true });
  }, [ready, user, navigate]);

  const { data: artworks = [] } = useQuery({ ...artworksQuery, enabled: isAdmin });
  const { data: posts = [] } = useQuery({ ...postsQuery, enabled: isAdmin });

  const { data: commissions = [] } = useQuery({
    queryKey: ["admin-commissions"],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("commissions")
        .select("*, commission_progress(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: orders = [] } = useQuery({
    queryKey: ["admin-orders"],
    enabled: isAdmin,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, artworks(title)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function claim() {
    setClaiming(true);
    const { data, error } = await supabase.rpc("claim_first_admin");
    setClaiming(false);
    if (error || !data) {
      toast.error(error?.message || "The studio desk already has an owner.");
      return;
    }
    toast.success("You now own the studio desk.");
    queryClient.invalidateQueries({ queryKey: ["is-admin"] });
  }

  if (!user || checking) {
    return (
      <SiteShell>
        <p className="mx-auto max-w-[1500px] px-6 pt-48 text-sm text-muted-foreground md:px-12">
          Checking credentials…
        </p>
      </SiteShell>
    );
  }

  if (!isAdmin) {
    return (
      <SiteShell>
        <div className="mx-auto max-w-xl px-6 pt-48 pb-32">
          <h1 className="text-4xl">Studio desk</h1>
          <p className="mt-4 text-muted-foreground">
            This area is for the artist. If this is a brand-new studio, you can claim ownership as
            the first registered account.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="gold" size="wide" onClick={claim} disabled={claiming}>
              {claiming ? "Claiming…" : "Claim the studio desk"}
            </Button>
            <Button asChild variant="ghost" size="wide">
              <Link to="/">Back to the site</Link>
            </Button>
          </div>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <div className="mx-auto max-w-[1500px] px-6 pt-36 md:px-12">
        <p className="text-[0.66rem] tracking-[0.34em] text-accent uppercase">Studio desk</p>
        <h1 className="mt-4 text-4xl md:text-5xl">Manage the studio</h1>

        <div className="mt-10 grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
          {[
            { label: "Works", value: artworks.length },
            { label: "Open commissions", value: commissions.filter((c) => c.status !== "delivered" && c.status !== "cancelled").length },
            { label: "Orders", value: orders.length },
            { label: "Journal entries", value: posts.length },
          ].map((stat) => (
            <div key={stat.label} className="bg-background p-6">
              <p className="font-display text-3xl">{stat.value}</p>
              <p className="mt-1 text-[0.6rem] tracking-[0.24em] text-muted-foreground uppercase">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-b border-border pb-4">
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

        <div className="py-12">
          {tab === "Messages" && user && <AdminChat adminId={user.id} />}
          {tab === "Artworks" && <AdminArtworks artworks={artworks} />}
          {tab === "Commissions" && <AdminCommissions commissions={commissions} />}
          {tab === "Orders" && <AdminOrders orders={orders} />}
          {tab === "Journal" && <AdminJournal posts={posts} />}
          {tab === "Pricing" && <AdminPricing />}
          {tab === "About page" && <AdminStudio />}
        </div>
      </div>
    </SiteShell>
  );
}