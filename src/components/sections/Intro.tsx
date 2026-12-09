import { profile } from "@/content/profile";
import { HeroKeychain } from "@/components/ui/HeroKeychain";
import { Nav } from "@/components/ui/Nav";

// Decorative pixel cloud, as % of the hero, from PBS's hero design (design/ref landing page keychain.png, 1440 × 960).
// None may sit on the wordmark or the name: those that did in the design moved to the nearest clear spot
// (e2e: "hero pixels stay clear of the wordmark and the name").
const pixels = [
  { x: 6.4, y: 9.5, s: "size-6", c: "bg-dark-line" },
  { x: 18.1, y: 10.5, s: "size-4", c: "bg-on-dark-muted" },
  { x: 50, y: 17, s: "size-4", c: "bg-accent" },
  { x: 1.1, y: 43.8, s: "size-4", c: "bg-on-dark-muted" },
  { x: 64.6, y: 15.6, s: "size-6", c: "bg-dark-line" },
  { x: 90.3, y: 27.1, s: "size-4", c: "bg-accent" },
  { x: 96.25, y: 31.25, s: "size-8", c: "bg-dark-line" },
  { x: 94.4, y: 43.8, s: "size-10", c: "bg-dark-line" },
  { x: 52.8, y: 62.5, s: "size-12", c: "bg-accent" },
  { x: 56.1, y: 67.5, s: "size-6", c: "bg-accent" },
  { x: 12.2, y: 70.8, s: "size-10", c: "bg-dark-line" },
  { x: 21.5, y: 72.5, s: "size-6", c: "bg-dark-line" },
  { x: 44.4, y: 83.3, s: "size-8", c: "bg-on-dark" },
  { x: 70.1, y: 81.3, s: "size-10", c: "bg-accent" },
  { x: 77.1, y: 86.5, s: "size-4", c: "bg-on-dark-muted" },
  { x: 96.4, y: 62.5, s: "size-6", c: "bg-on-dark-muted" },
];

export function Intro() {
  return (
    <header
      data-stack
      data-ground="light"
      data-intro-root
      className="relative flex min-h-svh flex-col overflow-hidden bg-bg"
    >
      <div aria-hidden className="grain-light absolute inset-0" />
      <div aria-hidden className="absolute inset-0 mx-auto hidden max-w-page xl:block">
        {pixels.map((p, i) => (
          <span key={i} data-float className={`absolute ${p.s} ${p.c}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} />
        ))}
      </div>

      <div className="relative mx-auto flex w-full max-w-page flex-1 flex-col px-5 pt-6 pb-16 xl:px-10 xl:pt-8 xl:pb-36">
        {/* z-50: the intro tween leaves a transform here, which traps Nav's own z-index; without it the keychain ring
            is drawn over Download CV */}
        <div data-intro className="relative z-50">
          <Nav />
        </div>

        <p
          aria-hidden
          className="relative z-2 mt-auto font-medium text-wordmark max-xl:[font-size:22vw] xl:absolute xl:top-32 xl:left-10 xl:mt-0 xl:[font-size:min(var(--text-wordmark),31svh)]"
        >
          {/* Masked line rise: outer span clips (vertically only: the tight tracking puts the last glyph past the box), inner span [data-line] slides up. */}
          <span className="block overflow-y-clip">
            <span data-line className="block">
              Porto
            </span>
          </span>
          <span className="block overflow-y-clip">
            <span data-line className="block">
              Folio
            </span>
          </span>
        </p>

        <div className="relative z-10 mt-2 flex items-end justify-between gap-6 xl:mt-auto">
          <h1 data-intro>
            <span className="block text-body xl:text-lead">{profile.name}</span>
            <span className="mt-0.5 block text-small text-ink-muted xl:mt-2 xl:text-body">{profile.roleLine}</span>
          </h1>
          <div className="flex flex-col items-end gap-6">
            <a data-intro href="#about" className="hidden items-center gap-3 font-pixel text-pixel xl:flex">
              Scroll
              <span aria-hidden className="flex flex-col gap-1">
                <span data-cue className="size-2 bg-ink" />
                <span data-cue className="size-2 bg-ink" />
                <span data-cue className="size-2 bg-accent" />
              </span>
            </a>
          </div>
        </div>
      </div>

      {/* The ring is cropped by the top edge of the hero (desktop and phones), so the box always starts there. On phones
          the keychain hangs from the middle (its ring sits at 40% of its box, placed at 48% of the screen) and is at most
          as wide as the screen (170vw tall), with the wordmark and name below it and the strap beside "Porto"
          (mobile reference). On short phones its height is capped by the room left above that text block (~330 px). */}
      {/* Wordmark, pixels and keychain all sit in the 1440 page column, so on wide screens they stay together. */}
      <div className="pointer-events-none absolute inset-0 mx-auto max-w-page">
        <HeroKeychain className="pointer-events-auto absolute -top-[3.7%] left-[48%] z-1 h-[min(94%,170vw,calc((100svh_-_330px)*1.6))] -translate-x-[40%] xl:-top-[4.5%] xl:right-[2%] xl:left-auto xl:h-[125%] xl:translate-x-0" />
      </div>
    </header>
  );
}
