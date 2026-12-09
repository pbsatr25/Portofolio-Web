"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { keychain } from "@/content/profile";
import { afterIntro } from "@/lib/intro";

// Hero keychain. The poster (a still of the same model and framing) is the image for everyone and stays for reduced
// motion, Save-Data, bots and no WebGL; with the motion gate on, the live 3D keychain loads over it. The charms are
// real links placed over the poster: keyboard and no-JS users get the same destinations, and a tap on a live charm
// clicks its link (so Lenis scrolls there as for any anchor).
const Keychain = dynamic(() => import("@/components/canvas/Keychain"), { ssr: false });
// framing tuner for ?overlay=1; NODE_ENV is inlined at build time, so production bundles drop it
const Tuner =
  process.env.NODE_ENV === "production" ? () => null : dynamic(() => import("./KeychainTuner"), { ssr: false });

// Charm boxes on the poster (% of the box), measured from public/media/keychain-poster.webp; same order as content.
const HOTSPOTS: CSSProperties[] = [
  { left: "6%", top: "20.8%", width: "25.7%", height: "14.6%" },
  { left: "11%", top: "39.2%", width: "31.2%", height: "25.2%" },
  { left: "44%", top: "32.2%", width: "34.9%", height: "67.6%" },
  { left: "58.7%", top: "35.2%", width: "33%", height: "27%" },
];

const webgl = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};

export function HeroKeychain({ className = "" }: { className?: string }) {
  const [on, setOn] = useState(false);
  const [live, setLive] = useState(false);
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const callout = useRef<HTMLParagraphElement>(null);
  const onReady = useCallback(() => setLive(true), []);
  const onTap = useCallback((i: number) => links.current[i]?.click(), []);

  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !document.documentElement.classList.contains("motion")) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setOn(true);
      io.disconnect();
    });
    // not before the intro ends: building the scene blocks the main thread and froze the loader's dissolve on phones.
    // The WebGL check waits too: a page's first context starts up the GPU side, up to ~300 ms of main thread at load.
    const cancel = afterIntro(() => {
      if (webgl()) io.observe(el);
    });
    return () => {
      cancel();
      io.disconnect();
    };
  }, []);

  return (
    <div ref={box} data-keychain className={`aspect-[105/178] ${className}`}>
      {/* LCP candidate: the poster, at the size the live keychain will take over */}
      <Image
        src="/media/keychain-poster.webp"
        alt={keychain.alt}
        fill
        preload
        // below xl the box is at most 170vw tall (Intro) × 105/178 ≈ 100vw wide; 120vw fetched a size up for nothing
        sizes="(min-width: 1280px) 55vw, 100vw"
        className={`object-contain transition-opacity duration-500 ${live ? "opacity-0" : ""}`}
      />
      <ul aria-label="Keychain">
        {keychain.charms.map((c, i) =>
          c.href ? (
            <li key={c.node}>
              <a
                ref={(a) => {
                  links.current[i] = a;
                }}
                href={c.href}
                aria-label={c.label}
                style={HOTSPOTS[i]}
                className={`absolute focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent ${live ? "pointer-events-none" : ""}`}
              />
            </li>
          ) : null,
        )}
      </ul>
      {on && <Keychain onReady={onReady} onTap={onTap} callout={callout} />}
      {on && <Tuner />}
      <p
        ref={callout}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 -mt-4 ml-8 bg-ink px-3 py-1.5 text-small whitespace-nowrap text-on-dark opacity-0 transition-opacity duration-200 max-xl:hidden"
      />
      {live && (
        <p aria-hidden className="absolute top-[20%] right-[32%] font-pixel text-pixel max-xl:hidden">
          {keychain.hint}
        </p>
      )}
    </div>
  );
}
