import { isMessage } from "@/lib/research-chat";
import { research } from "@/lib/web-research";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.messages) || body.messages.length > 9 ||
      !body.messages.every(isMessage) || body.messages.at(-1)?.role !== "user" ||
      typeof body.episode !== "string" || body.episode.length > 500 ||
      typeof body.excerpt !== "string" || body.excerpt.length > 2000) {
    return Response.json({ error: "Enter a question and try again." }, { status: 400 });
  }
  if (!process.env.OPENAI_API_KEY) {
    return Response.json({ error: "Set OPENAI_API_KEY to enable research chat." }, { status: 503 });
  }
  try {
    return Response.json(await research(body.messages, body.episode, body.excerpt));
  } catch {
    return Response.json({ error: "Research is unavailable. Please try again." }, { status: 502 });
  }
}
