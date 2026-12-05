"use client";

import { useState, type FormEvent } from "react";
import type { Answer, Message, Source } from "@/lib/research-chat";
import styles from "./research-chat.module.css";

type Turn = Message & { sources?: Source[] };

export function ResearchChat({ episode, excerpt }: { episode: string; excerpt: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!question.trim() || busy) return;
    const next: Turn[] = [...turns, { role: "user", content: question.trim() }];
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          episode: episode.slice(0, 500), excerpt: excerpt.slice(0, 2000),
          messages: next.slice(-9).map(({ role, content }) => ({ role, content: content.slice(0, 8000) })),
        }),
      });
      const result: Answer & { error?: string } = await response.json();
      if (!response.ok) throw new Error(result.error || "Research failed.");
      setTurns([...next, { role: "assistant", content: result.text, sources: result.sources }]);
      setQuestion("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Research failed.");
    } finally {
      setBusy(false);
    }
  }

  return <details className={styles.panel}>
    <summary>Research chat</summary>
    <div aria-live="polite">
      {turns.map((turn, index) => <article key={index}>
        <strong>{turn.role === "user" ? "You" : "Research"}</strong>
        <p>{turn.content}</p>
        {turn.sources?.map(source => <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}</a>)}
      </article>)}
    </div>
    <form onSubmit={submit}>
      <label>Ask about this episode
        <textarea value={question} maxLength={2000} disabled={busy} onChange={event => setQuestion(event.target.value)} />
      </label>
      <button disabled={busy || !question.trim()}>{busy ? "Researching…" : "Ask"}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  </details>;
}
