import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { ChatThread } from "@/components/chat/chat-thread";
import { Reveal } from "@/components/site/reveal";
import { PageHeading, SiteShell } from "@/components/site/site-shell";
import { StudioContact } from "@/components/site/studio-contact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/hooks/use-session";
import { supabase } from "@/integrations/supabase/client";
import { ensureConversation, sendChatMessage } from "@/lib/chat";
import { pricingQuery } from "@/lib/queries";
import {
  ORDER_TYPES,
  PAINTING_TYPES,
  PAPER_SIZES,
  money,
  parseSizeToSqm,
  sheetRateKey,
  sqmRateKey,
} from "@/lib/studio";

export const Route = createFileRoute("/commission")({
  head: () => ({
    meta: [
      { title: "Commission a Drawing or Painting — Mathewos Atelier" },
      {
        name: "description",
        content:
          "Order an original drawing or painting from Mathewos Atelier: choose the type and size, receive a quote in ETB, then follow the work from sketch to varnish.",
      },
      { property: "og:title", content: "Commission a Drawing or Painting — Mathewos Atelier" },
      {
        property: "og:description",
        content: "Choose drawing or painting, pick your size, receive a quote in ETB.",
      },
    ],
  }),
  component: CommissionPage,
});

const schema = z.object({
  order_type: z.enum(ORDER_TYPES),
  painting_type: z.string().trim().max(40).optional(),
  size_preference: z.string().trim().min(1, "Choose or enter a size").max(80),
  palette: z.string().trim().max(120).optional(),
  description: z.string().trim().max(2000).optional(),
});

