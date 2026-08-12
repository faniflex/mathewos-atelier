import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Artwork = Tables<"artworks">;
export type BlogPost = Tables<"blog_posts">;
export type Commission = Tables<"commissions">;
export type Order = Tables<"orders">;
export type Profile = Tables<"profiles">;
export type CommissionProgress = Tables<"commission_progress">;

export const artworksQuery = queryOptions({
  queryKey: ["artworks"],
  queryFn: async (): Promise<Artwork[]> => {
    const { data, error } = await supabase
      .from("artworks")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data ?? [];
  },
});

export function artworkQuery(slug: string) {
  return queryOptions({
    queryKey: ["artwork", slug],
    queryFn: async (): Promise<Artwork | null> => {
      const { data, error } = await supabase
        .from("artworks")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export const postsQuery = queryOptions({
  queryKey: ["blog_posts"],
  queryFn: async (): Promise<BlogPost[]> => {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .order("published_at", { ascending: false, nullsFirst: false });
    if (error) throw error;
    return data ?? [];
  },
});

export function postQuery(slug: string) {
  return queryOptions({
    queryKey: ["blog_post", slug],
    queryFn: async (): Promise<BlogPost | null> => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export const siteContentQuery = queryOptions({
  queryKey: ["site_content"],
  queryFn: async (): Promise<Record<string, string>> => {
    const { data, error } = await supabase.from("site_content").select("*");
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((row) => [row.key, row.value ?? ""]));
  },
});
export const pricingQuery = queryOptions({
  queryKey: ["pricing_rates"],
  queryFn: async (): Promise<Record<string, number>> => {
    const { data, error } = await supabase.from("pricing_rates").select("*");
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((row) => [row.key, Number(row.amount)]));
  },
});
