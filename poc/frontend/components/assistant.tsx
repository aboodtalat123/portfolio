"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { assistantDestination, type DestinationManifest } from "../lib/destination";
import type { Locale } from "../lib/knowledge";

type Source = { id: string; title: string; url: string };
type Reply = { answer: string; sources: Source[]; navigation?: { kind: string; target: string; label: string } };
type Turn = { role: "user" | "assistant"; content: string; sourceIds?: string[] };
type Failure = "stale" | "unavailable" | "limited";

const copy = {
  en: {
    title: "Ask the assistant", label: "Question", placeholder: "Ask about a project or engineering decision",
    send: "Send", waiting: "Waiting for a reply…", sources: "Portfolio sources",
    stale: "This knowledge version is out of date. Refresh to retry.",
    unavailable: "Assistant unavailable right now. You can retry your question.",
    limited: "You’ve reached the short-term limit. Wait a minute and try again.",
  },
  ar: {
    title: "اسأل المساعد", label: "سؤالك", placeholder: "اسأل عن مشروع أو قرار هندسي",
    send: "إرسال", waiting: "جارٍ إعداد الرد…", sources: "مصادر من البورتفوليو",
    stale: "تغيّرت نسخة المعلومات. حدّث الصفحة وأعد المحاولة.",
    unavailable: "المساعد غير متاح حاليًا. يمكنك إعادة إرسال سؤالك.",
    limited: "وصلت إلى حد الأسئلة المتتالية. انتظر دقيقة ثم أعد المحاولة.",
  },
};

export default function Assistant({ locale, path, version, destinations, headingId }: {
  locale: Locale; path: string; version: string; destinations: DestinationManifest; headingId?: string;
}) {
  const t = copy[locale];
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [reply, setReply] = useState<Reply>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Failure>();
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = question.trim();
    if (active.current || !text) return;
    const controller = new AbortController();
    active.current = controller;
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    setBusy(true);
    setError(undefined);
    setReply(undefined);
    const fragment = window.location.hash.slice(1);
    const section = /^[a-z][a-z0-9-]*$/.test(fragment) && document.getElementById(fragment)?.closest("main")
      ? fragment : undefined;
    try {
      const response = await fetch("/api/v1/assistant", {
        method: "POST", signal: controller.signal,
        headers: { "Content-Type": "application/json", "X-Knowledge-Version": version },
        body: JSON.stringify({ question: text, language: locale, path, section, history: turns }),
      });
      if (response.status === 409 || response.status === 429) {
        setError(response.status === 409 ? "stale" : "limited");
        return;
      }
      if (!response.ok) throw new Error("Assistant unavailable");
      const result: Reply = await response.json();
      if (typeof result.answer !== "string" || !Array.isArray(result.sources)) throw new Error("Invalid reply");
      setReply(result);
      const user: Turn = { role: "user", content: text };
      const answer: Turn = { role: "assistant", content: result.answer.slice(0, 700), sourceIds: result.sources.map(source => source.id) };
      setTurns(previous => [...previous, user, answer].slice(-6));
      setQuestion("");
    } catch {
      setError("unavailable");
    } finally {
      window.clearTimeout(timeout);
      active.current = null;
      setBusy(false);
    }
  }

  const target = reply?.navigation && assistantDestination(reply.navigation.target, locale, destinations);
  const citations = (reply?.sources ?? []).flatMap(source => {
    const href = assistantDestination(source.url, locale, destinations);
    return href ? [{ ...source, href }] : [];
  });

  return <section className="assistant-shell" aria-labelledby={headingId ?? "assistant-title"}>
    {!headingId && <h2 id="assistant-title">{t.title}</h2>}
    <form className="assistant-composer" onSubmit={ask}>
      <label htmlFor="question">{t.label}</label>
      <div><input id="question" maxLength={500} value={question} placeholder={t.placeholder} autoComplete="off"
        dir="auto" onChange={event => setQuestion(event.target.value)} readOnly={busy} required />
        <button className="button button-primary" type="submit" disabled={busy}>{t.send}</button>
      </div>
    </form>
    <div className="assistant-feedback" role="status" aria-live="polite" aria-atomic="true">
      {busy && <p className="assistant-pending">{t.waiting}</p>}
      {error && <p className="assistant-error">{t[error]}</p>}
      {reply && <p className="assistant-answer" dir="auto">{reply.answer}</p>}
    </div>
    {citations.length > 0 && <nav aria-label={t.sources} className="assistant-citations">
      <span>{t.sources}</span><ul>{citations.map(source =>
        <li key={source.id}><a href={source.href}>{source.title}</a></li>)}</ul>
    </nav>}
    {target && <a className="button button-quiet assistant-target" data-navigation href={target}>{reply?.navigation?.label}</a>}
  </section>;
}
