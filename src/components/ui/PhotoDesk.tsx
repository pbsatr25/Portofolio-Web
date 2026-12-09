"use client";

import Image from "next/image";
import { useRef } from "react";

// Where each photo starts on the desk (% of the desk) and its tilt; a 4th photo reuses the first spot, and so on.
const SPOTS = [
  { left: "4%", top: "2%", tilt: "-rotate-3" },
  { left: "41%", top: "18%", tilt: "rotate-3" },
  { left: "10%", top: "40%", tilt: "-rotate-2" },
];

type Photo = { src: string; alt: string; w: number; h: number };

// Photos scattered on a desk: drag one to move it (1:1 with the pointer, kept inside the desk); the one you grab
// comes to the front and wiggles while held (globals.css). The frame takes the photo's own ratio (w × h). Purely a
// rearrangement, so nothing is lost without it: every photo keeps its alt text.
// shortcut: positions are pixels, so a resize can leave a photo partly off the desk until it is dragged again.
export function PhotoDesk({ photos }: { photos: Photo[] }) {
  const desk = useRef<HTMLUListElement>(null);
  const top = useRef(photos.length);
  const drag = useRef<{ id: number; x: number; y: number; minX: number; maxX: number; minY: number; maxY: number }>(
    null,
  );

  const down = (e: React.PointerEvent<HTMLLIElement>) => {
    const el = e.currentTarget;
    const box = desk.current?.getBoundingClientRect();
    if (!box || e.button) return;
    e.preventDefault(); // no native image drag or text selection
    el.setPointerCapture(e.pointerId);
    el.style.zIndex = String(++top.current);
    el.dataset.dragging = "";
    const r = el.getBoundingClientRect();
    const x = Number(el.dataset.x ?? 0);
    const y = Number(el.dataset.y ?? 0);
    // allowed travel from the photo's offset at the start of the drag, so its box stays inside the desk
    drag.current = {
      id: e.pointerId,
      x: e.clientX - x,
      y: e.clientY - y,
      minX: x + box.left - r.left,
      maxX: x + box.right - r.right,
      minY: y + box.top - r.top,
      maxY: y + box.bottom - r.bottom,
    };
  };

  const move = (e: React.PointerEvent<HTMLLIElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const x = Math.min(d.maxX, Math.max(d.minX, e.clientX - d.x));
    const y = Math.min(d.maxY, Math.max(d.minY, e.clientY - d.y));
    const el = e.currentTarget;
    el.dataset.x = String(x);
    el.dataset.y = String(y);
    el.style.translate = `${x}px ${y}px`;
  };

  const up = (e: React.PointerEvent<HTMLLIElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
  };

  return (
    <ul ref={desk} data-photo-desk className="relative aspect-4/3 w-full md:aspect-auto md:min-h-0 md:flex-1">
      {photos.map((p, k) => {
        const spot = SPOTS[k % SPOTS.length];
        return (
          <li
            key={p.src}
            data-photo
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            style={{ left: spot.left, top: spot.top, zIndex: k + 1 }}
            className={`absolute ${p.h > p.w ? "w-[32%] md:w-[40%]" : "w-[46%] md:w-[55%]"} cursor-grab touch-none select-none data-dragging:cursor-grabbing`}
          >
            <div
              data-frame
              className={`border border-line bg-surface p-2 transition-transform duration-200 ease-out in-data-dragging:scale-[1.03] ${spot.tilt}`}
            >
              <Image
                src={p.src}
                alt={p.alt}
                width={p.w}
                height={p.h}
                draggable={false}
                sizes="(min-width: 768px) 22vw, 50vw"
                className="block h-auto w-full bg-photo-bg"
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
