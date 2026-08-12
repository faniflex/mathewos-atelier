import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Mic, MapPin, Paperclip, Send, Smile, Square, ImageIcon } from "lucide-react";
import { toast } from "sonner";

import { ChatAttachment } from "@/components/chat/chat-attachment";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  EMOJIS,
  formatTime,
  sendChatMessage,
  uploadChatFile,
  type ChatMessage,
} from "@/lib/chat";
import { formatDate } from "@/lib/studio";
import { cn } from "@/lib/utils";

type Props = {
  conversationId: string;
  currentUserId: string;
  asAdmin?: boolean;
  ownerUserId: string;
  className?: string;
  heightClass?: string;
};

export function ChatThread({
  conversationId,
  currentUserId,
  asAdmin = false,
  ownerUserId,
  className,
  heightClass = "h-[26rem]",
}: Props) {
  const queryClient = useQueryClient();
  const scroller = useRef<HTMLDivElement | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const imageInput = useRef<HTMLInputElement | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);

  const { data: messages = [] } = useQuery({
    queryKey: ["chat-messages", conversationId],
    queryFn: async (): Promise<ChatMessage[]> => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["chat-messages", conversationId] });
          queryClient.invalidateQueries({ queryKey: ["chat-conversations"] });
          queryClient.invalidateQueries({ queryKey: ["admin-conversations"] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, queryClient]);

  useEffect(() => {
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length]);

  const grouped = useMemo(() => {
    const map = new Map<string, ChatMessage[]>();
    for (const message of messages) {
      const day = message.created_at.slice(0, 10);
      map.set(day, [...(map.get(day) ?? []), message]);
    }
    return [...map.entries()];
  }, [messages]);

  async function push(payload: Parameters<typeof sendChatMessage>[0]) {
    try {
      await sendChatMessage(payload);
      queryClient.invalidateQueries({ queryKey: ["chat-messages", conversationId] });
      queryClient.invalidateQueries({ queryKey: ["chat-conversations"] });
      queryClient.invalidateQueries({ queryKey: ["admin-conversations"] });
    } catch {
      toast.error("The message didn't send. Please try again.");
    }
  }

  const base = { conversationId, senderId: currentUserId, fromAdmin: asAdmin };
  const uploadOwner = asAdmin ? currentUserId : ownerUserId;

  async function submitText(event: React.FormEvent) {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    setText("");
    setShowEmoji(false);
    await push({ ...base, kind: "text", body: value });
  }

  async function handleFiles(files: FileList | null, kind: "file" | "image") {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files).slice(0, 5)) {
        if (file.size > 25 * 1024 * 1024) {
          toast.error(`${file.name} is larger than 25 MB.`);
          continue;
        }
        const attachment = await uploadChatFile(uploadOwner, file, file.name);
        await push({ ...base, kind, attachment });
      }
    } catch {
      toast.error("Upload failed. Please try again.");
    }
    setBusy(false);
  }

  function shareLocation() {
    if (!navigator.geolocation) {
      toast.error("Location isn't available on this device.");
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        await push({
          ...base,
          kind: "location",
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setBusy(false);
      },
      () => {
        toast.error("Location permission was declined.");
        setBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function toggleRecording() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (event) => {
        if (event.data.size) chunks.current.push(event.data);
      };
      mr.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        const blob = new Blob(chunks.current, { type: mr.mimeType || "audio/webm" });
        if (blob.size < 1200) return;
        setBusy(true);
        try {
          const attachment = await uploadChatFile(uploadOwner, blob, "voice-note.webm");
          await push({ ...base, kind: "voice", attachment });
        } catch {
          toast.error("The voice note didn't upload.");
        }
        setBusy(false);
      };
      recorder.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      toast.error("Microphone permission is needed for voice notes.");
    }
  }

  return (
    <div className={cn("flex flex-col border border-border bg-card/40", className)}>
      <div ref={scroller} className={cn("flex-1 space-y-6 overflow-y-auto p-5", heightClass)}>
        {messages.length === 0 && (
          <p className="pt-10 text-center text-sm text-muted-foreground">
            No messages yet — say hello and the studio will reply here.
          </p>
        )}
        {grouped.map(([day, items]) => (
          <div key={day} className="space-y-3">
            <p className="text-center text-[0.58rem] tracking-[0.24em] text-muted-foreground/70 uppercase">
              {formatDate(day)}
            </p>
            {items.map((message) => {
              const mine = message.sender_id === currentUserId;
              return (
                <div key={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[80%] space-y-2", mine ? "items-end" : "items-start")}>
                    <div
                      className={cn(
                        "space-y-2 px-4 py-3 text-sm leading-relaxed",
                        mine
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-background text-foreground",
                      )}
                    >
                      {message.kind !== "text" && <ChatAttachment message={message} />}
                      {message.body && <p className="whitespace-pre-wrap">{message.body}</p>}
                    </div>
                    <p
                      className={cn(
                        "text-[0.56rem] tracking-[0.2em] text-muted-foreground uppercase",
                        mine ? "text-right" : "text-left",
                      )}
                    >
                      {message.from_admin ? "Studio" : "You"} · {formatTime(message.created_at)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {showEmoji && (
        <div className="grid grid-cols-10 gap-1 border-t border-border bg-background/60 p-3">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => setText((prev) => prev + emoji)}
              className="rounded-xs p-1 text-lg hover:bg-foreground/10"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={submitText} className="flex items-end gap-2 border-t border-border p-3">
        <div className="flex items-center gap-1">
          <IconButton label="Add emoji" onClick={() => setShowEmoji((v) => !v)} active={showEmoji}>
            <Smile className="size-4" />
          </IconButton>
          <IconButton label="Attach a file" onClick={() => fileInput.current?.click()}>
            <Paperclip className="size-4" />
          </IconButton>
          <IconButton label="Send a photo" onClick={() => imageInput.current?.click()}>
            <ImageIcon className="size-4" />
          </IconButton>
          <IconButton label="Share your location" onClick={shareLocation}>
            <MapPin className="size-4" />
          </IconButton>
          <IconButton
            label={recording ? "Stop recording" : "Record a voice note"}
            onClick={toggleRecording}
            active={recording}
          >
            {recording ? <Square className="size-4" /> : <Mic className="size-4" />}
          </IconButton>
        </div>

        <textarea
          rows={1}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void submitText(event);
            }
          }}
          placeholder={recording ? "Recording…" : "Write a message"}
          className="max-h-28 min-h-9 flex-1 resize-none border border-input bg-background px-3 py-2 text-sm"
        />

        <Button type="submit" variant="gold" size="icon" disabled={busy} aria-label="Send message">
          <Send className="size-4" />
        </Button>

        <input
          ref={fileInput}
          type="file"
          multiple
          hidden
          onChange={(event) => handleFiles(event.target.files, "file")}
        />
        <input
          ref={imageInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => handleFiles(event.target.files, "image")}
        />
      </form>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  active,
  children,
}: {
  label: string;
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center border border-transparent text-muted-foreground transition-colors hover:border-border hover:text-foreground",
        active && "border-accent text-accent",
      )}
    >
      {children}
    </button>
  );
}