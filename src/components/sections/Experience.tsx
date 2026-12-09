import { experience } from "@/content/experience";
import { cvHref } from "@/content/profile";
import { Button } from "@/components/ui/Button";
import { PixelDivider } from "@/components/motion/PixelDivider";
import { OrgBadge } from "@/components/ui/OrgBadge";
import { ExperienceDialog } from "./ExperienceDialog";

const tilt = ["rotate-[1.5deg]", "-rotate-1", "rotate-[0.5deg]", "rotate-[-1.5deg]"];
// Files share a fixed folder (h-170): between the top padding (64 px) and the flap (182 px) are 434 px, and the last
// file keeps 110 px (role, org) in view, so the others split 324 px. Each file shows its role and org (≥ 92 px) or,
// when that does not fit, only its role — never half a line. The role is one line on desktop (≤ 56 px) and up to two
// on phones, where it is set smaller (≤ 64 px: 14 px padding + two 24 px lines). Hover shows all.
const fit = (n: number, role: number) => {
  const room = n > 1 ? 324 / (n - 1) : 0;
  return `${Math.floor(room >= 92 ? room : Math.min(room, role))}px`;
};

export function Experience() {
  return (
    <section
      data-stack
      data-ground="light"
      id="experience"
      aria-labelledby="experience-title"
      className="relative overflow-x-clip bg-bg"
    >
      <PixelDivider color="bg" seed={79} />
      <div className="relative z-2 mx-auto flex max-w-page flex-col gap-10 px-5 py-28 xl:gap-16 xl:px-10 xl:py-48">
        <div className="flex flex-col gap-6 xl:gap-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="experience-title" className="text-heading font-medium">
              {experience.title}
            </h2>
            <Button variant="ghost" href={cvHref} className="max-xl:hidden">
              {experience.cta}
            </Button>
          </div>
          <p className="max-w-170 text-lead text-ink-muted">{experience.description}</p>
        </div>

        {/* Mobile: native horizontal track (next folder peeks), no scroll-jacking. Desktop: three folders in a row. */}
        {/* tabIndex: keyboard users can scroll the track with arrow keys (axe scrollable-region-focusable). */}
        <div
          data-exp-track
          tabIndex={0}
          role="region"
          aria-label="Experience by year"
          className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-8 overflow-x-auto px-5 pb-4 xl:mx-0 xl:overflow-visible xl:px-0 xl:pb-0"
        >
          {experience.years.map((y, yi) => (
            <section
              key={y.year}
              data-folder
              aria-labelledby={`exp-${y.year}`}
              className="relative h-170 w-75 shrink-0 snap-start xl:w-108"
            >
              <h3
                id={`exp-${y.year}`}
                className={`absolute top-0 left-0 px-4 py-2.5 font-pixel text-pixel ${yi === 0 ? "bg-accent text-on-accent" : "bg-ink-muted text-on-dark"}`}
              >
                experience/{y.year}
              </h3>
              <div aria-hidden className="absolute inset-x-0 top-10 bottom-0 bg-ink-muted" />
              {/* --step: how much of each file shows, capped at the roomy spacing of a folder with ≤ 4 files */}
              <ol
                style={{ "--fit": fit(y.items.length, 64), "--fit-xl": fit(y.items.length, 56) } as React.CSSProperties}
                className="relative flex flex-col px-4 pt-16 [--step:min(var(--fit),7.75rem)] xl:px-6 xl:[--step:min(var(--fit-xl),6.75rem)]"
              >
                {y.items.map((item, i) => (
                  <li
                    data-file
                    key={item.id}
                    className={`h-55 ${tilt[i % tilt.length]} ${i > 0 ? "-mt-[calc(13.75rem-var(--step))]" : ""}`}
                  >
                    {/* Opens the detail popup (ExperienceDialog); without JS it is a plain link to the same text on /cv. */}
                    <a
                      href={`/cv#${item.id}`}
                      data-exp-open={item.id}
                      aria-haspopup="dialog"
                      className="relative flex size-full flex-col gap-1.5 border border-line bg-on-dark px-5 pt-3.5 pb-4"
                    >
                      {/* org logo on a small white card in the top-right corner, so every logo reads */}
                      <span aria-hidden className="absolute top-3 right-4 xl:right-5">
                        <OrgBadge
                          name={item.org}
                          logo={item.logo}
                          className="size-9 border border-line bg-on-accent"
                          sizes="36px"
                        />
                      </span>
                      {/* the role leads (no dates on the card: they are in the popup and on /cv); pr clears the logo, 20 px on
                          desktop keeps the longest roles on one line */}
                      <span className="pr-12 text-[1rem]/6 xl:text-[1.25rem]/[1.333]">
                        {/* marker: CSS draws a white-on-accent copy (attr, not DOM text, so the role reads once) */}
                        <span data-marker={item.role} className="relative -mx-1.5 px-1.5">
                          {item.role}
                        </span>
                      </span>
                      <span className="mt-4 text-body text-ink-muted">{item.org}</span>
                    </a>
                  </li>
                ))}
              </ol>
              <div
                data-flap
                aria-hidden
                className="absolute inset-x-0 bottom-0 flex h-45.5 flex-col justify-between bg-dark px-6 py-5"
              >
                <span className={`font-pixel text-pixel-xl ${yi === 0 ? "text-accent-on-dark" : "text-on-dark"}`}>
                  {y.year}
                </span>
                <span className="text-small text-on-dark-muted">
                  {y.items.length} {y.items.length === 1 ? "file" : "files"}
                </span>
              </div>
            </section>
          ))}
        </div>

        <ExperienceDialog />
        <Button variant="ghost" href={cvHref} className="self-start xl:hidden">
          {experience.cta}
        </Button>
      </div>
    </section>
  );
}
