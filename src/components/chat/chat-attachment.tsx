import { useEffect, useState } from "react";
import { Download, FileText } from "lucide-react";

import { chatFileUrl, formatBytes, type ChatMessage } from "@/lib/chat";

export function ChatAttachment({ message }: { message: ChatMessage }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!message.attachment_path) return;
    chatFileUrl(message.attachment_path).then((next) => {
      if (alive) setUrl(next);
    });
    return () => {
      alive = false;
    };
  }, [message.attachment_path]);

  if (message.kind === "location") {
    const map = `https://www.google.com/maps?q=${message.latitude},${message.longitude}`;
    return (
      <a
        href={map}
        target="_blank"
        rel="noopener noreferrer"
        className="block border border-border/60 bg-background/40 px-3 py-2 text-xs tracking-[0.14em] uppercase hover:border-accent"
      >
        📍 Shared location · open in maps
      </a>
    );
  }

  if (!message.attachment_path) return null;

  if (message.kind === "image") {
    return url ? (
      <a href={url} target="_blank" rel="noopener noreferrer">
        <img
          src={url}
          alt={message.attachment_name ?? "Shared photo"}
          className="max-h-64 w-full max-w-xs rounded-xs object-cover"
        />
      </a>
    ) : (
      <div className="h-40 w-52 animate-pulse bg-foreground/10" />
    );
  }

  if (message.kind === "voice") {
    return url ? (
      <audio controls src={url} className="w-56 max-w-full" />
    ) : (
      <div className="h-10 w-56 animate-pulse bg-foreground/10" />
    );
  }

  return (
    <a
      href={url ?? "#"}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3 border border-border/60 bg-background/40 px-3 py-2 text-xs hover:border-accent"
    >
      <FileText className="size-4 shrink-0" aria-hidden />
      <span className="truncate">{message.attachment_name}</span>
      <span className="text-muted-foreground">{formatBytes(message.attachment_size)}</span>
      <Download className="size-3.5 shrink-0" aria-hidden />
    </a>
  );
}