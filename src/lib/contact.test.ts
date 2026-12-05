import { describe, expect, it, vi } from "vitest";
import { parseContact, sendContact } from "./contact";

const valid = {
  name: "Ayu from Acme",
  email: "ayu@company.com",
  topic: "Full-time role",
  message: "We are building a RAG assistant.",
};

describe("contact form", () => {
  it("accepts a filled form and trims it", () => {
    expect(parseContact({ ...valid, name: "  Ayu  " })).toEqual({ ok: true, data: { ...valid, name: "Ayu" } });
  });

  it("names every field that needs fixing", () => {
    const r = parseContact({ name: " ", email: "ayu@", topic: "Crypto pump", message: "hi" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["email", "message", "name", "topic"]);
  });

  it("rejects oversized input and line breaks in the name (no header injection)", () => {
    expect(parseContact({ ...valid, message: "x".repeat(2001) }).ok).toBe(false);
    expect(parseContact({ ...valid, name: "Ayu\nBcc: a@b.c" }).ok).toBe(false);
  });

  it("sends plain text to the owner with the visitor as Reply-To, key in the header", async () => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () =>
      Response.json({ id: "1" }),
    );
    await expect(sendContact("key", "me@x.com", "Portfolio <a@b.c>", valid, fetchMock)).resolves.toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init!.headers as Record<string, string>).authorization).toBe("Bearer key");
    const body = JSON.parse(init!.body as string);
    expect(body).toMatchObject({ to: ["me@x.com"], reply_to: "ayu@company.com" });
    expect(body.subject).toBe("Full-time role — Ayu from Acme");
    expect(body.text).toContain("We are building a RAG assistant.");
    expect(body.html).toBeUndefined(); // text only: visitor input is never rendered as HTML
  });

  it("reports a failed send instead of throwing", async () => {
    const fail = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
      async () => new Response("no", { status: 422 }),
    );
    await expect(sendContact("key", "me@x.com", "a@b.c", valid, fail)).resolves.toBe(false);
  });
});
