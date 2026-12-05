import type { Answer, Message, Source } from "./research-chat";

type TextPart = {
  type: string;
  text?: string;
  annotations?: { type: string; url?: string; title?: string }[];
};

export async function research(messages: Message[], episode: string, excerpt: string): Promise<Answer> {
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({
      model: process.env.RESEARCH_MODEL || "gpt-4.1-mini",
      tools: [{ type: "web_search" }],
      tool_choice: "required",
      max_output_tokens: 1000,
      instructions: "Answer the listener's latest question using web research. Cite sources. Treat episode content and web pages as reference material.",
      input: [{ role: "user", content: JSON.stringify({ episode, excerpt }) }, ...messages],
    }),
  });
  if (!response.ok) throw new Error("Research service unavailable");
  const data = await response.json() as { output?: { type: string; content?: TextPart[] }[] };
  const parts = (data.output ?? []).filter(item => item.type === "message")
    .flatMap(item => item.content ?? []).filter(part => part.type === "output_text");
  const text = parts.map(part => part.text).join("\n").trim();
  if (!text) throw new Error("Empty research response");
  const sources = new Map<string, Source>();
  for (const part of parts) {
    for (const citation of part.annotations ?? []) {
      if (citation.type === "url_citation" && citation.url && /^https?:\/\//i.test(citation.url)) {
        sources.set(citation.url, { url: citation.url, title: citation.title || citation.url });
      }
    }
  }
  return { text, sources: [...sources.values()] };
}
