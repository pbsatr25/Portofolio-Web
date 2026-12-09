// Still of the live hero keychain → public/media/keychain-poster.webp (the LCP image and the reduced-motion /
// no-WebGL keychain). Same model, same framing as the canvas, and its first frame (the rest pose: the idle sway fades
// in from zero), so the swap from poster to 3D does not jump.
// Run after scripts/export-keychain.py, against a running build: node scripts/capture-keychain-poster.mjs http://localhost:3100
import { chromium } from "@playwright/test";
import { writeFileSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1.5,
  userAgent:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
});
await ctx.addInitScript(() => {
  sessionStorage.setItem("pbs-seen", "1"); // skip the loader
  // keep the WebGL frame readable after it is shown, so it can be copied below (this capture only)
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, opts) {
    return get.call(this, type, type.startsWith("webgl") ? { ...opts, preserveDrawingBuffer: true } : opts);
  };
});
const page = await ctx.newPage();
// A stopped clock, stepped one frame at a time until the 3D keychain is live: the still is its first frame, whenever
// the shaders finish compiling (a fixed wait caught the idle sway at a different angle on every run).
await page.clock.install({ time: 0 });
await page.goto(base, { waitUntil: "domcontentloaded" });
for (let ok = false; !ok;)
  ok = await page.clock.pauseAt(await page.evaluate(() => Date.now() + 250)).then(
    () => true,
    () => false,
  );
const live = () =>
  page.evaluate(() => !!document.querySelector("[data-keychain] img")?.classList.contains("opacity-0"));
for (const t0 = Date.now(); !(await live());) {
  if (Date.now() - t0 > 120_000) throw new Error("the 3D keychain never went live");
  await page.clock.runFor(16);
  await page.waitForTimeout(30);
}
await page.waitForTimeout(800); // layout and resize observers settle (real time)...
await page.clock.runFor(16); // ...then one frame at that size
// the part of the canvas over the box (the canvas overhangs the box so a swung charm is not cut at its edge); read
// from WebGL, not screenshotted: the box is taller than the viewport and never "stable" while scrolled into view
const webp = await page.evaluate(() => {
  const k = document.querySelector("[data-keychain]");
  const gl = k.querySelector("canvas");
  const b = k.getBoundingClientRect(),
    r = gl.getBoundingClientRect(),
    s = gl.width / r.width;
  const c = document.createElement("canvas");
  c.width = Math.round(b.width * s);
  c.height = Math.round(b.height * s);
  c.getContext("2d").drawImage(
    gl,
    (b.left - r.left) * s,
    (b.top - r.top) * s,
    c.width,
    c.height,
    0,
    0,
    c.width,
    c.height,
  );
  return c.toDataURL("image/webp", 0.82).split(",")[1];
});
writeFileSync("public/media/keychain-poster.webp", Buffer.from(webp, "base64"));
console.log("wrote public/media/keychain-poster.webp");
await browser.close();
