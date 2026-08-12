import { Phone } from "lucide-react";

import { STUDIO_PHONE, STUDIO_PHONE_PRETTY } from "@/lib/chat";
import { cn } from "@/lib/utils";

/** Direct-dial card for the studio — opens the phone dialer on mobile. */
export function StudioContact({
  className,
  note = "Prefer to talk? Call the studio directly.",
}: {
  className?: string;
  note?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-4 border border-accent/40 bg-accent/5 px-5 py-4",
        className,
      )}
    >
      <div>
        <p className="text-[0.62rem] tracking-[0.24em] text-accent uppercase">Studio line</p>
        <p className="mt-1 text-sm text-muted-foreground">{note}</p>
      </div>
      <a
        href={`tel:${STUDIO_PHONE}`}
        className="flex items-center gap-2 border border-accent px-4 py-2 text-sm tracking-[0.12em] text-accent transition-colors hover:bg-accent hover:text-background"
      >
        <Phone className="size-4" aria-hidden />
        {STUDIO_PHONE_PRETTY}
      </a>
    </div>
  );
}