import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Artwork } from "@/lib/queries";
import {
  ARTWORK_STATUSES,
  CATEGORIES,
  MEDIUMS,
  VISIBILITIES,
  label,
  money,
  slugify,
} from "@/lib/studio";

const EMPTY = {
  title: "",
  description: "",
  category: CATEGORIES[0] as string,
  medium: MEDIUMS[0] as string,
  year: String(new Date().getFullYear()),
  width_cm: "",
  height_cm: "",
  price: "",
  status: "available",
  visibility: "public",
  image_url: "",
  featured: false,
};

function Select({
  id,
  value,
  onChange,
  options,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-xs border border-input bg-background px-3 text-sm"
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {label(option)}
        </option>
      ))}
    </select>
  );
}

export function AdminArtworks({ artworks }: { artworks: Artwork[] }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ ...EMPTY });
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function edit(artwork: Artwork) {
    setEditing(artwork.id);
    setForm({
      title: artwork.title,
      description: artwork.description ?? "",
      category: artwork.category,
      medium: artwork.medium,
      year: artwork.year ? String(artwork.year) : "",
      width_cm: artwork.width_cm ? String(artwork.width_cm) : "",
      height_cm: artwork.height_cm ? String(artwork.height_cm) : "",
      price: artwork.price != null ? String(artwork.price) : "",
      status: artwork.status,
      visibility: artwork.visibility,
      image_url: artwork.image_url ?? "",
      featured: artwork.featured,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function upload(file: File) {
    setBusy(true);
    const path = `public/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
    const { error } = await supabase.storage.from("artwork-images").upload(path, file);
    if (error) {
      setBusy(false);
      toast.error("Upload failed.");
      return;
    }
    const { data } = await supabase.storage
      .from("artwork-images")
      .createSignedUrl(path, 60 * 60 * 24 * 365);
    setBusy(false);
    if (data?.signedUrl) {
      set("image_url", data.signedUrl);
      toast.success("Image uploaded.");
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (form.title.trim().length < 2) return toast.error("Give the work a title.");

    const payload = {
      title: form.title.trim(),
      slug: slugify(form.title),
      description: form.description.trim() || null,
      category: form.category,
      medium: form.medium,
      year: form.year ? Number(form.year) : null,
      width_cm: form.width_cm ? Number(form.width_cm) : null,
      height_cm: form.height_cm ? Number(form.height_cm) : null,
      price: form.price ? Number(form.price) : null,
      status: form.status,
      visibility: form.visibility,
      image_url: form.image_url || null,
      featured: form.featured,
    };

    setBusy(true);
    const { error } = editing
      ? await supabase.from("artworks").update(payload).eq("id", editing)
      : await supabase.from("artworks").insert(payload);
    setBusy(false);

    if (error) return toast.error(error.message);
    toast.success(editing ? "Work updated." : "Work added.");
    setForm({ ...EMPTY });
    setEditing(null);
    queryClient.invalidateQueries({ queryKey: ["artworks"] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("artworks").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Work removed.");
    queryClient.invalidateQueries({ queryKey: ["artworks"] });
  }

  return (
    <div className="grid gap-16 lg:grid-cols-[26rem_1fr]">
      <form onSubmit={save} className="space-y-5 border border-border bg-card/40 p-7">
        <h2 className="text-xl">{editing ? "Edit work" : "Add a work"}</h2>

        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={form.title} onChange={(e) => set("title", e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="category">Subject</Label>
            <Select id="category" value={form.category} onChange={(v) => set("category", v)} options={CATEGORIES} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="medium">Medium</Label>
            <Select id="medium" value={form.medium} onChange={(v) => set("medium", v)} options={MEDIUMS} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="year">Year</Label>
            <Input id="year" value={form.year} onChange={(e) => set("year", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="w">Width cm</Label>
            <Input id="w" value={form.width_cm} onChange={(e) => set("width_cm", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="h">Height cm</Label>
            <Input id="h" value={form.height_cm} onChange={(e) => set("height_cm", e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="price">Price</Label>
            <Input id="price" value={form.price} onChange={(e) => set("price", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select id="status" value={form.status} onChange={(v) => set("status", v)} options={ARTWORK_STATUSES} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="visibility">Visibility</Label>
          <Select
            id="visibility"
            value={form.visibility}
            onChange={(v) => set("visibility", v)}
            options={VISIBILITIES}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="desc">Description</Label>
          <Textarea
            id="desc"
            rows={4}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="file">Image</Label>
          <Input
            id="file"
            type="file"
            accept="image/*"
            onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
          />
          <Input
            value={form.image_url}
            onChange={(e) => set("image_url", e.target.value)}
            placeholder="or paste an image URL"
          />
        </div>

        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={form.featured}
            onChange={(e) => set("featured", e.target.checked)}
          />
          Feature on the home page
        </label>

        <div className="flex gap-3">
          <Button type="submit" variant="gold" disabled={busy}>
            {busy ? "Saving…" : editing ? "Save changes" : "Add work"}
          </Button>
          {editing && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setEditing(null);
                setForm({ ...EMPTY });
              }}
            >
              Cancel
            </Button>
          )}
        </div>
      </form>

      <div className="border-t border-border">
        {artworks.map((artwork) => (
          <div
            key={artwork.id}
            className="flex items-center gap-5 border-b border-border py-4"
          >
            <img
              src={artwork.image_url ?? "/art/art-1.jpg"}
              alt=""
              className="size-16 shrink-0 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate">{artwork.title}</p>
              <p className="text-xs text-muted-foreground">
                {artwork.medium} · {label(artwork.status)} · {label(artwork.visibility)} ·{" "}
                {money(artwork.price, artwork.currency)} · {artwork.view_count} views
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => edit(artwork)}>
              Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={() => remove(artwork.id)}>
              Delete
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}