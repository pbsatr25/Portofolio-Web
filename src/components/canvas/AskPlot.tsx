"use client";

import { useEffect, useRef } from "react";
import plot from "@/content/generated/rag-plot.json";
import { ask } from "@/content/ask";
import type { ChatResponse } from "@/lib/rag/types";

// Ask my CV embedding plot (PRD §Ask my CV): every CV chunk at its PCA position (built at ingest), the question Q
// and the chunks the answer cites, lit and linked. Canvas 2D, not WebGL: squares and lines in an orthographic view
// need no 3D engine. It covers the static SVG + alt text, which stays in the DOM for no-JS, bots and Save-Data.
// Motion: a slow sway (off for reduced motion); drag rotates 1:1 with momentum; Q glides to a new answer (expo.out).
export const ASK_RESULT = "ask:result"; // window CustomEvent<ChatResponse>, sent by AskChat

const PITCH = 0.52; // rad, camera tilt
const BASE_YAW = Math.PI / 4; // dim 1 to the lower right, dim 2 to the lower left, as in the Figma plot
const SWAY = 0.3; // rad, auto sway amplitude
const SWAY_PERIOD = 16; // s
const GLIDE = 0.42; // s, Q to its new position
const AXIS = 1.12; // axis length past the unit cube
const LABELS = ["1", "2", "3", "4"]; // up to matchCount cited chunks

const ids = plot.chunks.map((c) => c.id);
const pts = plot.chunks.map((c) => c.p as number[]);

type Shown = { hits: number[]; q: number[] | null };
function shown(res: ChatResponse): Shown {
  const hits = res.citations.map((c) => ids.indexOf(c.id)).filter((i) => i >= 0);
  // The server-rendered sample has no query point: sit Q among the chunks it cites.
  const q =
    res.query ??
    (hits.length ? [0, 1, 2].map((k) => hits.reduce((s, i) => s + pts[i][k], 0) / hits.length + 0.04) : null);
  return { hits, q };
}

