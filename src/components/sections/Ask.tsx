import Image from "next/image";
import { ask } from "@/content/ask";
import { AskChat } from "./AskChat";
import { AskPlot } from "@/components/canvas/AskPlot";
import { PixelDivider } from "@/components/motion/PixelDivider";

// Plot labels over the exported plot (437 × 360 crop), as % of that box.
const plotLabels = [
  { t: "dim 1", x: 74.8, y: 87.8, muted: true },
  { t: "dim 2", x: 14.9, y: 87.8, muted: true },
  { t: "dim 3", x: 52.2, y: 14.4, muted: true },
  { t: "Q", x: 47.4, y: 50.6 },
  { t: "1", x: 61.3, y: 49.2 },
  { t: "2", x: 41.6, y: 48.1 },
  { t: "3", x: 46.9, y: 68.3 },
];

// Left column: the plot (static SVG + alt, covered by the live canvas once drawn). The live card (AskChat) talks to POST /api/chat and starts on a server-rendered sample.
export function AskMyCV() {
  return (
    <section data-stack data-ground="light" id="ask" aria-labelledby="ask-title" className="relative bg-bg">
      <PixelDivider color="bg" seed={41} />
      <div className="relative z-2 mx-auto flex max-w-page flex-col gap-10 px-5 py-28 xl:flex-row xl:gap-6 xl:px-10 xl:py-48">
        <div className="flex flex-col gap-6 xl:w-[437px] xl:shrink-0">
          <h2 id="ask-title" className="text-statement font-medium">
            {ask.title}
          </h2>
          <p className="text-body text-ink-muted">{ask.description}</p>
          <figure className="relative aspect-[437/360] w-full max-w-[437px] overflow-hidden">
            <Image
              src="/media/ask-plot.svg"
              alt={ask.plotAlt}
              width={437}
              height={420}
              unoptimized
              className="w-full"
            />
            <div aria-hidden className="font-pixel text-pixel">
              {plotLabels.map((l) => (
                <span
                  key={l.t}
                  className={`absolute ${l.muted ? "text-ink-muted" : "text-ink"}`}
                  style={{ left: `${l.x}%`, top: `${l.y}%` }}
                >
                  {l.t}
                </span>
              ))}
            </div>
            <AskPlot />
          </figure>
        </div>

        <AskChat />
      </div>
    </section>
  );
}
