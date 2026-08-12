import type { ReactNode } from "react";

import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  lede,
}: {
  eyebrow: string;
  title: string;
  lede?: string;
}) {
  return (
    <div className="mx-auto max-w-[1500px] px-6 pt-40 pb-14 md:px-12">
      <p className="text-[0.66rem] tracking-[0.34em] text-accent uppercase">{eyebrow}</p>
      <h1 className="mt-5 max-w-4xl text-4xl leading-[1.05] md:text-6xl">{title}</h1>
      {lede && <p className="mt-6 max-w-2xl text-muted-foreground md:text-lg">{lede}</p>}
    </div>
  );
}