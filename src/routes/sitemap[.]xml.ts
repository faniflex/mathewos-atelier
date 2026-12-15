import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

// Uses VITE_SITE_URL / SITE_URL when configured, or falls back to request origin.
const CONFIGURED_BASE_URL = process.env.VITE_SITE_URL || process.env.SITE_URL || "";

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = CONFIGURED_BASE_URL || new URL(request.url).origin;
        const { createClient } = await import("@supabase/supabase-js");
        const url =
          process.env.SUPABASE_URL ||
          process.env.VITE_SUPABASE_URL ||
          import.meta.env.VITE_SUPABASE_URL;
        const key =
          process.env.SUPABASE_PUBLISHABLE_KEY ||
          process.env.SUPABASE_ANON_KEY ||
          process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
          process.env.VITE_SUPABASE_ANON_KEY ||
          import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
          import.meta.env.VITE_SUPABASE_ANON_KEY;
        if (!url || !key) {
          throw new Error("Missing Supabase environment variables for sitemap generation.");
        }
        const supabasePublic = createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: {
            fetch: (input, init) => {
              const h = new Headers(init?.headers);
              if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
                h.delete("Authorization");
              h.set("apikey", key);
              return fetch(input, { ...init, headers: h });
            },
          },
        });

        const [{ data: artworks }, { data: posts }] = await Promise.all([
          supabasePublic.from("artworks").select("slug").eq("visibility", "public"),
          supabasePublic.from("blog_posts").select("slug").eq("published", true),
        ]);

        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0" },
          { path: "/gallery", changefreq: "weekly", priority: "0.9" },
          { path: "/commission", changefreq: "monthly", priority: "0.8" },
          { path: "/about", changefreq: "monthly", priority: "0.6" },
          { path: "/journal", changefreq: "weekly", priority: "0.6" },
          ...(artworks ?? []).map((a) => ({
            path: `/gallery/${a.slug}`,
            changefreq: "monthly" as const,
            priority: "0.7",
          })),
          ...(posts ?? []).map((p) => ({
            path: `/journal/${p.slug}`,
            changefreq: "monthly" as const,
            priority: "0.5",
          })),
        ];

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${origin}${e.path}</loc>`,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});