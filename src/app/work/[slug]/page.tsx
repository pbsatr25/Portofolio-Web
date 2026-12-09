import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, projects } from "@/content/work";
import { profile } from "@/content/profile";
import { projectJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/ui/JsonLd";
import { PageShell } from "@/components/ui/PageShell";
import { Button } from "@/components/ui/Button";
import { ShowcaseVideo } from "@/components/ui/ShowcaseVideo";
import { ArrowIcon } from "@/components/ui/icons";

// Every valid slug is prerendered, so navigation to it is already static. Params are awaited at the top on
// purpose: an unknown slug must answer with a real 404, and a <Suspense> boundary would stream a soft 404.
// That trips the dev-only instant-navigation check, so the check is switched off for this segment.
export const instant = false;

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const p = getProject((await params).slug);
  if (!p) return {};
  return {
    title: p.seoTitle,
    description: p.seoDescription,
    alternates: { canonical: `/work/${p.slug}` },
    openGraph: { type: "article", url: `/work/${p.slug}`, title: p.seoTitle, description: p.seoDescription },
  };
}

// Case study frame (PRD §Kerangka case study). Problem, architecture, results and links are added
// when PBS supplies the material; nothing here is invented.
export default async function CaseStudy({ params }: PageProps<"/work/[slug]">) {
  const p = getProject((await params).slug);
  if (!p) notFound();

  return (
    <PageShell>
      <JsonLd data={projectJsonLd(p)} />
      <Link
        href="/#work"
        className="inline-flex min-h-11 items-center gap-2 self-start text-button font-medium hover:text-ink-muted"
      >
        <span className="-rotate-135">
          <ArrowIcon />
        </span>
        Back to work
      </Link>

      <header className="flex flex-col gap-6">
        <p className="font-pixel text-pixel">{p.year}</p>
        <h1 className="text-statement font-medium">{p.name}</h1>
        <p className="max-w-3xl text-lead">{p.summary}</p>
        {(p.live || p.repo) && (
          <div className="flex flex-wrap gap-x-8 gap-y-4">
            {[
              { href: p.live, label: "Visit live site", variant: "primary" as const },
              { href: p.repo, label: "View source code", variant: "ghost" as const },
            ].map(
              (l) =>
                l.href && (
                  <Button key={l.label} variant={l.variant} href={l.href} target="_blank" rel="noopener noreferrer">
                    {l.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </Button>
                ),
            )}
          </div>
        )}
      </header>

      {/* same showcase as the Work card */}
      <div className="relative aspect-video w-full overflow-hidden bg-photo-bg">
        {p.video ? (
          <ShowcaseVideo src={p.video} poster={p.poster} label={p.imageAlt} />
        ) : (
          p.poster && (
            <Image
              src={p.poster}
              alt={p.imageAlt}
              fill
              fetchPriority="high"
              sizes="(min-width: 1440px) 1360px, 100vw"
              className="object-cover"
            />
          )
        )}
      </div>

      <dl className="grid max-w-3xl">
        {[
          ["Role", p.role],
          ["Year", String(p.year)],
          ...(p.award ? [["Recognition", p.award]] : []),
          ["Stack", p.stack.join(" · ")],
        ].map(([term, value]) => (
          <div key={term} className="flex flex-col gap-1 border-t border-line py-3.5 sm:flex-row sm:gap-6">
            <dt className="font-pixel text-pixel text-ink-muted sm:w-40 sm:shrink-0">{term}</dt>
            <dd className="text-body">{value}</dd>
          </div>
        ))}
      </dl>

      {p.scope && (
        <section aria-labelledby="scope-title" className="flex max-w-3xl flex-col gap-6">
          <h2 id="scope-title" className="text-heading font-medium">
            What I built
          </h2>
          <ul className="flex flex-col">
            {p.scope.map((line) => (
              <li key={line} className="border-t border-line py-3.5 text-body">
                {line}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-x-8 gap-y-4">
        <Button href="/#work">All work</Button>
        <Button variant="ghost" href={`mailto:${profile.email}`}>
          Ask me about {p.name}
        </Button>
      </div>
    </PageShell>
  );
}
