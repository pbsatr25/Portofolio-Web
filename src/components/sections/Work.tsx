import type { CSSProperties } from "react";
import Image from "next/image";
import { projects, work } from "@/content/work";
import { Button } from "@/components/ui/Button";
import { OrgBadge } from "@/components/ui/OrgBadge";
import { ShowcaseVideo } from "@/components/ui/ShowcaseVideo";
import { PixelDivider } from "@/components/motion/PixelDivider";

// Envelope stack (CSS in globals.css, [data-envelopes]): on a desktop with a mouse the cards overlap so only each
// tab strip shows, the front card is open, and hovering or focusing a card slides the ones in front down to uncover
// it. Touch screens and no-JS get the same cards one below the other, all open, straight. Back = oldest, front = newest.
const deck = [...projects].reverse();
// The pile's untidiness: a fixed turn (deg) and nudge (px) per position, not Math.random, so server and client agree.
const TILT = [-1.1, 0.7, -0.5, 1, -0.8, 0.4];
const NUDGE = [6, -8, 10, -4, 8, -6];

export function Work() {
  return (
    <section
      data-stack
      data-ground="dark"
      id="work"
      aria-labelledby="work-title"
      className="relative overflow-x-clip bg-dark text-on-dark"
    >
      <div aria-hidden className="grain-dark absolute inset-0" />
      <PixelDivider color="dark" seed={67} grain="dark" />
      <div className="relative z-2 mx-auto flex max-w-page flex-col gap-10 px-5 py-28 xl:gap-16 xl:px-10 xl:py-48">
        <h2 id="work-title" className="text-heading font-medium">
          {work.title}
        </h2>
        <ol data-envelopes className="flex flex-col gap-6">
          {deck.map((p, i) => (
            <li
              key={p.slug}
              className="xl:mx-[calc((var(--n)-var(--i))*1.25rem)]"
              style={
                {
                  "--i": i,
                  "--n": deck.length - 1,
                  "--tilt": `${TILT[i % TILT.length]}deg`,
                  "--dx": `${NUDGE[i % NUDGE.length]}px`,
                } as CSSProperties
              }
            >
              <article data-envelope className="relative bg-bg text-ink">
                <span
                  aria-hidden
                  data-envelope-bar
                  className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-accent"
                />
                <header className="flex flex-wrap items-center gap-x-6 gap-y-1 p-4 xl:p-6">
                  <OrgBadge name={p.org} logo={p.logo} />
                  <h3 className="text-lead">
                    {/* marker: CSS draws a white-on-accent copy (attr, not DOM text, so the heading reads once) */}
                    <span data-marker={p.name} className="relative -mx-1.5 px-1.5">
                      {p.name}
                    </span>
                  </h3>
                  <p className="flex-1 text-body text-ink-muted">{p.role}</p>
                  <p className="font-pixel text-pixel">{p.year}</p>
                </header>
                <div
                  data-envelope-body
                  className="flex flex-col gap-6 px-4 pb-4 xl:h-(--envelope-body) xl:flex-row xl:px-6 xl:pb-6"
                >
                  <div className="relative aspect-video overflow-hidden bg-photo-bg xl:aspect-auto xl:flex-1">
                    {p.video ? (
                      // The poster is a lazy image under the video, not its poster attribute: browsers fetch that at
                      // once, wherever the video is, so four posters far down the page loaded before the hero image.
                      // Until it plays, a video without a poster paints nothing and the image shows through.
                      <>
                        {p.poster && (
                          <Image
                            src={p.poster}
                            alt=""
                            fill
                            sizes="(min-width: 1280px) 60vw, 100vw"
                            className="object-cover"
                          />
                        )}
                        <ShowcaseVideo src={p.video} label={p.imageAlt} />
                      </>
                    ) : (
                      p.poster && (
                        <Image
                          src={p.poster}
                          alt={p.imageAlt}
                          fill
                          sizes="(min-width: 1280px) 60vw, 100vw"
                          className="object-cover"
                        />
                      )
                    )}
                  </div>
                  <div className="flex flex-col justify-between gap-6 xl:w-110 xl:shrink-0">
                    <div className="flex flex-col gap-4">
                      <p className="text-lead">{p.summary}</p>
                      <p className="text-small text-ink-muted">{p.stack.join(" · ")}</p>
                    </div>
                    <Button href={`/work/${p.slug}`} className="self-start">
                      {work.cta}
                      <span className="sr-only">: {p.name}</span>
                    </Button>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
