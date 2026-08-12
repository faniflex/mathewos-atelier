import { Link } from "@tanstack/react-router";
import { Instagram, Send, Music2, Phone } from "lucide-react";

import { ARTIST_NAME, ARTIST_TAGLINE, SOCIALS } from "@/lib/studio";

const LINKS = [
  { key: "phone", icon: Phone, label: "Call the studio", ...SOCIALS.phone },
  { key: "telegram", icon: Send, label: "Telegram", ...SOCIALS.telegram },
  { key: "instagram", icon: Instagram, label: "Instagram", ...SOCIALS.instagram },
  { key: "tiktok", icon: Music2, label: "TikTok", ...SOCIALS.tiktok },
];

export function SiteFooter() {
  return (
    <footer id="contact" className="hairline mt-32 px-6 py-14 md:px-12">
      <div className="mx-auto flex max-w-[1500px] flex-col gap-10 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="font-display text-2xl">{ARTIST_NAME}</p>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">{ARTIST_TAGLINE}</p>
        </div>

        <div>
          <p className="text-[0.68rem] tracking-[0.22em] text-accent uppercase">Contact</p>
          <ul className="mt-4 space-y-3">
            {LINKS.map((item) => (
              <li key={item.key}>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  <item.icon className="size-4" aria-hidden />
                  <span>
                    {item.label} · {item.handle}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap gap-8 text-[0.68rem] tracking-[0.22em] text-muted-foreground uppercase">
          <Link to="/gallery" className="hover:text-foreground">
            Gallery
          </Link>
          <Link to="/commission" className="hover:text-foreground">
            Commission
          </Link>
          <Link to="/about" className="hover:text-foreground">
            Studio
          </Link>
          <Link to="/journal" className="hover:text-foreground">
            Journal
          </Link>
        </div>
      </div>
      <p className="mx-auto mt-12 max-w-[1500px] text-[0.65rem] tracking-[0.2em] text-muted-foreground/70 uppercase">
        © {new Date().getFullYear()} {ARTIST_NAME}. All images reproduced by permission.
      </p>
    </footer>
  );
}
