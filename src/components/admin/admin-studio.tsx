import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { siteContentQuery } from "@/lib/queries";

const KEYS = ["about_photo_url", "about_bio", "about_history"] as const;

export function AdminStudio() {
  const queryClient = useQueryClient();
  const { data: content } = useQuery(siteContentQuery);
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!content) return;
    setForm(Object.fromEntries(KEYS.map((k) => [k, content[k] ?? ""])));
  }, [content]);

  function set(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function upload(file: File) {
    setBusy(true);
    const path = `public/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
    const { error } = await supabase.storage.from("artwork-images").upload(path, file);
    if (error) {
      setBusy(false);
      return toast.error("Upload failed.");
    }
    const { data } = await supabase.storage
      .from("artwork-images")
      .createSignedUrl(path, 60 * 60 * 24 * 365);
    setBusy(false);
    if (data?.signedUrl) {
      set("about_photo_url", data.signedUrl);
      toast.success("Photo uploaded.");
    }
  }

  async function save() {
    setBusy(true);
    const rows = KEYS.map((key) => ({ key, value: form[key] ?? "", updated_at: new Date().toISOString() }));
    const { error } = await supabase.from("site_content").upsert(rows, { onConflict: "key" });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("About page updated.");
    queryClient.invalidateQueries({ queryKey: ["site_content"] });
  }

  return (
    <div className="max-w-3xl space-y-8">
      <div className="space-y-2">
        <Label htmlFor="owner-photo">Owner photo</Label>
        <Input
          id="owner-photo"
          type="file"
          accept="image/*"
          onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
        />
        <Input
          value={form.about_photo_url ?? ""}
          onChange={(e) => set("about_photo_url", e.target.value)}
          placeholder="or paste an image URL"
        />
        {form.about_photo_url && (
          <img
            src={form.about_photo_url}
            alt="Owner portrait preview"
            className="mt-3 h-40 w-32 object-cover"
          />
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="bio">Biography</Label>
        <Textarea
          id="bio"
          rows={8}
          value={form.about_bio ?? ""}
          onChange={(e) => set("about_bio", e.target.value)}
          placeholder="Write the studio biography. Leave a blank line between paragraphs."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="history">Selected history</Label>
        <Textarea
          id="history"
          rows={8}
          value={form.about_history ?? ""}
          onChange={(e) => set("about_history", e.target.value)}
          placeholder={"2026 | Solo exhibition, Harbour Rooms.\n2024 | Group show, Northern Light Biennale."}
        />
        <p className="text-xs text-muted-foreground">
          One entry per line, written as <code>year | description</code>.
        </p>
      </div>

      <Button variant="gold" onClick={save} disabled={busy}>
        {busy ? "Saving…" : "Save about page"}
      </Button>
    </div>
  );
}
