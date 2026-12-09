"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ASK_RESULT } from "@/components/canvas/AskPlot";
import { ask } from "@/content/ask";
import { buttonClasses } from "@/components/ui/Button";
import { ArrowIcon } from "@/components/ui/icons";
import { MAX_HISTORY, MAX_MESSAGE, type ChatError, type ChatResponse, type ChatTurn } from "@/lib/rag/types";

// Ask my CV live card. Starts on the server-rendered sample answer, then talks to POST /api/chat.
// The answer is plain text (the server strips [n] markers and any markup); the cited chunks show as cards.
type State =
  | { kind: "idle" | "done"; res: ChatResponse }
  | { kind: "loading"; res: ChatResponse }
  | { kind: "error"; res: ChatResponse; message: string; retry: boolean };

const sample: ChatResponse = ask.sample;

export function AskChat() {
  const input = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [question, setQuestion] = useState(ask.sample.question);
  const [history, setHistory] = useState<ChatTurn[]>([]);
  const [state, setState] = useState<State>({ kind: "idle", res: sample });
  const busy = state.kind === "loading";
  // the plot in the other column lights up whatever answer is on screen
  useEffect(() => void dispatchEvent(new CustomEvent(ASK_RESULT, { detail: state.res })), [state.res]);

  async function send(message: string) {
    abort.current?.abort();
    const ctrl = (abort.current = new AbortController());
    setState((s) => ({ kind: "loading", res: s.res }));
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, history: history.slice(-MAX_HISTORY) }),
        signal: ctrl.signal,
      });
      const body = (await r.json().catch(() => ({ error: "" }))) as ChatResponse & ChatError;
      if (!r.ok) {
        const msg =
          r.status === 429 && body.retryAfter
            ? ask.errors.rateLimited(body.retryAfter)
            : r.status === 503 && body.error?.includes("not live")
              ? ask.errors.notLive
              : body.error || ask.errors.notLive;
        setState({ kind: "error", res: sample, message: msg, retry: r.status !== 400 && r.status !== 429 });
        return;
      }
      setState({ kind: "done", res: body });
      setHistory((h) =>
        [...h, { role: "user" as const, text: message }, { role: "model" as const, text: body.answer }].slice(
          -MAX_HISTORY,
        ),
      );
    } catch (e) {
      if ((e as Error).name === "AbortError") setState((s) => ({ kind: "idle", res: s.res }));
      else setState({ kind: "error", res: sample, message: ask.errors.notLive, retry: true });
    } finally {
      if (abort.current === ctrl) abort.current = null;
      input.current?.focus();
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (q && !busy) send(q);
  };

  const { res } = state;
  const mode = res.mode !== "grounded" ? ask.modes[res.mode] : null;

  return (
    <div
      data-ask-card
      className="flex flex-1 flex-col gap-6 bg-dark-raised p-5 text-on-dark xl:p-8"
      onKeyDown={(e) => e.key === "Escape" && abort.current?.abort()}
    >
      <form onSubmit={submit} className="flex flex-col gap-2">
        <label htmlFor="ask-question" className="font-pixel text-pixel text-on-dark-muted">
          {ask.label}
        </label>
        <div className="flex flex-col gap-2 border border-dark-line bg-dark p-2 sm:flex-row sm:items-center sm:gap-4 sm:pl-5">
          <input
            ref={input}
            id="ask-question"
            name="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={MAX_MESSAGE}
            placeholder={ask.placeholder}
            autoComplete="off"
            className="min-h-11 flex-1 bg-transparent px-3 text-lead outline-none placeholder:text-on-dark-muted sm:px-0"
          />
          <button
            type="submit"
            disabled={busy || !question.trim()}
            className={buttonClasses("accent", "disabled:opacity-60")}
          >
            {busy ? ask.busy : ask.submit}
            <ArrowIcon />
          </button>
        </div>
      </form>

      <p className="text-small text-on-dark-muted">{busy ? ask.searching : ask.status(res.retrieved)}</p>

      {res.citations.length > 0 && (
        // phones: one row that scrolls sideways, card by card; focusable so the keyboard can scroll it too
        <ol
          tabIndex={0}
          aria-label={ask.sources}
          className="-mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0"
        >
          {res.citations.map((c) => {
            const filled = Math.round(c.score * 10);
            return (
              <li
                key={c.index}
                className="relative flex w-[80%] shrink-0 snap-start flex-col gap-3 border border-dark-line bg-dark p-4 md:w-auto"
              >
                <div className="flex items-center gap-2">
                  <span aria-hidden className="flex gap-0.5">
                    {Array.from({ length: 10 }, (_, i) => (
                      <span
                        key={i}
                        data-cell
                        className={`size-2 ${i < filled ? "bg-accent-on-dark" : "bg-dark-line"}`}
                      />
                    ))}
                  </span>
                  <span className="font-pixel text-pixel">
                    <span className="sr-only">Score </span>
                    {c.score.toFixed(2)}
                  </span>
                </div>
                <p className="text-small">{c.text}</p>
                <p className="mt-auto text-small text-on-dark-muted">{c.source}</p>
              </li>
            );
          })}
        </ol>
      )}

      <div role="log" aria-live="polite" aria-busy={busy} className={busy ? "opacity-50" : undefined}>
        {/* off-topic and refused answers are labelled in words, not only set apart by colour */}
        {mode && <p className="mb-2 font-pixel text-pixel text-on-dark-muted">{mode}</p>}
        <p className="text-lead">{res.answer}</p>
      </div>

      {state.kind === "error" ? (
        <p role="alert" className="flex flex-wrap items-center gap-4 text-small text-on-dark-muted">
          {state.message}
          {state.retry && (
            <button type="button" onClick={() => send(question.trim())} className="min-h-11 underline">
              {ask.errors.retry}
            </button>
          )}
        </p>
      ) : (
        <p className="text-small text-on-dark-muted">{ask.suggestion}</p>
      )}
    </div>
  );
}
