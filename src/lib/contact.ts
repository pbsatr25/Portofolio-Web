// Contact form: validation (trust boundary, runs on the server) and delivery through Resend's REST API (plain
// fetch, no SDK). The visitor's text is sent as plain text only, never as HTML.
import { contact } from "@/content/profile";

export type ContactField = "name" | "email" | "topic" | "message";
export type ContactData = Record<ContactField, string>;
export type ContactParse = { ok: true; data: ContactData } | { ok: false; errors: Partial<Record<ContactField, true>> };

export const LIMITS = { name: 100, email: 254, message: 2000, minMessage: 10 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseContact(input: Partial<Record<ContactField, unknown>>): ContactParse {
  const get = (k: ContactField) => (typeof input[k] === "string" ? (input[k] as string).trim() : "");
  const data: ContactData = { name: get("name"), email: get("email"), topic: get("topic"), message: get("message") };
  const errors: Partial<Record<ContactField, true>> = {};
  // a line break in the name could smuggle headers into the subject line
  if (!data.name || data.name.length > LIMITS.name || /[\r\n]/.test(data.name)) errors.name = true;
  if (data.email.length > LIMITS.email || !EMAIL.test(data.email)) errors.email = true;
  if (!contact.form.topic.options.includes(data.topic)) errors.topic = true;
  if (data.message.length < LIMITS.minMessage || data.message.length > LIMITS.message) errors.message = true;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, data };
}

export async function sendContact(
  key: string,
  to: string,
  from: string,
  d: ContactData,
  fetcher: (url: string, init?: RequestInit) => Promise<Response> = fetch,
): Promise<boolean> {
  try {
    const r = await fetcher("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: d.email,
        subject: `${d.topic} — ${d.name}`,
        text: `${d.message}\n\n— ${d.name} <${d.email}>\nSent from the portfolio contact form.`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return r.ok;
  } catch {
    return false;
  }
}
