import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { Reveal } from "@/components/site/reveal";
import { SiteShell } from "@/components/site/site-shell";
import { Button } from "@/components/ui/button";
import { siteContentQuery } from "@/lib/queries";
import { ARTIST_NAME } from "@/lib/studio";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "The Studio — About Mathewos Atelier" },
      {
        name: "description",
        content:
          "Inside the practice of Mathewos Atelier: the artist, materials, process, exhibitions and how to get in touch.",
      },
      { property: "og:title", content: "The Studio — About Mathewos Atelier" },
      {
        property: "og:description",
        content: "The artist, materials, process, exhibitions and contact details.",
      },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

const FALLBACK_HISTORY = [
  { year: "2026", text: "Solo exhibition, \u201cSlow Weather\u201d, Harbour Rooms." },
  { year: "2024", text: "Group show, Northern Light Biennale." },
  { year: "2021", text: "Moved the practice to the current atelier." },
  { year: "2016", text: "BFA in Painting, with distinction." },
];

function parseHistory(raw?: string) {
  if (!raw?.trim()) return FALLBACK_HISTORY;
  return raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [year, ...rest] = line.split("|");
      return { year: year.trim(), text: rest.join("|").trim() };
    });
}

function AboutPage() {
  const { data: content } = useQuery(siteContentQuery);
  const bio = content?.about_bio?.trim();
  const photo = content?.about_photo_url?.trim() || "/art/owner.jpg";
  const history = parseHistory(content?.about_history);

  return (
    <SiteShell>
      <section className="mx-auto grid max-w-[1500px] gap-16 px-6 pt-40 md:px-12 lg:grid-cols-2 lg:gap-24">
        <Reveal>
          <img
            src={photo}
            alt={`Portrait of the artist behind ${ARTIST_NAME}`}
            width={1024}
            height={1280}
            className="protected-art aspect-4/5 w-full object-cover"
          />
        </Reveal>
        <Reveal delay={100} className="lg:pt-10">
          <p className="text-[0.66rem] tracking-[0.34em] text-accent uppercase">The studio</p>
          <h1 className="mt-5 text-4xl leading-[1.05] md:text-6xl">{ARTIST_NAME}</h1>
          <div className="mt-8 space-y-6 leading-relaxed text-muted-foreground">
            {bio ? (
              bio.split(/\n\s*\n/).map((para, i) => <p key={i}>{para}</p>)
            ) : (
              <>
                <p>
                  Mathewos Atelier is a studio practice devoted to drawing and painting \u2014
                  graphite and charcoal studies, watercolour on cotton paper, and oil and acrylic
                  works built up slowly over weeks.
                </p>
                <p>
                  Works leave the studio signed and accompanied by a certificate of authenticity.
                </p>
              </>
            )}
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild variant="gallery" size="wide">
              <Link to="/commission">Commission a work</Link>
            </Button>
            <Button asChild variant="ghost" size="wide">
              <Link to="/journal">Read the journal</Link>
            </Button>
          </div>
        </Reveal>
      </section>

      <section className="mx-auto max-w-[1500px] px-6 pt-32 md:px-12">
        <Reveal>
          <h2 className="text-2xl md:text-4xl">Selected history</h2>
        </Reveal>
        <div className="mt-12 border-t border-border">
          {history.map((row, i) => (
            <Reveal
              key={`${row.year}-${i}`}
              delay={i * 80}
              className="grid grid-cols-[5rem_1fr] gap-6 border-b border-border py-6 md:grid-cols-[10rem_1fr]"
            >
              <span className="text-[0.68rem] tracking-[0.24em] text-accent uppercase">
                {row.year}
              </span>
              <span className="text-muted-foreground">{row.text}</span>
            </Reveal>
          ))}
        </div>
      </section>
    </SiteShell>
  );
}
