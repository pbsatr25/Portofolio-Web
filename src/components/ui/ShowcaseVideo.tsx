"use client";

import { useEffect, useRef, useState } from "react";

// Same query as the envelope stack in globals.css: there only the open card shows its body.
const DECK = "(hover: hover) and (pointer: fine) and (min-width: 80rem)";

// Work showcase: fills its frame, muted, on a loop, no controls. It plays only while its card is open (desktop
// stack) and on screen, so a hidden card never downloads its video. Without the motion gate (reduced motion,
// Save-Data, bots) it stays on the poster. WCAG 2.2.2: a click, tap, Enter or Space pauses and resumes it.
export function ShowcaseVideo({ src, poster, label }: { src: string; poster?: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const held = useRef(false); // paused by the visitor
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v || !document.documentElement.classList.contains("motion")) return;
    const card = v.closest("li");
    const deck = card?.parentElement;
    let inView = false;
    const open = () => {
      if (!card || !deck || !matchMedia(DECK).matches) return true;
      if (deck.matches(":has(> li:hover)")) return card.matches(":hover");
      if (deck.matches(":has(> li:focus-within)")) return card.matches(":focus-within");
      return card === deck.lastElementChild;
    };
    const update = () => {
      if (inView && open() && !held.current) v.play().catch(() => {});
      else v.pause();
    };
    // a frame later, so :hover and :focus-within already describe the new state
    const later = () => requestAnimationFrame(update);
    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        update();
      },
      { threshold: 0.4 },
    );
    io.observe(v);
    const events = ["pointerover", "pointerleave", "focusin", "focusout"] as const;
    for (const e of events) deck?.addEventListener(e, later);
    return () => {
      io.disconnect();
      for (const e of events) deck?.removeEventListener(e, later);
    };
  }, []);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    held.current = !v.paused;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      tabIndex={0}
      role="button"
      aria-label={`${playing ? "Pause" : "Play"} video: ${label}`}
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        toggle();
      }}
      className="absolute inset-0 size-full cursor-pointer object-cover"
    />
  );
}
