"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { experience } from "@/content/experience";
import { Button } from "@/components/ui/Button";
import { OrgBadge } from "@/components/ui/OrgBadge";

// Detail popup for an Experience file (layout from PBS's mock). One native modal <dialog>: focus trap, Esc and focus
// back on the file come from the browser; html:has(dialog[open]) locks page scroll. The files stay server-rendered
// links to /cv#<id>, so without JS (and for crawlers) the same details are a normal page.
const items = experience.years.flatMap((y) =>
  y.items.map((item, i) => ({ ...item, year: y.year, n: i + 1, of: y.items.length })),
);
const d = experience.dialog;
const pad = (n: number) => String(n).padStart(2, "0");
const TILT = ["-rotate-2", "rotate-3", "-rotate-3"];

export function ExperienceDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const item = items[i];
  const prev = items[(i - 1 + items.length) % items.length];
  const next = items[(i + 1) % items.length];
  const close = () => ref.current?.close();
  // Prev/Next swap the content in place (focus stays on the button) and start the new entry at its top
  const go = (to: number) => {
    setI(to);
    for (const el of ref.current?.querySelectorAll("[data-scroll]") ?? []) el.scrollTop = 0;
  };

  useEffect(() => {
    // one listener for every file; modified clicks still open /cv in a new tab
    const onClick = (e: MouseEvent) => {
      const file = (e.target as Element).closest<HTMLElement>("[data-exp-open]");
      if (!file || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      setI(items.findIndex((it) => it.id === file.dataset.expOpen));
      ref.current?.showModal();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <dialog
      ref={ref}
      data-lenis-prevent
      aria-labelledby="exp-dialog-title"
      onClick={(e) => e.target === e.currentTarget && close()} // a click on the blacked-out page closes
      className="exp-dialog m-auto h-svh max-h-none w-screen max-w-none flex-col gap-3 bg-transparent p-0 text-ink open:flex md:h-[min(56rem,calc(100svh-4rem))] md:w-[min(76rem,calc(100vw-4rem))]"
    >
      <button
        type="button"
        onClick={close}
        className="flex min-h-11 items-center gap-3 self-end border border-dark-line bg-dark px-4 text-button text-on-dark max-md:m-2"
      >
        Close <span className="font-pixel text-pixel text-on-dark-muted max-md:hidden">esc</span>
      </button>

      <div data-scroll className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-2 md:overflow-hidden">
        <div className="relative flex flex-col bg-bg px-5 pt-20 pb-8 md:px-10 md:pt-28 md:pb-10">
          <p className="absolute top-6 left-0 bg-accent px-4 py-2.5 font-pixel text-pixel text-on-accent">
            experience/{item.year} {pad(item.n)} / {pad(item.of)}
          </p>
          {item.photos?.length ? (
            <ul className="grid grid-cols-2 gap-4 md:gap-6">
              {item.photos.map((p, k) => (
                <li key={p.src} className={k === 0 ? "col-span-2" : ""}>
                  <figure
                    className={`flex flex-col gap-3 border border-line bg-surface p-3 pb-4 ${TILT[k % TILT.length]}`}
                  >
                    <div className="relative aspect-4/3 bg-photo-bg">
                      <Image
                        src={p.src}
                        alt={p.alt}
                        fill
                        sizes="(min-width: 768px) 30vw, 90vw"
                        className="object-cover"
                      />
                    </div>
                    <figcaption className="text-small text-ink-muted">{p.caption}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          ) : (
            <OrgBadge name={item.org} logo={item.logo} className="m-auto size-40 text-pixel-lg max-md:hidden" />
          )}
        </div>

        <div data-scroll className="flex flex-col gap-6 bg-surface px-5 pt-8 md:overflow-y-auto md:px-10 md:pt-12">
          <div className="flex flex-col gap-3">
            <p className="font-pixel text-pixel">
              {item.year} · {item.when}
            </p>
            <h3 id="exp-dialog-title" aria-live="polite" className="text-heading font-medium">
              {item.role}
            </h3>
            <p className="flex items-center gap-3 text-lead text-ink-muted">
              <OrgBadge name={item.org} logo={item.logo} />
              {item.org}
            </p>
          </div>
          {item.summary && <p className="text-lead">{item.summary}</p>}
          {item.did && (
            <div className="flex flex-col gap-3">
              <h4 className="text-small text-ink-muted">{d.did}</h4>
              <ul className="flex flex-col gap-3">
                {item.did.map((line) => (
                  <li key={line} className="flex gap-4 text-body">
                    <span aria-hidden className="mt-2 size-2.5 shrink-0 bg-accent" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {item.stack && (
            <div className="flex flex-col gap-3">
              <h4 className="text-small text-ink-muted">{d.stack}</h4>
              <ul className="flex flex-wrap gap-2">
                {item.stack.map((s) => (
                  <li key={s} className="border border-line px-3 py-1.5 text-small">
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
            {item.caseStudy && <Button href={`/work/${item.caseStudy}`}>{d.caseStudy}</Button>}
            <Link
              href="/#ask"
              onClick={close}
              className="inline-flex min-h-11 items-center border-b border-current px-1 text-button font-medium"
            >
              {d.ask}
            </Link>
          </div>

          <nav
            aria-label="More experience"
            className="sticky bottom-0 mt-auto flex items-center justify-between gap-4 border-t border-line bg-surface py-4"
          >
            <button type="button" onClick={() => go(items.indexOf(prev))} className="min-h-11 text-left text-body">
              ← Prev<span className="max-md:sr-only">: {prev.role}</span>
            </button>
            <span className="shrink-0 font-pixel text-pixel">
              {pad(item.n)} / {pad(item.of)}
            </span>
            <button type="button" onClick={() => go(items.indexOf(next))} className="min-h-11 text-right text-body">
              Next<span className="max-md:sr-only">: {next.role}</span> →
            </button>
          </nav>
        </div>
      </div>
    </dialog>
  );
}
