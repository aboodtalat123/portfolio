"use client";
import { useState, type FormEvent } from "react";
import { projectDestination } from "../../../../lib/destination";
import type { Locale } from "../../../../lib/knowledge";

type Source = {id:string,title:string,url:string};
type Reply = {answer:string,sources:Source[],navigation?:{kind:string,target:string,label:string}};
type Turn = {role:"user"|"assistant",content:string,sourceIds?:string[]};

export default function Assistant({locale,slug}: {locale:Locale,slug:string}) {
  const [question,setQuestion] = useState("");
  const [turns,setTurns] = useState<Turn[]>([]);
  const [reply,setReply] = useState<Reply>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState(false);
  const ar = locale === "ar";
  async function ask(event: FormEvent) {
    event.preventDefault();
    if (busy || !question.trim()) return;
    setBusy(true);
    setError(false);
    setReply(undefined);
    try {
      const response = await fetch("/api/v1/assistant", {method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({question,language:locale,path:`/work/${slug}`,history:turns.slice(-6)}),
        signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw new Error();
      const result: Reply = await response.json();
      setReply(result);
      setTurns([...turns, {role:"user",content:question}, {role:"assistant",content:result.answer.slice(0,700),
        sourceIds:result.sources.map(source=>source.id)}]);
      setQuestion("");
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  const target = reply?.navigation?.kind === "openProject" && projectDestination(reply.navigation.target, locale);
  return <section aria-labelledby="assistant-title">
    <h2 id="assistant-title">{ar ? "اسأل المساعد" : "Ask the assistant"}</h2>
    <form onSubmit={ask}>
      <label htmlFor="question">{ar ? "سؤالك" : "Question"}</label>
      <input id="question" maxLength={500} value={question} onChange={event=>setQuestion(event.target.value)} required />
      <button disabled={busy}>{ar ? "إرسال" : "Send"}</button>
    </form>
    <div role="status">{busy && (ar ? "جارٍ الرد…" : "Waiting for a reply…")}
      {error && (ar ? "المساعد غير متاح الآن." : "Assistant unavailable right now.")}
      {reply && <p>{reply.answer}</p>}
    </div>
    {reply?.sources.map(source => {
      const url = projectDestination(source.url, locale);
      return url && <p key={source.id}><a href={url}>{source.title}</a></p>;
    })}
    {target && <a data-navigation href={target}>{reply?.navigation?.label}</a>}
  </section>;
}
