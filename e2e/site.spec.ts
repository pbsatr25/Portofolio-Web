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
    for (const slug of ["antistun", "shardfall", "iku-chatbot", "egolek"]) {
      await expect(page.locator(`a[href="/work/${slug}"]`).first()).toBeAttached();
    }
  });

  test("experience files lead to their details on /cv", async ({ page }) => {
    await page.goto("/");
    await page.locator('[data-exp-open="antistun"]').click({ position: { x: 24, y: 16 } }); // lower part sits under the next file
    await expect(page).toHaveURL(/\/cv#antistun$/);
    await expect(page.locator("#antistun")).toContainText("Presented the project at PIMNAS 39.");
  });
});

test("unknown case study returns a real 404", async ({ request }) => {
  expect((await request.get("/work/nope")).status()).toBe(404);
});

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
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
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

  test("loader shows once per session", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-loader]")).toBeHidden({ timeout: 7000 });
    await page.reload();
    await expect(page.locator("html")).not.toHaveClass(/loading/);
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

  test("a file opens its details, Next swaps them, Esc closes back on the file", async ({ page }) => {
    await page.goto("/#experience");
    const file = page.locator('[data-exp-open="antistun"]');
    await file.click({ position: { x: 24, y: 16 } }); // lower part sits under the next file
    const dialog = page.getByRole("dialog", { name: "Head of Software" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Presented the project at PIMNAS 39.");
    await dialog.getByRole("button", { name: /^Next/ }).click();
    await expect(page.getByRole("dialog", { name: "Developer & Project Manager" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(file).toBeFocused();
  });
});

test("awards filter hides the other kinds, without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/#awards");
  const rows = page.locator("#awards [data-kind]");
  const total = await rows.count();
  await page.locator("#awards label", { hasText: "Courses" }).click();
  await expect(rows.filter({ visible: true })).toHaveCount(2);
  await page.locator("#awards label", { hasText: "All" }).click();
  await expect(rows.filter({ visible: true })).toHaveCount(total);
  await context.close();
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
