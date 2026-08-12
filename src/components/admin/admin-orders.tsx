import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { ORDER_STATUSES, formatDate, label, money } from "@/lib/studio";

type OrderRow = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  created_at: string;
  customer_email: string | null;
  artworks: { title: string } | null;
};

export function AdminOrders({ orders }: { orders: OrderRow[] }) {
  const queryClient = useQueryClient();

  async function update(id: string, status: string) {
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Order updated.");
    queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
  }

  if (orders.length === 0) {
    return <p className="text-sm text-muted-foreground">No orders yet.</p>;
  }

  return (
    <div className="border-t border-border">
      {orders.map((order) => (
        <div
          key={order.id}
          className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-5"
        >
          <div>
            <p>{order.artworks?.title ?? "Artwork"}</p>
            <p className="text-xs text-muted-foreground">
              {order.customer_email ?? "—"} · {formatDate(order.created_at)}
            </p>
          </div>
          <span className="text-sm text-muted-foreground">
            {money(Number(order.amount), order.currency)}
          </span>
          <select
            value={order.status}
            onChange={(e) => update(order.id, e.target.value)}
            className="h-9 rounded-xs border border-input bg-background px-3 text-sm"
          >
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {label(status)}
              </option>
            ))}
          </select>
        </div>
      ))}
    </div>
  );
}