export function AskPlot() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    const html = document.documentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Save-Data and bots (motion gate off without reduced motion) keep the static image.
    if (!canvas || !ctx || !pts.length || (!html.classList.contains("motion") && !reduced)) return;

    const css = getComputedStyle(html);
    const token = (n: string) => css.getPropertyValue(`--color-${n}`).trim();
    const c = { ink: token("ink"), muted: token("ink-muted"), accent: token("accent"), line: token("line") };
    const font = getComputedStyle(canvas).fontFamily;

    let state = shown(ask.sample);
    const q = { from: state.q ?? [0.5, 0.5, 0.5], to: state.q, t: 1 };
    let yaw = 0, // user offset from drag
      vel = 0, // rad/s, momentum after release
      clock = 0,
      w = 0,
      h = 0,
      scale = 0,
      cx = 0,
      cy = 0;

    // Orthographic: centre the unit cube, turn about the vertical axis (dim 3), then tilt toward the camera.
    // Writes into `out` (no allocation in the frame loop).
    const out = { x: 0, y: 0 };
    const view = (x: number, y: number, z: number, a: number) => {
      const px = x - 0.5,
        py = y - 0.4,
        pz = z - 0.5;
      const x1 = px * Math.cos(a) - pz * Math.sin(a);
      const z1 = px * Math.sin(a) + pz * Math.cos(a);
      out.x = cx + x1 * scale;
      out.y = cy - (py * Math.cos(PITCH) - z1 * Math.sin(PITCH)) * scale;
      return out;
    };
    // plot dims → world: dim 1 = x, dim 3 = up, dim 2 = z
    const at = (p: ArrayLike<number>, a: number) => view(p[0], p[2], p[1], a);
    const line = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, a: number) => {
      const s = view(x0, y0, z0, a);
      ctx.moveTo(s.x, s.y);
      const e = view(x1, y1, z1, a);
      ctx.lineTo(e.x, e.y);
    };
    const square = (x: number, y: number, s: number) =>
      ctx.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s);
    const qNow = [0, 0, 0];

    const resize = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // fit the swaying cube plus axis labels: ~1.95 units wide, ~1.85 tall, origin side taller than the front
      scale = Math.min((w - 90) / 1.95, (h - 40) / 1.85);
      cx = w / 2;
      cy = h / 2 + 0.12 * scale;
    };

    const draw = () => {
      const a = BASE_YAW + yaw + (reduced ? 0 : SWAY * Math.sin((clock / SWAY_PERIOD) * Math.PI * 2));
      const small = w < 360;
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${small ? 9 : 11}px ${font}`;
      ctx.textBaseline = "middle";

      // grid: floor, and level lines on the two back walls
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 4; i++) {
        const t = i / 4;
        line(t, 0, 0, t, 0, 1, a);
        line(0, 0, t, 1, 0, t, a);
        if (i) {
          line(0, t, 0, 0, t, 1, a);
          line(0, t, 0, 1, t, 0, a);
        }
      }
      ctx.stroke();

      // axes + labels
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      line(0, 0, 0, AXIS, 0, 0, a);
      line(0, 0, 0, 0, AXIS, 0, a);
      line(0, 0, 0, 0, 0, AXIS, a);
      ctx.stroke();
      ctx.fillStyle = c.muted;
      ctx.textAlign = "center";
      let s = view(AXIS + 0.12, 0, 0, a);
      ctx.fillText("DIM 1", s.x, s.y + 8);
      s = view(0, 0, AXIS + 0.12, a);
      ctx.fillText("DIM 2", s.x, s.y + 8);
      s = view(0, AXIS + 0.07, 0, a);
      ctx.fillText("DIM 3", s.x, s.y);

      // Q glides to its target
      if (q.to) {
        const k = q.t >= 1 ? 1 : 1 - Math.pow(2, -10 * q.t); // expo.out
        for (let i = 0; i < 3; i++) qNow[i] = q.from[i] + (q.to[i] - q.from[i]) * k;
      }

      // drop lines to the floor for Q and the cited chunks, then Q → chunk links
      ctx.strokeStyle = c.ink;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      for (const i of state.hits) line(pts[i][0], pts[i][2], pts[i][1], pts[i][0], 0, pts[i][1], a);
      if (q.to) line(qNow[0], qNow[2], qNow[1], qNow[0], 0, qNow[1], a);
      ctx.stroke();
      ctx.setLineDash([]);
      if (q.to && state.hits.length) {
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (const i of state.hits) {
          const p = at(qNow, a);
          ctx.moveTo(p.x, p.y);
          const e = at(pts[i], a);
          ctx.lineTo(e.x, e.y);
        }
        ctx.stroke();
      }

      // every chunk, then the cited ones on top with their number, then Q
      ctx.fillStyle = c.muted;
      for (let i = 0; i < pts.length; i++) {
        if (state.hits.includes(i)) continue;
        const p = at(pts[i], a);
        square(p.x, p.y, small ? 5 : 7);
      }
      ctx.textAlign = "left";
      for (let n = 0; n < state.hits.length; n++) {
        const p = at(pts[state.hits[n]], a);
        ctx.fillStyle = c.accent;
        square(p.x, p.y, small ? 8 : 11);
        ctx.fillStyle = c.ink;
        ctx.fillText(LABELS[n], p.x + 9, p.y - 9);
      }
      if (q.to) {
        const p = at(qNow, a);
        ctx.fillStyle = c.ink;
        square(p.x, p.y, small ? 11 : 15);
        ctx.textAlign = "right";
        ctx.fillText("Q", p.x - 11, p.y - 11);
      }
    };

    // Frame loop runs only while visible; with reduced motion only while something moves (a drag or a glide).
    let raf = 0,
      last = 0,
      visible = false,
      dragging = false;
    const moving = () => !reduced || dragging || Math.abs(vel) > 0.01 || q.t < 1;
    const frame = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      if (!dragging) {
        clock += dt;
        yaw += vel * dt;
        vel *= Math.pow(0.04, dt); // momentum fades over ~1 s
      }
      q.t = Math.min(1, q.t + dt / GLIDE);
      draw();
      raf = visible && !document.hidden && moving() ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      if (!raf && visible && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    const onResult = (e: Event) => {
      const next = shown((e as CustomEvent<ChatResponse>).detail);
      q.from = q.to ? [...qNow] : (next.q ?? q.from);
      q.to = next.q;
      q.t = reduced ? 1 : 0;
      state = next;
      wake();
      if (reduced) draw();
    };

    // Drag: horizontal only, 1:1 while down; vertical touch movement still scrolls the page (touch-action: pan-y).
    let px = 0,
      pt = 0;
    const down = (e: PointerEvent) => {
      dragging = true;
      vel = 0;
      px = e.clientX;
      pt = e.timeStamp;
      canvas.setPointerCapture(e.pointerId);
      wake();
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const d = (e.clientX - px) * 0.01;
      yaw += d;
      vel = reduced ? 0 : d / Math.max(0.008, (e.timeStamp - pt) / 1000);
      px = e.clientX;
      pt = e.timeStamp;
    };
    const up = () => {
      dragging = false;
    };

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible) wake();
    });
    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    const onVisibility = () => !document.hidden && wake();
    resize();
    draw();
    canvas.style.opacity = "1"; // drawn: cover the static image
    io.observe(canvas);
    ro.observe(canvas);
    addEventListener(ASK_RESULT, onResult);
    document.addEventListener("visibilitychange", onVisibility);
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      removeEventListener(ASK_RESULT, onResult);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="absolute inset-0 size-full cursor-grab touch-pan-y bg-bg font-pixel opacity-0 transition-opacity duration-[420ms] ease-expo-out active:cursor-grabbing"
    />
  );
}
