import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { ARTIST_NAME } from "@/lib/studio";

const searchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/auth")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Sign in — Mathewos Atelier" },
      {
        name: "description",
        content: "Sign in to save works, track commissions and follow your orders.",
      },
      { property: "og:title", content: "Sign in — Mathewos Atelier" },
      { property: "og:description", content: "Access your collection and commissions." },
    ],
  }),
  component: AuthPage,
});

const credentials = z.object({
  email: z.string().trim().email("Enter a valid email address").max(255),
  password: z.string().min(8, "Use at least 8 characters").max(72),
});

function AuthPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { user, ready } = useSession();
  const search = useSearch({ from: "/auth" });

  const target = search.redirect?.startsWith("/") ? search.redirect : "/account";

  useEffect(() => {
    if (ready && user) navigate({ to: target, replace: true });
  }, [ready, user, target, navigate]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = credentials.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      setBusy(false);
      if (error) return toast.error(error.message);
      navigate({ to: target, replace: true });
    } else {
      const siteUrl = import.meta.env.VITE_SITE_URL || window.location.origin;
      const { error } = await supabase.auth.signUp({
        ...parsed.data,
        options: {
          emailRedirectTo: `${siteUrl}${target}`,
          data: { full_name: fullName.trim() },
        },
      });
      setBusy(false);
      if (error) return toast.error(error.message);
      toast.success("Check your inbox to confirm your email.");
    }
  }

  async function google() {
    setBusy(true);
    const siteUrl = import.meta.env.VITE_SITE_URL || window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${siteUrl}${target}`,
      },
    });
    if (error) {
      setBusy(false);
      toast.error(error.message || "Google sign-in failed. Please try again.");
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <img
          src="/art/art-4.jpg"
          alt="Nocturne field painting in deep blues"
          className="protected-art absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-background/40" />
        <Link
          to="/"
          className="absolute top-10 left-10 font-display text-lg tracking-[0.16em] uppercase"
        >
          {ARTIST_NAME}
        </Link>
      </div>

      <div className="flex items-center justify-center px-6 py-24">
        <div className="w-full max-w-sm">
          <Link to="/" className="text-[0.66rem] tracking-[0.28em] text-accent uppercase lg:hidden">
            {ARTIST_NAME}
          </Link>
          <h1 className="mt-4 text-4xl">
            {mode === "signin" ? "Welcome back" : "Create an account"}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Save works, commission a painting and follow its progress.
          </p>

          <form onSubmit={submit} className="mt-10 space-y-5">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  value={fullName}
                  maxLength={100}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your name"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </div>
            <Button type="submit" variant="gold" size="wide" className="w-full" disabled={busy}>
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <div className="my-8 flex items-center gap-4 text-[0.6rem] tracking-[0.28em] text-muted-foreground uppercase">
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>

          <Button variant="gallery" size="wide" className="w-full" onClick={google} disabled={busy}>
            Continue with Google
          </Button>

          <button
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="mt-8 w-full text-center text-sm text-muted-foreground hover:text-foreground"
          >
            {mode === "signin"
              ? "No account yet? Create one"
              : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}