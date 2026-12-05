"use server";

import { headers } from "next/headers";
import { profile } from "@/content/profile";
import { createLimiter } from "@/lib/rag/guard";
import { parseContact, sendContact, type ContactData, type ContactField } from "@/lib/contact";

export type ContactState = {
  status: "idle" | "sent" | "invalid" | "failed" | "limited" | "notLive";
  errors?: Partial<Record<ContactField, true>>;
  values?: Partial<ContactData>; // echoed back so a failed send keeps what the visitor typed
};

// shortcut: in-memory, per server instance; move to a shared store (e.g. Upstash) if spam gets through
const limit = createLimiter(3, 10);

export async function sendMessage(_: ContactState, form: FormData): Promise<ContactState> {
  const raw = Object.fromEntries(["name", "email", "topic", "message"].map((k) => [k, form.get(k)]));
  // Honeypot: a field people never see. Bots that fill it get a quiet "sent".
  if (form.get("company")) return { status: "sent" };

  const parsed = parseContact(raw);
  const values = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, typeof v === "string" ? v : ""]));
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors, values };

  const key = process.env.RESEND_API_KEY;
  if (!key) return { status: "notLive", values };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!limit(ip).ok) return { status: "limited", values };

  const ok = await sendContact(
    key,
    process.env.CONTACT_TO || profile.email,
    process.env.CONTACT_FROM || "Portfolio <onboarding@resend.dev>",
    parsed.data,
  );
  return ok ? { status: "sent" } : { status: "failed", values };
}
