import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { pricingQuery } from "@/lib/queries";
import { SHEET_RATES, SQM_RATES, money } from "@/lib/studio";

const ALL = [...SQM_RATES, ...SHEET_RATES];

export function AdminPricing() {
  const queryClient = useQueryClient();
  const { data: rates } = useQuery(pricingQuery);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!rates) return;
    setValues(Object.fromEntries(ALL.map((r) => [r.key, String(rates[r.key] ?? 0)])));
  }, [rates]);

  async function save() {
    setBusy(true);
    const rows = ALL.map((r) => ({ key: r.key, amount: Number(values[r.key] || 0), updated_at: new Date().toISOString() }));
    const { error } = await supabase.from("pricing_rates").upsert(rows, { onConflict: "key" });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Pricing updated.");
    queryClient.invalidateQueries({ queryKey: ["pricing_rates"] });
  }

  function field(key: string, labelText: string) {
    return (
      <div key={key} className="space-y-2">
        <Label htmlFor={key}>{labelText}</Label>
        <Input
          id={key}
          inputMode="decimal"
          value={values[key] ?? ""}
          onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))}
          placeholder="0"
        />
        <p className="text-xs text-muted-foreground">{money(Number(values[key] || 0))}</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-12">
      <div>
        <h2 className="text-xl">Painting — price per square metre (ETB)</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Used for sizes typed as width × height, e.g. 120*90 cm.
        </p>
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          {SQM_RATES.map((r) => field(r.key, r.label))}
        </div>
      </div>

      <div>
        <h2 className="text-xl">Drawing — fixed price per size (ETB)</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-4">
          {SHEET_RATES.filter((r) => r.group === "Drawing").map((r) => field(r.key, r.size))}
        </div>
      </div>

      <div>
        <h2 className="text-xl">Watercolour — fixed price per size (ETB)</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-4">
          {SHEET_RATES.filter((r) => r.group === "Watercolour").map((r) => field(r.key, r.size))}
        </div>
      </div>

      <Button variant="gold" onClick={save} disabled={busy}>
        {busy ? "Saving…" : "Save pricing"}
      </Button>
    </div>
  );
}
