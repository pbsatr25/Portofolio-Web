import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = ["/", "/cv", "/work/antistun"];

for (const route of routes) {
  test(`${route}: no serious a11y violations, no console errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto(route);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("home HTML carries the h1 and every section's text", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("Prihastomo Budi Satrio");
    for (const text of [
      "I BUILD AI",
      "About me",
      "pgvector",
      "Ask my CV",
      "Prompt",
      "Read the case study",
      "Head of Software",
      "Awards & certificates",
      "SAY HELLO",
    ]) {
      await expect(page.getByText(text).first()).toBeAttached();
    }
    for (const slug of ["antistun", "shardfall", "rdk-1447h", "iku-chatbot", "nusaplan", "berbagi-bites", "sia-ugn"]) {
      await expect(page.locator(`a[href="/work/${slug}"]`).first()).toBeAttached();
    }
  });

  test("keychain charms are links to their sections", async ({ page }) => {
    await page.goto("/");
    const keychain = page.locator("[data-keychain]");
    await expect(keychain.getByRole("img")).toHaveAttribute("alt", /keychain/);
    await expect(keychain.getByRole("link", { name: "About me" })).toHaveAttribute("href", "/#about");
    await expect(keychain.getByRole("link", { name: "Work" })).toHaveAttribute("href", "/#work");
  });

  test("experience files lead to their details on /cv", async ({ page }) => {
    await page.goto("/");
    await page.locator('[data-exp-open="antistun"]').click({ position: { x: 24, y: 16 } }); // lower part sits under the next file
    await expect(page).toHaveURL(/\/cv#antistun$/);
    await expect(page.locator("#antistun")).toContainText("Presented the project at PIMNAS 39.");
  });

  test("a case study lists what I built", async ({ page }) => {
    await page.goto("/work/sia-ugn");
    await expect(page.getByRole("heading", { name: "What I built" })).toBeVisible();
    await expect(page.getByText("Course registration (KRS)")).toBeVisible();
    // the same showcase as the Work card: video with its poster, or the mockup image
    await expect(page.locator('video[src="/work/sia-ugn/showcase.mp4"]')).toHaveAttribute("poster", /sia-ugn/);
    await page.goto("/work/nusaplan");
    await expect(page.getByRole("img", { name: /NusaPlan landing page/ })).toBeVisible();
  });

  test("a case study links back to work and out to the live site", async ({ page }) => {
    await page.goto("/work/antistun");
    await expect(page.getByRole("link", { name: "Back to work" })).toHaveAttribute("href", "/#work");
    const live = page.getByRole("link", { name: /Visit live site/ });
    await expect(live).toHaveAttribute("href", "https://website-antistun.vercel.app/");
    await expect(live).toHaveAttribute("target", "_blank");
    // no repo given for Antistun, so no dead button
    await expect(page.getByRole("link", { name: /View source code/ })).toHaveCount(0);
  });

  test("home HTML stays small enough to hydrate and lay out quickly", async ({ page }) => {
    await page.goto("/");
    // Lighthouse flags pages over 1,500 elements; the pixel dividers alone once added ~6,800 (one <rect> per cell)
    expect(await page.evaluate(() => document.querySelectorAll("*").length)).toBeLessThan(1500);
  });

  test("the page is no wider than the screen", async ({ page }) => {
    await page.goto("/");
    // clientWidth, not innerWidth: a phone widens innerWidth to the overflow and zooms the whole page out
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    );
  });
});

test("unknown case study returns a real 404", async ({ request }) => {
  expect((await request.get("/work/nope")).status()).toBe(404);
});

for (const height of [900, 960]) {
  test(`hero pixels stay clear of the wordmark and the name (height ${height})`, async ({ page }) => {
    await page.setViewportSize({ width: page.viewportSize()!.width, height });
    await page.emulateMedia({ reducedMotion: "reduce" }); // the resting layout, not the intro's rising lines
    await page.goto("/");
    const hits = await page.evaluate(async () => {
      await document.fonts.ready; // measured in the real fonts, as seen
      const hero = document.querySelector("[data-intro-root]")!;
      // width of the text itself, height of its line box (the inline box of a 300 px wordmark runs far past the glyphs)
      const text = [...hero.querySelectorAll("[data-line], h1 span")].map((e) => {
        const range = document.createRange();
        range.selectNodeContents(e);
        const { left, right } = range.getBoundingClientRect();
        const { top, bottom } = e.getBoundingClientRect();
        return { left, right, top, bottom };
      });
      return [...hero.querySelectorAll<HTMLElement>("[data-float]")]
        .filter((p) => p.checkVisibility())
        .filter((p) => {
          const a = p.getBoundingClientRect();
          return text.some((t) => a.left < t.right && a.right > t.left && a.top < t.bottom && a.bottom > t.top);
        })
        .map((p) => p.getAttribute("style"));
    });
    expect(hits).toEqual([]);
  });
}

test("reduced motion: page renders all sections", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("main > section")).toHaveCount(9);
  await context.close();
});

test.describe("with motion (regular browser UA, so the motion gate is on)", () => {
  test.use({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
  });

  test("constellation: a moving field with a mouse, only the tap ring on touch", async ({ page, isMobile }) => {
    // painted pixels on the constellation canvas (0 when it is not in the page yet)
    const painted = () =>
      page.evaluate(() => {
        const c = document.querySelector<HTMLCanvasElement>("[data-ground] > canvas");
        const data = c?.getContext("2d")?.getImageData(0, 0, c.width, c.height).data ?? [];
        let n = 0;
        for (let i = 3; i < data.length; i += 4) if (data[i] > 0) n++;
        return n;
      });
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 7000 });
    await page.waitForTimeout(300);
    if (!isMobile) {
      expect(await painted()).toBeGreaterThan(0);
      return;
    }
    expect(await painted()).toBe(0);
    await page.touchscreen.tap(20, 300);
    await expect.poll(painted).toBeGreaterThan(0);
    await expect.poll(painted, { timeout: 4000 }).toBe(0); // the ring fades and the loop stops
  });

  test("loader clears within 7 s, intro is visible, nothing overflows, no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/motion/);
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 7000 });
    await expect(page.locator("h1")).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    // the bottom of the page is reachable (Contact is taller than a screen since the form, so check the footer)
    await expect(page.locator("footer")).toBeInViewport({ timeout: 10000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
      0,
    );
    expect(errors).toEqual([]);
  });

  test("statement: every line stays on screen while the section is pinned", async ({ page }) => {
    // A laptop-height viewport: the section is taller than the screen here, which is where the bug showed.
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 720 });
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 9000 });
    await expect(page.locator("html")).toHaveClass(/intro-done/);
    await page.waitForTimeout(800); // let ScrollTrigger's post-loader refresh and the Lenis reset finish
    // scroll into the middle of the pin (measured in normal flow, with the sticky stacking switched off)
    await page.evaluate(() => {
      const spacer = document.querySelector("[data-statement-pin]")!.closest(".pin-spacer") as HTMLElement;
      const stack = spacer.closest("[data-stack]") as HTMLElement;
      stack.style.position = "static";
      const y = spacer.getBoundingClientRect().top + scrollY + spacer.offsetHeight / 2 - innerHeight / 2;
      stack.style.position = "";
      scrollTo(0, y);
    });
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            [...document.querySelectorAll("[data-statement-line]")].filter((el) => {
              const r = el.getBoundingClientRect();
              return r.top < 0 || r.bottom > innerHeight;
            }).length,
        ),
      )
      .toBe(0);
  });

  test("a link to /#play lands on Play once the loader is done, and the page still scrolls", async ({ page }) => {
    await page.goto("/#play");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 9000 });
    await expect
      .poll(() => page.evaluate(() => Math.round(document.querySelector("#play")!.getBoundingClientRect().top)))
      .toBe(0);
    const y = await page.evaluate(() => scrollY);
    await page.evaluate((y) => scrollTo(0, y - 1500), y);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(y - 1000);
  });

  test("tapping the photo charm of the 3D keychain scrolls to About", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 9000 });
    await expect(page.locator("[data-keychain] canvas")).toBeAttached({ timeout: 15000 });
    const box = (await page.locator("[data-keychain]").getByRole("link", { name: "About me" }).boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); // the link is under the canvas
    await expect
      .poll(() => page.evaluate(() => Math.round(document.querySelector("#about")!.getBoundingClientRect().top)))
      .toBe(0);
  });

  test("the keychain stays put in the hero while the page scrolls (no parallax drop)", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 9000 });
    await expect(page.locator("html")).toHaveClass(/intro-done/);
    await page.waitForTimeout(1500); // the keychain's drop-in intro tween
    // offset from the wordmark: both live in the sticky hero, so it must not change with scroll
    const offset = () =>
      page.evaluate(
        () =>
          document.querySelector("[data-keychain]")!.getBoundingClientRect().top -
          document.querySelector("h1")!.getBoundingClientRect().top,
      );
    const before = await offset();
    await page.evaluate(() => scrollTo(0, innerHeight * 0.5));
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
    await page.waitForTimeout(600); // Lenis + scrub settle
    expect(Math.abs((await offset()) - before)).toBeLessThan(2);
  });

  test("on a phone, nothing listens to touches in a way that makes a swipe wait for JS", async ({ page, isMobile }) => {
    if (!isMobile) return; // touch only
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 9000 });
    await expect(page.locator("[data-keychain] canvas")).toBeAttached({ timeout: 15000 });
    await page.evaluate(() => document.querySelector("#about")!.scrollIntoView());
    await expect(page.locator("[data-lanyard] canvas")).toBeAttached({ timeout: 15000 });
    // A non-passive touchstart/touchmove on window or document makes the browser wait for the main thread (busy with
    // WebGL) before every scroll; drags rely on touch-action instead.
    const cdp = await page.context().newCDPSession(page);
    const blocking: string[] = [];
    for (const target of ["window", "document"]) {
      const { result } = await cdp.send("Runtime.evaluate", { expression: target });
      const { listeners } = await cdp.send("DOMDebugger.getEventListeners", { objectId: result.objectId! });
      for (const l of listeners)
        if (/^touch(start|move)$/.test(l.type) && !l.passive) blocking.push(`${target} ${l.type}`);
    }
    expect(blocking).toEqual([]);
  });

  test("the 3D scenes are built only after the intro, so the loader and the entrance never freeze", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const w = window as Window & { glEarly?: boolean };
      const early = () => !document.documentElement.classList.contains("intro-end");
      new MutationObserver(() => {
        if (early() && document.querySelector("[data-keychain] canvas, #about canvas")) w.glEarly = true;
      }).observe(document, { subtree: true, childList: true });
      // the WebGL support check too: a page's first context starts up the GPU side, up to ~300 ms of main thread
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: [string, unknown?]) {
        if (args[0].startsWith("webgl") && early()) w.glEarly = true;
        return getContext.apply(this, args);
      } as typeof getContext;
    });
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 9000 });
    await expect(page.locator("[data-keychain] canvas")).toBeAttached({ timeout: 15000 });
    expect(await page.evaluate(() => (window as Window & { glEarly?: boolean }).glEarly ?? false)).toBe(false);
  });

  test("a section covered by the next ones leaves the screen, so its 3D stops drawing", async ({ page }) => {
    // count WebGL draw calls (only the keychain and the lanyard use WebGL)
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype;
      const { drawElements, drawArrays } = gl;
      const w = window as Window & { draws?: number };
      w.draws = 0;
      gl.drawElements = function (...a: Parameters<typeof drawElements>) {
        w.draws = (w.draws ?? 0) + 1;
        return drawElements.apply(this, a);
      };
      gl.drawArrays = function (...a: Parameters<typeof drawArrays>) {
        w.draws = (w.draws ?? 0) + 1;
        return drawArrays.apply(this, a);
      };
    });
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 9000 });
    await expect(page.locator("[data-keychain] canvas")).toBeAttached({ timeout: 15000 });
    await page.evaluate(() => document.querySelector("#about")!.scrollIntoView());
    await expect(page.locator("[data-lanyard] canvas")).toBeAttached({ timeout: 15000 });
    await page.evaluate(() => document.querySelector("#contact")!.scrollIntoView());
    // Sticky sections pile up under the one on screen. A covered one must leave the pile (go off screen), or the phone
    // keeps compositing it and its WebGL keeps drawing underneath, and its stale pixels show through the next section.
    const bottom = (sel: string) =>
      page.evaluate((s) => document.querySelector(s)!.getBoundingClientRect().bottom, sel);
    await expect.poll(() => bottom("[data-stack]")).toBeLessThanOrEqual(0); // the hero
    await expect.poll(() => bottom("#about")).toBeLessThanOrEqual(0);
    await page.waitForTimeout(1000); // render loops see they are off screen
    const draws = () => page.evaluate(() => (window as Window & { draws?: number }).draws ?? 0);
    const before = await draws();
    await page.waitForTimeout(1500);
    expect(await draws()).toBe(before);
  });

  test("only the 3D on screen draws: the lanyard waits below the hero, the keychain stops under About", async ({
    page,
  }) => {
    // count WebGL draw calls per scene; two scenes drawing at once starved a mid-range phone's GPU (Oppo Reno4 video)
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype;
      const { drawElements, drawArrays } = gl;
      const w = window as Window & { draws?: Record<string, number> };
      w.draws = { keychain: 0, lanyard: 0 };
      const count = (c: WebGL2RenderingContext) => {
        const canvas = c.canvas as HTMLCanvasElement;
        w.draws![canvas.closest("[data-keychain]") ? "keychain" : "lanyard"]++;
      };
      gl.drawElements = function (...a: Parameters<typeof drawElements>) {
        count(this);
        return drawElements.apply(this, a);
      };
      gl.drawArrays = function (...a: Parameters<typeof drawArrays>) {
        count(this);
        return drawArrays.apply(this, a);
      };
    });
    const drawsIn = async (ms: number) => {
      const get = () => page.evaluate(() => ({ ...(window as Window & { draws?: Record<string, number> }).draws! }));
      const a = await get();
      await page.waitForTimeout(ms);
      const b = await get();
      return { keychain: b.keychain - a.keychain, lanyard: b.lanyard - a.lanyard };
    };
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 9000 });
    await expect(page.locator("[data-keychain] canvas")).toBeAttached({ timeout: 15000 });
    await expect(page.locator("[data-lanyard] canvas")).toBeAttached({ timeout: 15000 }); // built early, below the hero
    await page.waitForTimeout(500);
    const atHero = await drawsIn(1500);
    expect(atHero.keychain).toBeGreaterThan(0);
    expect(atHero.lanyard).toBe(0); // About starts right at the bottom edge: not on screen yet

    // About slides over the hero, which stays stuck underneath until it leaves the pile a screen later
    await page.evaluate(() =>
      scrollTo(0, document.querySelector<HTMLElement>("header[data-stack]")!.offsetHeight + innerHeight * 0.3),
    );
    await expect
      .poll(() => page.evaluate(() => document.querySelector("#about")!.getBoundingClientRect().top))
      .toBeLessThan(0);
    await expect(page.locator("header[data-stack]")).not.toHaveClass(/stack-past/);
    await page.waitForTimeout(1000);
    const underAbout = await drawsIn(1500);
    expect(underAbout.lanyard).toBeGreaterThan(0);
    expect(underAbout.keychain).toBe(0);
  });

  test("loader shows once per session", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 7000 });
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/loading/);
  });

  test("work showcase plays on its own, a click pauses it, a closed card's video stays unloaded", async ({
    page,
    isMobile,
  }) => {
    // headless Chromium draws this page at a few frames per second (software WebGL), with or without the video,
    // so every step here waits on slow frames
    test.slow();
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 9000 });
    const front = page.locator('video[src*="antistun"]');
    // instant, not the page's smooth scroll, so the stacked sections do not move under the pointer
    await front.evaluate((v) => v.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect.poll(() => front.evaluate((v: HTMLVideoElement) => !v.paused), { timeout: 15000 }).toBe(true);
    await expect(front).not.toHaveAttribute("controls");
    await front.click();
    await expect.poll(() => front.evaluate((v: HTMLVideoElement) => v.paused), { timeout: 15000 }).toBe(true);
    // desktop stack: the IKU card is closed (only its tab shows), so its video is never fetched
    if (!isMobile) {
      expect(await page.locator('video[src*="iku"]').evaluate((v: HTMLVideoElement) => v.readyState)).toBe(0);
    }
  });
});

test.describe("game", () => {
  // Reduced motion: no loader and no stacked sections, so the test exercises the game itself.
  test.use({ reducedMotion: "reduce" });

  test("Prompt Defender: Play opens the game, a click fires, Esc closes and returns focus", async ({ page }) => {
    await page.goto("/#play");
    const play = page.getByRole("button", { name: "Play game" });
    await play.click();
    const dialog = page.getByRole("dialog", { name: "Prompt Defender" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Start" }).click();

    const ammo = dialog.locator('[aria-label$="citations"]');
    await expect(ammo).toHaveAttribute("aria-label", "12 of 18 citations");
    const box = (await dialog.locator("canvas").boundingBox())!;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 3);
    await expect(ammo).toHaveAttribute("aria-label", "11 of 18 citations");

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(play).toBeFocused();
  });
});

test.describe("Experience", () => {
  test.use({ reducedMotion: "reduce" });

  test("on a phone, a snapped folder keeps the page margin instead of touching the screen edge", async ({
    page,
    isMobile,
  }) => {
    if (!isMobile) return; // the track only scrolls below xl
    await page.goto("/#experience");
    const track = page.locator("[data-exp-track]");
    await track.evaluate((el) => el.scrollTo({ left: 1 })); // a position, not a direction: snap picks the nearest resting point
    const offset = () =>
      page.evaluate(() =>
        Math.round(
          document.querySelector("[data-folder]")!.getBoundingClientRect().left -
            document.querySelector("#experience-title")!.getBoundingClientRect().left,
        ),
      );
    await expect.poll(offset).toBe(0);
  });

  test("a file opens its details, Next swaps them, Esc closes back on the file", async ({ page }) => {
    await page.goto("/#experience");
    // before hydration a file is a plain link to /cv (the no-JS fallback), so wait for the scripts first
    await page.waitForLoadState("networkidle");
    const file = page.locator('[data-exp-open="antistun"]');
    await file.click({ position: { x: 24, y: 16 } }); // lower part sits under the next file
    const dialog = page.getByRole("dialog", { name: "Head of Software" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Presented the project at PIMNAS 39.");
    await dialog.getByRole("button", { name: /^Next/ }).click();
    await expect(page.getByRole("dialog", { name: "AI Engineer & Frontend" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(file).toBeFocused();
  });

  test("a photo in the popup drags, comes to the front and stays on the desk", async ({ page }) => {
    await page.goto("/#experience");
    await page.waitForLoadState("networkidle");
    await page.locator('[data-exp-open="antistun"]').click({ position: { x: 24, y: 16 } });
    const dialog = page.locator("dialog[open]");
    const desk = await dialog.locator("[data-photo-desk]").boundingBox();
    const photo = dialog.locator("[data-photo]").last(); // the top one, so the press lands on it
    await expect(photo.locator("img")).toBeVisible();
    const a = await photo.boundingBox();
    if (!desk || !a) throw new Error("no desk or photo box");
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(a.x + a.width / 2 + i * 80, a.y + a.height / 2 + i * 80);
    await page.mouse.up();
    const b = await photo.boundingBox();
    if (!b) throw new Error("no photo box");
    expect(b.x).toBeGreaterThan(a.x + 20); // it moved
    expect(b.x + b.width).toBeLessThanOrEqual(desk.x + desk.width + 1); // and stopped at the desk's edge
    expect(b.y + b.height).toBeLessThanOrEqual(desk.y + desk.height + 1);
    expect(Number(await photo.evaluate((el) => el.style.zIndex))).toBeGreaterThan(3); // grabbed one on top
  });
});

test.describe("Contact form", () => {
  test.use({ reducedMotion: "reduce" });

  // Only the incomplete path: a valid send would email for real when RESEND_API_KEY is set.
  test("an incomplete form points at what to fix, and Send stays under the finger", async ({ page }) => {
    await page.goto("/#contact");
    const form = page.locator("#contact form");
    const send = form.getByRole("button", { name: "Send message" });
    const top = () => send.evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
    await form.getByLabel("Your email").fill("ayu@");
    const before = await top();
    await send.click(); // the email blur fires on this tap; its error must not move the button
    await expect(form.getByLabel("Your name")).toBeFocused();
    await expect(page.locator("#contact-name-error")).toHaveText("Add your name so I know who is writing.");
    await expect(page.locator("#contact-email-error")).toHaveText("Enter an email like name@company.com.");
    await expect(form.getByLabel("Your name")).toHaveAttribute("aria-invalid", "true");
    expect(await top()).toBe(before);
    await form.getByLabel("Your name").pressSequentially("A");
    await expect(page.locator("#contact-name-error")).toBeEmpty(); // cleared on the first keystroke
  });
});

test.describe("Ask my CV", () => {
  // Reduced motion keeps the section static; the API is mocked (no key in CI).
  test.use({ reducedMotion: "reduce" });

  const answer = {
    answer: "I built the RAG assistant on Gemini.",
    mode: "grounded",
    citations: [
      { index: 1, id: "x", source: "Head of Software — Antistun", text: "Antistun > Gemini + pgvector", score: 0.82 },
    ],
    retrieved: { total: 26, used: 1, ms: 340 },
  };

  test("asks a question and shows the cited answer", async ({ page }) => {
    let sent: { message: string } | null = null;
    await page.route("**/api/chat", async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ json: answer });
    });
    await page.goto("/#ask");
    const card = page.locator("[data-ask-card]");
    await expect(card).toContainText("PIMNAS 39"); // server-rendered sample before any question
    await card.getByLabel("Your question").fill("Apa yang kamu bangun di Antistun?");
    await card.getByRole("button", { name: "Ask" }).click();
    await expect(card.getByRole("log")).toHaveText("I built the RAG assistant on Gemini.");
    await expect(card.getByRole("listitem")).toContainText("Head of Software — Antistun");
    await expect(card).toContainText("Retrieved 1 of 26 chunks in 340 ms");
    expect(sent!.message).toBe("Apa yang kamu bangun di Antistun?");
    await expect(card.getByLabel("Your question")).toBeFocused();
  });

  test("labels off-topic chat, and explains rate limits and a closed API", async ({ page }) => {
    const replies = [
      {
        status: 200,
        json: {
          ...answer,
          answer: "Diaduk dong.",
          mode: "chat",
          citations: [],
          retrieved: { total: 26, used: 0, ms: 120 },
        },
      },
      { status: 429, json: { error: "Too many questions.", retryAfter: 42 } },
      { status: 503, json: { error: "Ask my CV is not live yet." } },
    ];
    await page.route("**/api/chat", (route) => {
      const r = replies.shift()!;
      return route.fulfill({ status: r.status, json: r.json });
    });
    await page.goto("/#ask");
    const card = page.locator("[data-ask-card]");
    const ask = async (q: string) => {
      await card.getByLabel("Your question").fill(q);
      await card.getByRole("button", { name: "Ask" }).click();
    };
    await ask("Bubur diaduk atau tidak?");
    await expect(card).toContainText("Light chat · not from my CV");
    await expect(card.getByRole("log")).toContainText("Diaduk dong.");
    await ask("lagi");
    await expect(card.getByRole("alert")).toContainText("Try again in 42 s");
    await ask("lagi");
    await expect(card.getByRole("alert")).toContainText("not live yet");
    await expect(card.getByRole("log")).toContainText("PIMNAS 39"); // falls back to the sample
  });
});
