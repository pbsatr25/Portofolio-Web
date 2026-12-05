import Image from "next/image";
import { awards, awardsSection as a, type AwardKind } from "@/content/awards";
import { PixelDivider } from "@/components/motion/PixelDivider";

// Filter chips are radio buttons; globals.css ([data-awards]) hides the other kinds with :has(), so it works
// without JS. Only kinds that have entries get a chip.
const kinds = (Object.keys(a.kinds) as AwardKind[]).filter((k) => awards.some((x) => x.kind === k));
const featured = awards.find((x) => x.featured);
const chip =
  "flex min-h-11 cursor-pointer items-center border border-line px-4 text-small peer-checked:border-ink peer-checked:bg-ink peer-checked:text-on-dark peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent";

export function Awards() {
  return (
    <section
      data-stack
      data-ground="light"
      data-awards
      id="awards"
      aria-labelledby="awards-title"
      className="relative overflow-x-clip bg-bg"
    >
      <PixelDivider color="bg" seed={71} />
      <div className="relative z-2 mx-auto flex max-w-page flex-col gap-10 px-5 py-28 xl:gap-16 xl:px-10 xl:py-48">
        <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
          <h2 id="awards-title" className="text-heading font-medium">
            {a.title}
          </h2>
          <p className="max-w-110 text-lead text-ink-muted">{a.description}</p>
        </div>

        <fieldset className="flex flex-wrap gap-2">
          <legend className="sr-only">{a.filter}</legend>
          {[
            ["all", a.all, awards.length] as const,
            ...kinds.map((k) => [k, a.kinds[k], awards.filter((x) => x.kind === k).length] as const),
          ].map(([value, label, count]) => (
            <label key={value}>
              <input
                type="radio"
                name="award-kind"
                value={value}
                defaultChecked={value === "all"}
                className="peer sr-only"
              />
              <span className={chip}>
                {label} · {count}
              </span>
            </label>
          ))}
        </fieldset>

        <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] xl:gap-16">
          {featured?.featured && (
            <article className="flex flex-col gap-4 self-start bg-surface p-4 xl:p-6">
              {featured.featured.image && (
                <div className="relative aspect-4/3 bg-photo-bg">
                  <Image
                    src={featured.featured.image}
                    alt={featured.featured.imageAlt ?? ""}
                    fill
                    sizes="(min-width: 1280px) 30vw, 90vw"
                    className="object-cover"
                  />
                </div>
              )}
              <p className="self-start bg-accent px-3 py-1.5 font-pixel text-pixel text-on-accent">
                {featured.featured.badge}
              </p>
              <h3 className="text-heading font-medium">{featured.title}</h3>
              <p className="text-body text-ink-muted">
                {featured.issuer}. {featured.featured.text}
              </p>
            </article>
          )}

          <ul className="flex flex-col border-t border-line">
            {awards.map((x) => (
              <li
                key={x.title}
                data-kind={x.kind}
                className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-b border-line py-6 xl:grid-cols-[6rem_minmax(0,1fr)_auto_auto] xl:gap-x-8"
              >
                <p className="self-start font-pixel text-pixel xl:self-center">{x.year}</p>
                <div className="flex flex-col gap-1">
                  <h3 className="text-lead">{x.title}</h3>
                  <p className="text-small text-ink-muted">{x.issuer}</p>
                </div>
                <p className="col-start-2 justify-self-start border border-line px-3 py-1.5 font-pixel text-pixel text-ink-muted xl:col-start-auto">
                  {a.tag[x.kind]}
                </p>
                {x.href && (
                  <a
                    href={x.href}
                    target="_blank"
                    rel="noopener"
                    className="col-start-2 inline-flex min-h-11 items-center gap-2 justify-self-start border-b border-current text-body xl:col-start-auto"
                  >
                    {a.view}
                    <span className="sr-only">: {x.title}</span>
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
