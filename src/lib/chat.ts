import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Conversation = Tables<"conversations">;
export type ChatMessage = Tables<"messages">;

export const STUDIO_PHONE = "+251936580426";
export const STUDIO_PHONE_PRETTY = "+251 936 580 426";

export const CHAT_BUCKET = "chat-attachments";

export const EMOJIS = [
  "😀","😂","🥲","😍","😎","🤝","🙏","👍","👏","🔥","✨","🎨","🖼️","🖌️","🧡","❤️","💛","💙","🙌","🤔","😅","😮","🥳","💯","📸","📍","🕒","✅","💰","📦",
];

/** Finds or creates the private thread between a customer and the studio. */
export async function ensureConversation(input: {
  userId: string;
  subject: string;
  contextType: "general" | "commission" | "order";
  commissionId?: string | null;
  orderId?: string | null;
}) {
  let existing = supabase
    .from("conversations")
    .select("*")
    .eq("user_id", input.userId)
    .eq("context_type", input.contextType)
    .limit(1);

  if (input.commissionId) existing = existing.eq("commission_id", input.commissionId);
  if (input.orderId) existing = existing.eq("order_id", input.orderId);

  const { data: found } = await existing.maybeSingle();
  if (found) return found as Conversation;

  const { data, error } = await supabase
    .from("conversations")
    .insert({
      user_id: input.userId,
      subject: input.subject,
      context_type: input.contextType,
      commission_id: input.commissionId ?? null,
      order_id: input.orderId ?? null,
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Conversation;
}

export async function sendChatMessage(input: {
  conversationId: string;
  senderId: string;
  fromAdmin: boolean;
  kind: "text" | "file" | "image" | "voice" | "location";
  body?: string | null;
  attachment?: {
    path: string;
    name: string;
    mime: string;
    size: number;
  } | null;
  latitude?: number | null;
  longitude?: number | null;
}) {
  const { error } = await supabase.from("messages").insert({
    conversation_id: input.conversationId,
    sender_id: input.senderId,
    from_admin: input.fromAdmin,
    kind: input.kind,
    body: input.body ?? null,
    attachment_path: input.attachment?.path ?? null,
    attachment_name: input.attachment?.name ?? null,
    attachment_mime: input.attachment?.mime ?? null,
    attachment_size: input.attachment?.size ?? null,
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
  });
  if (error) throw error;
  await supabase
    .from("conversations")
    .update({ last_message_at: new Date().toISOString() })
    .eq("id", input.conversationId);
}

export async function uploadChatFile(userId: string, file: File | Blob, name: string) {
  const safe = name.replace(/[^\w.-]/g, "_");
  const path = `${userId}/${crypto.randomUUID()}-${safe}`;
  const { error } = await supabase.storage.from(CHAT_BUCKET).upload(path, file, {
    contentType: file.type || "application/octet-stream",
  });
  if (error) throw error;
  return { path, name: safe, mime: file.type || "application/octet-stream", size: file.size };
}

export async function chatFileUrl(path: string) {
  const { data } = await supabase.storage.from(CHAT_BUCKET).createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

export function messagePreview(message: ChatMessage | undefined) {
  if (!message) return "No messages yet";
  switch (message.kind) {
    case "image":
      return "📸 Photo";
    case "voice":
      return "🎤 Voice note";
    case "file":
      return `📎 ${message.attachment_name ?? "File"}`;
    case "location":
      return "📍 Location";
    default:
      return message.body ?? "";
  }
}

export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function formatBytes(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}