import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { useIsAdmin, useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { ARTIST_NAME } from "@/lib/studio";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/gallery", label: "Gallery" },
  { to: "/commission", label: "Commission" },
  { to: "/about", label: "Studio" },
  { to: "/journal", label: "Journal" },
] as const;

export function SiteHeader() {
  const { user } = useSession();
  const { isAdmin } = useIsAdmin();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-500",
        scrolled ? "border-b border-border bg-background/85 backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-20 max-w-[1500px] items-center justify-between px-6 md:px-12">
        <Link to="/" className="font-display text-lg tracking-[0.16em] uppercase">
          {ARTIST_NAME}
        </Link>

        <nav className="hidden items-center gap-10 md:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="link-underline text-[0.7rem] tracking-[0.24em] text-muted-foreground uppercase transition-colors hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <ThemeToggle />
          {isAdmin && (
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin">Studio desk</Link>
            </Button>
          )}
          {user ? (
            <>
              <Button asChild variant="gallery" size="sm">
                <Link to="/account">Account</Link>
              </Button>
              <button
                onClick={signOut}
                className="text-[0.68rem] tracking-[0.2em] text-muted-foreground uppercase hover:text-foreground"
              >
                Sign out
              </button>
            </>
          ) : (
            <Button asChild variant="gallery" size="sm">
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3 md:hidden">
          <ThemeToggle />
          <button
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background px-6 pt-6 pb-10 md:hidden">
          <nav className="flex flex-col gap-5">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="font-display text-2xl"
                activeProps={{ className: "text-accent" }}
              >
                {item.label}
              </Link>
            ))}
            {isAdmin && (
              <Link to="/admin" className="font-display text-2xl">
                Studio desk
              </Link>
            )}
            {user ? (
              <>
                <Link to="/account" className="font-display text-2xl">
                  Account
                </Link>
                <button onClick={signOut} className="text-left font-display text-2xl">
                  Sign out
                </button>
              </>
            ) : (
              <Link to="/auth" className="font-display text-2xl">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}