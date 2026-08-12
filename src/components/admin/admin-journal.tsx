import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { BlogPost } from "@/lib/queries";
import { formatDate, slugify } from "@/lib/studio";

const EMPTY = { title: "", excerpt: "", body: "", published: true };

export function AdminJournal({ posts }: { posts: BlogPost[] }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ ...EMPTY });
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (form.title.trim().length < 3) return toast.error("Give the entry a title.");

    const payload = {
      title: form.title.trim(),
      slug: slugify(form.title),
      excerpt: form.excerpt.trim() || null,
      body: form.body.trim() || null,
      published: form.published,
      published_at: form.published ? new Date().toISOString() : null,
    };

    setBusy(true);
    const { error } = editing
      ? await supabase.from("blog_posts").update(payload).eq("id", editing)
      : await supabase.from("blog_posts").insert(payload);
    setBusy(false);

    if (error) return toast.error(error.message);
    toast.success(editing ? "Entry updated." : "Entry published.");
    setForm({ ...EMPTY });
    setEditing(null);
    queryClient.invalidateQueries({ queryKey: ["blog_posts"] });
  }

  async function remove(id: string) {
    const { error } = await supabase.from("blog_posts").delete().eq("id", id);
    if (error) return toast.error(error.message);
    queryClient.invalidateQueries({ queryKey: ["blog_posts"] });
  }

  return (
    <div className="grid gap-16 lg:grid-cols-[26rem_1fr]">
      <form onSubmit={save} className="space-y-5 border border-border bg-card/40 p-7">
        <h2 className="text-xl">{editing ? "Edit entry" : "New entry"}</h2>
        <div className="space-y-2">
          <Label htmlFor="ptitle">Title</Label>
          <Input
            id="ptitle"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pexcerpt">Excerpt</Label>
          <Textarea
            id="pexcerpt"
            rows={2}
            value={form.excerpt}
            onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="pbody">Body</Label>
          <Textarea
            id="pbody"
            rows={10}
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
          />
        </div>
        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={form.published}
            onChange={(e) => setForm({ ...form, published: e.target.checked })}
          />
          Published
        </label>
        <div className="flex gap-3">
          <Button type="submit" variant="gold" disabled={busy}>
            {busy ? "Saving…" : editing ? "Save changes" : "Publish"}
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
        {posts.map((post) => (
          <div key={post.id} className="flex items-center gap-4 border-b border-border py-4">
            <div className="min-w-0 flex-1">
              <p className="truncate">{post.title}</p>
              <p className="text-xs text-muted-foreground">
                {post.published ? formatDate(post.published_at) : "Draft"}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(post.id);
                setForm({
                  title: post.title,
                  excerpt: post.excerpt ?? "",
                  body: post.body ?? "",
                  published: post.published,
                });
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              Edit
            </Button>
            <Button variant="ghost" size="sm" onClick={() => remove(post.id)}>
              Delete
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}