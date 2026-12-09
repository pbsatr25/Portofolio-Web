// Still of the live hero keychain → public/media/keychain-poster.webp (the LCP image and the reduced-motion /
// no-WebGL keychain). Same model, same framing as the canvas, so the swap from poster to 3D does not jump.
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
await ctx.addInitScript(() => sessionStorage.setItem("pbs-seen", "1")); // skip the loader
const page = await ctx.newPage();
await page.goto(base);
await page.waitForSelector("[data-keychain] canvas", { timeout: 30_000 });
await page.waitForTimeout(1300); // intro entrance done; the idle sway is still fading in (≤ 1.6°)
// keep only the canvas: hide the rest of the page and the poster, clear every background behind it
await page.evaluate(() => {
  const k = document.querySelector("[data-keychain]");
  for (const e of document.querySelectorAll("body *"))
    if (!e.contains(k) && !k.contains(e)) e.style.visibility = "hidden";
  for (let e = k; e; e = e.parentElement) e.style.background = "transparent";
  document.documentElement.style.background = "transparent";
  for (const e of k.querySelectorAll("p, img")) e.style.visibility = "hidden";
  // on desktop the box bleeds past the hero (top, right, bottom): bring it in and let the hero show all of it
  k.style.top = "0";
  k.style.right = "auto";
  k.style.left = "0";
  k.closest("header").style.overflow = "visible";
});
const png = await page.locator("[data-keychain]").screenshot({ omitBackground: true });
const webp = await page.evaluate(async (b64) => {
  const img = new Image();
  img.src = `data:image/png;base64,${b64}`;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  c.getContext("2d").drawImage(img, 0, 0);
  return c.toDataURL("image/webp", 0.82).split(",")[1];
}, png.toString("base64"));
writeFileSync("public/media/keychain-poster.webp", Buffer.from(webp, "base64"));
console.log("wrote public/media/keychain-poster.webp");
await browser.close();
