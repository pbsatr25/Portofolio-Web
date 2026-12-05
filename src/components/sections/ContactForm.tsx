"use client";

import { useActionState, useState, type FormEvent } from "react";
import { sendMessage, type ContactState } from "@/app/actions/contact";
import { contact } from "@/content/profile";
import { buttonClasses } from "@/components/ui/Button";
import { ArrowIcon } from "@/components/ui/icons";
import { LIMITS, type ContactField } from "@/lib/contact";

// Contact form (Figma "Or write it here"). Posts to a Server Action, so it also works without JS; the server
// re-validates everything. Errors show only after a field is left, clear on the first corrective keystroke, and
// the submit button is never disabled: a click on an incomplete form points at the first field to fix.
const f = contact.form;
const fields = ["name", "email", "message"] as const;
const field =
  "w-full border border-dark-line bg-dark-raised px-4 text-body text-on-dark placeholder:text-on-dark-muted aria-invalid:border-on-dark";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, { status: "idle" });
  // client verdict per field; undefined falls back to the server's (no-JS path, or rules the browser misses)
  const [errs, setErrs] = useState<Partial<Record<ContactField, boolean>>>({});
  const invalid = (k: ContactField) => errs[k] ?? !!state.errors?.[k];
  const set = (k: string, bad: boolean) => setErrs((e) => ({ ...e, [k]: bad }));
  const v = state.values;

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (pending) return e.preventDefault();
    const bad = fields.filter((k) => !(e.currentTarget.elements.namedItem(k) as HTMLInputElement).validity.valid);
    setErrs(Object.fromEntries(bad.map((k) => [k, true])));
    if (bad.length) {
      e.preventDefault();
      (e.currentTarget.elements.namedItem(bad[0]) as HTMLElement).focus();
    }
  };
  const live = {
    onBlur: (e: { target: HTMLInputElement | HTMLTextAreaElement }) => set(e.target.name, !e.target.validity.valid),
    // cleared on the first corrective keystroke, not on focus: submit focuses the first bad field to show its error
    onInput: (e: { currentTarget: HTMLInputElement | HTMLTextAreaElement }) => set(e.currentTarget.name, false),
  };
  // The slot always takes one line, so an error appearing on blur never pushes the Send button away from a
  // finger that is already tapping it (on mobile the blur fires on the tap itself).
  const error = (k: ContactField, text: string) => (
    <p id={`contact-${k}-error`} className="min-h-5 text-small text-on-dark">
      {invalid(k) && text}
    </p>
  );
  const a11y = (k: ContactField) => ({
    id: `contact-${k}`,
    name: k,
    "aria-invalid": invalid(k) || undefined,
    "aria-describedby": invalid(k) ? `contact-${k}-error` : undefined,
  });
  const message = { sent: f.sent, failed: f.failed, limited: f.limited, notLive: f.notLive }[
    state.status as "sent" | "failed" | "limited" | "notLive"
  ];

  return (
    <form action={action} onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="contact-name" className="text-small text-on-dark-muted">
            {f.name.label}
          </label>
          <input
            {...a11y("name")}
            {...live}
            defaultValue={v?.name}
            required
            maxLength={LIMITS.name}
            autoComplete="name"
            enterKeyHint="next"
            placeholder={f.name.placeholder}
            className={`${field} min-h-12`}
          />
          {error("name", f.name.error)}
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="contact-email" className="text-small text-on-dark-muted">
            {f.email.label}
          </label>
          <input
            {...a11y("email")}
            {...live}
            defaultValue={v?.email}
            type="email"
            required
            maxLength={LIMITS.email}
            pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            placeholder={f.email.placeholder}
            className={`${field} min-h-12`}
          />
          {error("email", f.email.error)}
        </div>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-small text-on-dark-muted">{f.topic.label}</legend>
        <div className="flex flex-wrap gap-2">
          {f.topic.options.map((o, i) => (
            <label key={o} className="cursor-pointer">
              <input
                type="radio"
                name="topic"
                value={o}
                defaultChecked={v?.topic ? v.topic === o : i === 0}
                className="peer sr-only"
              />
              <span className="flex min-h-11 items-center border border-dark-line px-4 text-small peer-checked:border-accent peer-checked:bg-accent peer-checked:text-on-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                {o}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor="contact-message" className="text-small text-on-dark-muted">
          {f.message.label}
        </label>
        <textarea
          {...a11y("message")}
          {...live}
          defaultValue={v?.message}
          required
          minLength={LIMITS.minMessage}
          maxLength={LIMITS.message}
          rows={6}
          placeholder={f.message.placeholder}
          className={`${field} min-h-40 resize-y py-3`}
        />
        {error("message", f.message.error)}
      </div>

      {/* honeypot: off-screen, out of the tab order, ignored by screen readers; bots fill it */}
      <div aria-hidden className="absolute -left-[9999px]">
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p role="status" className="text-small text-on-dark empty:hidden">
        {message}
      </p>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-small text-on-dark-muted">{f.note}</p>
        <button
          type="submit"
          aria-busy={pending}
          className={buttonClasses("accent", "w-full justify-between sm:w-auto")}
        >
          {pending ? f.sending : f.submit}
          <ArrowIcon />
        </button>
      </div>
    </form>
  );
}
