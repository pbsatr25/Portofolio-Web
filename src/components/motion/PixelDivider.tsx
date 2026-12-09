import { seededRandom } from "@/lib/random";

// Pixel dissolve on the leading edge of a section: pixels in the section's OWN ground (and grain) rise above its
// top, so when the section slides over the previous one (superposition) its edge dissolves into it instead of
// cutting it with a straight line. Cells stay square at a fixed size on any width: 24 px at ≥ 1280, 13 px below.
// Extra columns are generated and cropped (preserveAspectRatio "slice"). Decorative.
const fills = { bg: "fill-bg", surface: "fill-surface", dark: "fill-dark", accent: "fill-accent" } as const;
const grains = {
  light: { src: "/media/grain.png", opacity: 0.3 },
  dark: { src: "/media/grain.png", opacity: 0.6 },
  accent: { src: "/media/grain.png", opacity: 0.6 },
} as const;

// One entry per column: a solid run from the top (1–3 rows) and, sometimes, a stray pixel below the edge.
function columns(cols: number, seed: number) {
  const rand = seededRandom(seed);
  return Array.from({ length: cols }, (_, x) => {
    const depth = 1 + Math.floor(rand() * 3);
    return { x, depth, stray: rand() < 0.22 ? depth + 1 : 0 };
  });
}

function Grid({
  cols,
  cell,
  seed,
  grain,
  className,
}: {
  cols: number;
  cell: number;
  seed: number;
  grain?: keyof typeof grains;
  className: string;
}) {
  const id = `grain-${seed}-${cols}`;
  const tile = 144 / cell; // CSS grain tile is 144 px; viewBox units are cells
  // Static (PBS, Dec 2026), so every cell is one path instead of a <rect> each: ~6,800 fewer elements on the page
  // to send, hydrate and lay out. Cells never overlap, so one path with the grain's opacity matches the old rects.
  const d = columns(cols, seed)
    .map((c) => `M${c.x} 0h1v${c.depth}h-1z` + (c.stray ? `M${c.x} ${c.stray}h1v1h-1z` : ""))
    .join("");
  return (
    <svg
      viewBox={`0 0 ${cols} 5`}
      preserveAspectRatio="xMinYMin slice"
      className={`block w-full ${className}`}
      shapeRendering="crispEdges"
    >
      {grain && (
        <defs>
          <pattern id={id} patternUnits="userSpaceOnUse" width={tile} height={tile}>
            <image href={grains[grain].src} width={tile} height={tile} />
          </pattern>
        </defs>
      )}
      <path d={d} />
      {grain && <path d={d} fill={`url(#${id})`} opacity={grains[grain].opacity} />}
    </svg>
  );
}

export function PixelDivider({
  color,
  seed,
  grain,
}: {
  color: keyof typeof fills;
  seed: number;
  grain?: keyof typeof grains;
}) {
  // bottom-full: sits just above the section (1 px overlap hides sub-pixel seams), flipped so pixels point up.
  // z-5 keeps it over the previous section's avatar/content when sections aren't stacked (no motion).
  return (
    <div
      aria-hidden
      data-divider
      className={`pointer-events-none absolute inset-x-0 bottom-[calc(100%-1px)] z-5 -scale-y-100 ${fills[color]}`}
    >
      {/* 100 × 13 px covers up to 1300 px; 80 × 24 px covers up to 1920 px before cells start to grow. */}
      <Grid cols={100} cell={13} seed={seed} grain={grain} className="divider-mobile h-16.25 xl:hidden" />
      <Grid cols={80} cell={24} seed={seed} grain={grain} className="divider-desktop hidden h-30 xl:block" />
    </div>
  );
}
