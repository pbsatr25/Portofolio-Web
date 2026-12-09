"use client";

import Image from "next/image";
import { useState } from "react";
import { createPortal } from "react-dom";
import { KEYCHAIN_VIEW, tuneKeychainView, type KeychainViewKey } from "@/lib/keychain";

// Dev only, with ?overlay=1: the design (public/design-ref.png, git-ignored copy of design/) as a ghost over the page
// and live controls for the keychain framing. The live keychain reads KEYCHAIN_VIEW every frame; "Copy config" gives
// the numbers to paste into src/lib/keychain.ts. Not in production builds (see HeroKeychain).
const FIELDS = [
  { key: "fov", min: 15, max: 60, step: 1 },
  { key: "scale", min: 0.5, max: 2, step: 0.01 },
  { key: "posX", min: -1, max: 1, step: 0.01 },
  { key: "posY", min: -1, max: 1, step: 0.01 },
  { key: "rotY", min: -1, max: 1, step: 0.01 },
  { key: "exposure", min: 0.3, max: 2, step: 0.01 },
] as const satisfies readonly { key: KeychainViewKey; min: number; max: number; step: number }[];

export default function KeychainTuner() {
  const [on] = useState(() => new URLSearchParams(location.search).has("overlay"));
  const [ghost, setGhost] = useState(40);
  const [view, setView] = useState({ ...KEYCHAIN_VIEW });
  const [copied, setCopied] = useState(false);
  if (!on) return null;

  const set = (key: KeychainViewKey, value: number) => {
    tuneKeychainView(key, value);
    setView({ ...KEYCHAIN_VIEW });
    setCopied(false);
  };
  const config = JSON.stringify(view, (k, v: unknown) => (k === "rev" ? undefined : v));

  return createPortal(
    <>
      <Image
        src="/design-ref.png"
        alt=""
        width={1440}
        height={960}
        unoptimized
        className="pointer-events-none fixed inset-x-0 top-0 z-40 h-auto w-full"
        style={{ opacity: ghost / 100 }}
      />
      <form
        aria-label="Keychain framing"
        onSubmit={(e) => e.preventDefault()}
        className="fixed right-4 bottom-4 z-60 flex w-72 flex-col gap-2 bg-ink p-4 text-small text-on-dark"
      >
        <label className="flex items-center justify-between gap-3">
          Design {ghost}%
          <input type="range" min={0} max={80} value={ghost} onChange={(e) => setGhost(+e.target.value)} />
        </label>
        {FIELDS.map(({ key, min, max, step }) => (
          <label key={key} className="flex items-center justify-between gap-3">
            {key} {view[key].toFixed(2)}
            <input
              name={key}
              type="range"
              min={min}
              max={max}
              step={step}
              value={view[key]}
              onChange={(e) => set(key, +e.target.value)}
            />
          </label>
        ))}
        <button
          type="button"
          className="mt-2 bg-on-dark px-3 py-2 text-ink"
          onClick={() => navigator.clipboard.writeText(config).then(() => setCopied(true))}
        >
          {copied ? "Copied" : "Copy config JSON"}
        </button>
      </form>
    </>,
    document.body,
  );
}
