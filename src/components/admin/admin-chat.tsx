import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { ChatThread } from "@/components/chat/chat-thread";
import { supabase } from "@/integrations/supabase/client";
import { messagePreview, type ChatMessage, type Conversation } from "@/lib/chat";
import { formatDate } from "@/lib/studio";
import { cn } from "@/lib/utils";

type Row = Conversation & { messages: ChatMessage[]; email: string | null };

export function AdminChat({ adminId }: { adminId: string }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const { data: rows = [] } = useQuery({
    queryKey: ["admin-conversations"],
    queryFn: async (): Promise<Row[]> => {
      const { data, error } = await supabase
        .from("conversations")
        .select("*, messages(*)")
        .order("last_message_at", { ascending: false });
      if (error) throw error;
      const list = data ?? [];
      const ids = [...new Set(list.map((row) => row.user_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, email, full_name")
        .in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
      const byId = new Map((profiles ?? []).map((p) => [p.id, p.email ?? p.full_name]));
      return list.map((row) => ({
        ...row,
        messages: (row.messages ?? []).sort((a, b) => a.created_at.localeCompare(b.created_at)),
        email: byId.get(row.user_id) ?? null,
      })) as Row[];
    },
  });

  useEffect(() => {
    if (!activeId && rows.length) setActiveId(rows[0].id);
  }, [rows, activeId]);

  const active = rows.find((row) => row.id === activeId) ?? null;

  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">No conversations yet.</p>;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[20rem_1fr]">
      <div className="max-h-[32rem] overflow-y-auto border border-border">
        {rows.map((row) => {
          const last = row.messages.at(-1);
          return (
            <button
              key={row.id}
              onClick={() => setActiveId(row.id)}
              className={cn(
                "w-full border-b border-border px-4 py-4 text-left transition-colors last:border-0 hover:bg-foreground/5",
                row.id === activeId && "bg-foreground/5",
              )}
            >
              <p className="truncate text-sm">{row.subject}</p>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {row.email ?? "Customer"}
              </p>
              <p className="mt-2 truncate text-xs text-muted-foreground/80">
                {messagePreview(last)}
              </p>
              <p className="mt-1 text-[0.56rem] tracking-[0.2em] text-muted-foreground/60 uppercase">
                {formatDate(row.last_message_at)}
              </p>
            </button>
          );
        })}
      </div>

      {active && (
        <div className="space-y-4">
          <div>
            <h3 className="text-xl">{active.subject}</h3>
            <p className="text-xs text-muted-foreground">{active.email ?? "Customer"}</p>
          </div>
          <ChatThread
            key={active.id}
            conversationId={active.id}
            currentUserId={adminId}
            ownerUserId={active.user_id}
            asAdmin
            heightClass="h-[26rem]"
          />
        </div>
      )}
    </div>
  );
}