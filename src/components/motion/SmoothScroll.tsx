"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

// Lenis on GSAP's ticker so ScrollTrigger and smooth scroll share one frame loop. Skipped when the motion gate is off.
// Touch screens get no Lenis at all: even with syncTouch off it listens to touchstart/touchmove non-passively on
// window, so every swipe waits for the (WebGL-busy) main thread before the page may scroll.
export function SmoothScroll() {
  useEffect(() => {
    const html = document.documentElement;
    if (!html.classList.contains("motion")) return;
    const lenis = matchMedia("(hover: none)").matches
      ? null
      : new Lenis({ lerp: 0.1, syncTouch: false, anchors: true, autoRaf: false });
    const raf = (time: number) => lenis?.raf(time * 1000);
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(raf);
    }
    // timelines (the loader) follow the wall clock even when frames drop, on every device
    gsap.ticker.lagSmoothing(0);

    // A page opened on /#section while the loader holds the page (overflow: hidden) never gets the browser's
    // anchor jump, and Lenis is left mid-"scroll", overriding every native scroll after it. Once the page is
    // free, land on the hash (or stay put) immediately, which also resets Lenis.
    const settle = () => {
      const el = location.hash ? document.querySelector(location.hash) : null;
      if (lenis) lenis.scrollTo(el ? location.hash : scrollY, { immediate: true, force: true });
      else el?.scrollIntoView();
    };
    let mo: MutationObserver | undefined;
    if (html.classList.contains("loading")) {
      mo = new MutationObserver(() => {
        if (html.classList.contains("loading")) return;
        mo?.disconnect();
        requestAnimationFrame(settle);
      });
      mo.observe(html, { attributes: true, attributeFilter: ["class"] });
    } else requestAnimationFrame(settle);

    return () => {
      mo?.disconnect();
      gsap.ticker.remove(raf);
      lenis?.destroy();
    };
  }, []);
  return null;
}
