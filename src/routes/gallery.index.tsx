import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { ArtworkCard } from "@/components/site/artwork-card";
import { PageHeading, SiteShell } from "@/components/site/site-shell";
import { artworksQuery } from "@/lib/queries";
import { CATEGORIES, MEDIUMS } from "@/lib/studio";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/gallery/")({
  head: () => ({
    meta: [
      { title: "Gallery — Original Paintings by Mathewos Atelier" },
      {
        name: "description",
        content:
          "Browse original oil, acrylic and mixed-media paintings. Filter by subject, medium and availability.",
      },
      { property: "og:title", content: "Gallery — Original Paintings" },
      {
        property: "og:description",
        content: "Original oil, acrylic and mixed-media paintings available to acquire.",
      },
    ],
  }),
  component: GalleryPage,
});

type Filter = { key: string; label: string };

function FilterRow({
  options,
  value,
  onChange,
}: {
  options: Filter[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-x-7 gap-y-3">
      {options.map((option) => (
        <button
          key={option.key}
          onClick={() => onChange(option.key)}
          className={cn(
            "text-[0.68rem] tracking-[0.24em] uppercase transition-colors",
            value === option.key
              ? "text-accent"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function GalleryPage() {
  const { data: artworks = [], isLoading } = useQuery(artworksQuery);
  const [category, setCategory] = useState("all");
  const [medium, setMedium] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [sort, setSort] = useState("curated");

  const visible = useMemo(() => {
    let list = artworks.filter((a) => a.visibility === "public");
    if (category !== "all") list = list.filter((a) => a.category === category);
    if (medium !== "all") list = list.filter((a) => a.medium === medium);
    if (availability !== "all") list = list.filter((a) => a.status === availability);

    const sorted = [...list];
    if (sort === "newest") sorted.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    if (sort === "price-asc") sorted.sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    if (sort === "price-desc") sorted.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    return sorted;
  }, [artworks, category, medium, availability, sort]);

  return (
    <SiteShell>
      <PageHeading
        eyebrow="The collection"
        title="Every canvas, one of one."
        lede="Works are released as they leave the studio. Sold pieces remain here as a record of the practice."
      />

      <div className="mx-auto max-w-[1500px] px-6 md:px-12">
        <div className="hairline flex flex-col gap-6 py-8">
          <FilterRow
            value={category}
            onChange={setCategory}
            options={[
              { key: "all", label: "All subjects" },
              ...CATEGORIES.map((c) => ({ key: c, label: c })),
            ]}
          />
          <FilterRow
            value={medium}
            onChange={setMedium}
            options={[
              { key: "all", label: "All media" },
              ...MEDIUMS.map((m) => ({ key: m, label: m })),
            ]}
          />
          <div className="flex flex-wrap items-center justify-between gap-6">
            <FilterRow
              value={availability}
              onChange={setAvailability}
              options={[
                { key: "all", label: "Any status" },
                { key: "available", label: "Available" },
                { key: "reserved", label: "Reserved" },
                { key: "sold", label: "Sold" },
              ]}
            />
            <FilterRow
              value={sort}
              onChange={setSort}
              options={[
                { key: "curated", label: "Curated" },
                { key: "newest", label: "Newest" },
                { key: "price-asc", label: "Price ↑" },
                { key: "price-desc", label: "Price ↓" },
              ]}
            />
          </div>
        </div>

        {isLoading ? (
          <p className="py-24 text-sm text-muted-foreground">Hanging the works…</p>
        ) : visible.length === 0 ? (
          <p className="py-24 text-sm text-muted-foreground">
            Nothing matches that combination — try widening the filters.
          </p>
        ) : (
          <div className="mt-16 grid gap-x-10 gap-y-20 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((artwork, i) => (
              <ArtworkCard key={artwork.id} artwork={artwork} delay={(i % 3) * 70} />
            ))}
          </div>
        )}
      </div>
    </SiteShell>
  );
}