function Choice({
  id,
  value,
  onChange,
  options,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-xs border border-input bg-background px-3 text-sm"
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

function CommissionPage() {
  const { user, ready } = useSession();
  const navigate = useNavigate();
  const { data: rates = {} } = useQuery(pricingQuery);
  const [busy, setBusy] = useState(false);
  const [orderType, setOrderType] = useState<string>(ORDER_TYPES[0]);
  const [paintingType, setPaintingType] = useState<string>(PAINTING_TYPES[0]);
  const [sheetSize, setSheetSize] = useState<string>(PAPER_SIZES[0]);
  const [freeSize, setFreeSize] = useState("");
  const [palette, setPalette] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [thread, setThread] = useState<{ id: string } | null>(null);

  const isDrawing = orderType === "Drawing";
  const isWatercolour = !isDrawing && paintingType === "Watercolour";
  const usesSheetSizes = isDrawing || isWatercolour;
  const size = usesSheetSizes ? sheetSize : freeSize;

  let estimate: number | null = null;
  if (usesSheetSizes) {
    const rate = rates[sheetRateKey(isDrawing ? "Drawing" : "Watercolour", sheetSize)];
    estimate = rate ? rate : null;
  } else {
    const key = sqmRateKey(paintingType);
    const sqm = parseSizeToSqm(freeSize);
    estimate = key && rates[key] && sqm ? Math.round(rates[key] * sqm) : null;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!user) {
      navigate({ to: "/auth", search: { redirect: "/commission" } });
      return;
    }
    const parsed = schema.safeParse({
      order_type: orderType,
      painting_type: isDrawing ? undefined : paintingType,
      size_preference: size,
      palette,
      description,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }

    setBusy(true);
    const paths: string[] = [];
    if (files) {
      for (const file of Array.from(files).slice(0, 5)) {
        const path = `refs/${user.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
        const { error } = await supabase.storage.from("artwork-images").upload(path, file);
        if (error) {
          setBusy(false);
          toast.error("A reference image failed to upload.");
          return;
        }
        paths.push(path);
      }
    }

    const subject = isDrawing ? "Drawing" : `Painting — ${paintingType}`;
    const { data: commission, error } = await supabase
      .from("commissions")
      .insert({
      user_id: user.id,
      subject,
      order_type: orderType,
      painting_type: isDrawing ? null : paintingType,
      description: parsed.data.description || null,
      size_preference: size,
      palette: parsed.data.palette || null,
      reference_images: paths,
      status: "pending_quote",
      })
      .select("id")
      .single();

    if (error || !commission) {
      setBusy(false);
      toast.error("The enquiry didn't send. Please try again.");
      return;
    }

    try {
      const conversation = await ensureConversation({
        userId: user.id,
        subject: `${subject} · ${size}`,
        contextType: "commission",
        commissionId: commission.id,
      });
      await sendChatMessage({
        conversationId: conversation.id,
        senderId: user.id,
        fromAdmin: false,
        kind: "text",
        body: `New enquiry — ${subject}, size ${size}${
          parsed.data.palette ? `, palette: ${parsed.data.palette}` : ""
        }${parsed.data.description ? `\n\n${parsed.data.description}` : ""}`,
      });
      setThread({ id: conversation.id });
    } catch {
      toast.error("The enquiry was sent, but the chat couldn't open. Try your account page.");
    }
    setBusy(false);
    toast.success("Enquiry received — chat with the studio below.");
  }

  if (thread && user) {
    return (
      <SiteShell>
        <PageHeading
          eyebrow="Enquiry received"
          title="You're now talking to the studio."
          lede="Send photos, voice notes, files or your location right here — or call the studio directly."
        />
        <div className="mx-auto max-w-3xl space-y-8 px-6 pb-10">
          <StudioContact note="Reach Mathewos Atelier on the studio line for anything urgent." />
          <ChatThread
            conversationId={thread.id}
            currentUserId={user.id}
            ownerUserId={user.id}
            heightClass="h-[28rem]"
          />
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="gallery" size="wide">
              <Link to="/account">Go to your account</Link>
            </Button>
            <Button variant="gallery" size="wide" onClick={() => setThread(null)}>
              Start another enquiry
            </Button>
          </div>
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <PageHeading
        eyebrow="Commissions"
        title="Order a drawing or a painting."
        lede="Choose the type and size — the studio confirms a final price in ETB before any work begins."
      />

      <section className="mx-auto max-w-3xl px-6">
        <StudioContact className="mb-12" />
        <Reveal>
          <h2 className="text-3xl md:text-4xl">Start an enquiry</h2>
          <p className="mt-4 text-muted-foreground">
            The more you tell me, the more accurate the quote.
          </p>
        </Reveal>

        {ready && !user && (
          <div className="mt-8 border border-border bg-card/50 p-6 text-sm text-muted-foreground">
            You'll need an account so you can follow the work's progress.{" "}
            <Link
              to="/auth"
              search={{ redirect: "/commission" }}
              className="link-underline text-foreground"
            >
              Sign in or register
            </Link>
            .
          </div>
        )}

        <form onSubmit={submit} className="mt-10 space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="order-type">Subject</Label>
              <Choice id="order-type" value={orderType} onChange={setOrderType} options={ORDER_TYPES} />
            </div>
            {!isDrawing && (
              <div className="space-y-2">
                <Label htmlFor="painting-type">Painting type</Label>
                <Choice
                  id="painting-type"
                  value={paintingType}
                  onChange={setPaintingType}
                  options={PAINTING_TYPES}
                />
              </div>
            )}
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="size">Preferred size</Label>
              {usesSheetSizes ? (
                <Choice id="size" value={sheetSize} onChange={setSheetSize} options={PAPER_SIZES} />
              ) : (
                <Input
                  id="size"
                  value={freeSize}
                  maxLength={80}
                  onChange={(e) => setFreeSize(e.target.value)}
                  placeholder="120*90"
                />
              )}
              <p className="text-xs text-muted-foreground">
                {usesSheetSizes
                  ? "A1, A2, A3 and A4 sheets are priced per size."
                  : "Enter width * height in centimetres — priced per square metre."}
              </p>
            </div>
            <div className="space-y-2">
              <Label>Estimated price</Label>
              <div className="flex h-9 items-center border border-border bg-card/40 px-3 text-sm">
                {estimate != null ? money(estimate) : "Awaiting size — quoted by the studio"}
              </div>
              <p className="text-xs text-muted-foreground">
                Indicative only. The studio confirms the final quote.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="palette">Palette or mood</Label>
            <Input
              id="palette"
              value={palette}
              maxLength={120}
              onChange={(e) => setPalette(e.target.value)}
              placeholder="Cold greys, one warm accent"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Tell me about it</Label>
            <Textarea
              id="description"
              rows={6}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="The room it will hang in, the story behind it, anything that matters."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="refs">Reference photos (up to 5)</Label>
            <Input
              id="refs"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles(e.target.files)}
            />
            <p className="text-xs text-muted-foreground">
              Only you and the studio can see these files.
            </p>
          </div>

          <Button type="submit" variant="gold" size="wide" disabled={busy}>
            {busy ? "Sending…" : "Send enquiry"}
          </Button>
        </form>
      </section>
    </SiteShell>
  );
}
