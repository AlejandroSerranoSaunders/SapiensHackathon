export type Message = { role: "user" | "assistant"; content: string };
export type Source = { url: string; title: string };
export type Answer = { text: string; sources: Source[] };

export function isMessage(value: unknown): value is Message {
  if (!value || typeof value !== "object") return false;
  const message = value as Partial<Message>;
  return (message.role === "user" || message.role === "assistant") &&
    typeof message.content === "string" && message.content.trim().length > 0 &&
    message.content.length <= 8000;
}
