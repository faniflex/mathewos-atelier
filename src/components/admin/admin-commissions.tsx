import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { COMMISSION_STAGES, formatDate, label, money } from "@/lib/studio";

type CommissionRow = {
  id: string;
  subject: string;
  description: string | null;
  palette: string | null;
  size_preference: string | null;
  order_type: string | null;
  painting_type: string | null;
  status: string;
  quote_amount: number | null;
  quote_notes: string | null;
  created_at: string;
  commission_progress: { id: string; stage: string; note: string | null; created_at: string }[];
};

export function AdminCommissions({ commissions }: { commissions: CommissionRow[] }) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<Record<string, string>>({});

  function refresh() {
    queryClient.invalidateQueries({ queryKey: ["admin-commissions"] });
  }

  async function setStage(id: string, stage: string) {
    const { error } = await supabase.from("commissions").update({ status: stage }).eq("id", id);
    if (error) return toast.error(error.message);
    await supabase.from("commission_progress").insert({ commission_id: id, stage });
    toast.success("Stage updated.");
    refresh();
  }

  async function saveQuote(id: string) {
    const amount = Number(quote[id]);
    if (!amount || amount <= 0) return toast.error("Enter a quote amount.");
    const { error } = await supabase
      .from("commissions")
      .update({ quote_amount: amount, status: "quoted" })
      .eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Quote sent.");
    setQuote((prev) => ({ ...prev, [id]: "" }));
    refresh();
  }

  async function addNote(id: string, stage: string) {
    const text = (note[id] ?? "").trim();
    if (!text) return;
    const { error } = await supabase
      .from("commission_progress")
      .insert({ commission_id: id, stage, note: text });
    if (error) return toast.error(error.message);
    setNote((prev) => ({ ...prev, [id]: "" }));
    toast.success("Update posted to the client.");
    refresh();
  }

  if (commissions.length === 0) {
    return <p className="text-sm text-muted-foreground">No commission enquiries yet.</p>;
  }

  return (
    <div className="space-y-8">
      {commissions.map((c) => (
        <div key={c.id} className="border border-border bg-card/40 p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h3 className="text-xl">{c.subject}</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Enquiry · {formatDate(c.created_at)}
              </p>
            </div>
            <select
              value={c.status}
              onChange={(e) => setStage(c.id, e.target.value)}
              className="h-9 rounded-xs border border-input bg-background px-3 text-sm"
            >
              {COMMISSION_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {label(stage)}
                </option>
              ))}
            </select>
          </div>

          {c.description && <p className="mt-5 text-sm text-muted-foreground">{c.description}</p>}
          <p className="mt-3 text-xs text-muted-foreground">
            Type: {c.order_type ?? "—"}
            {c.painting_type ? ` (${c.painting_type})` : ""} · Size: {c.size_preference ?? "—"} ·
            Palette: {c.palette ?? "—"}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Input
              className="max-w-40"
              placeholder="Quote amount (ETB)"
              value={quote[c.id] ?? ""}
              onChange={(e) => setQuote((prev) => ({ ...prev, [c.id]: e.target.value }))}
            />
            <Button variant="gallery" size="sm" onClick={() => saveQuote(c.id)}>
              Send quote
            </Button>
            {c.quote_amount != null && (
              <span className="text-xs text-muted-foreground">
                Current: {money(Number(c.quote_amount))}
              </span>
            )}
          </div>

          <div className="mt-6 space-y-3">
            <Textarea
              rows={2}
              placeholder="Post a progress note for the client…"
              value={note[c.id] ?? ""}
              onChange={(e) => setNote((prev) => ({ ...prev, [c.id]: e.target.value }))}
            />
            <Button variant="gallery" size="sm" onClick={() => addNote(c.id, c.status)}>
              Post update
            </Button>
          </div>

          {c.commission_progress?.length > 0 && (
            <ul className="mt-6 space-y-2 border-t border-border pt-5 text-xs text-muted-foreground">
              {c.commission_progress
                .slice()
                .sort((a, b) => b.created_at.localeCompare(a.created_at))
                .map((p) => (
                  <li key={p.id}>
                    <span className="tracking-[0.2em] uppercase">{label(p.stage)}</span>
                    {p.note ? ` — ${p.note}` : ""} · {formatDate(p.created_at)}
                  </li>
                ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}