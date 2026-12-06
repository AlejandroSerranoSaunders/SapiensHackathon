import { randomUUID } from "node:crypto";
import { prepareVisualSequence, validateCues } from "@/lib/ai-visuals";

export const maxDuration = 75;

/** Report only whether AI is configured; never expose the secret key itself. */
export async function GET() {
  console.info("[visuals:prepare] configuration check", { configured: Boolean(process.env.OPENAI_API_KEY) });
  return Response.json(
    { configured: Boolean(process.env.OPENAI_API_KEY) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send a valid JSON request." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Send a valid JSON request." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const cues = validateCues(input.cues);
  if (!cues) return Response.json({ error: "Add a timestamped transcript with 1 to 700 passages (up to 100,000 characters)." }, { status: 400 });
  const title = typeof input.title === "string" ? input.title.slice(0, 160) : "Untitled episode";
  const requestId = randomUUID();
  const startedAt = Date.now();
  console.info("[visuals:prepare] started", {
    requestId,
    cueCount: cues.length,
    transcriptCharacters: cues.reduce((total, cue) => total + cue.text.length, 0),
    model: process.env.OPENAI_MODEL || "gpt-6-luna",
  });
  try {
    const result = await prepareVisualSequence(title, cues, requestId);
    console.info("[visuals:prepare] completed", {
      requestId,
      momentCount: result.moments.length,
      photoCount: result.photoCount,
      photoTarget: result.photoTarget,
      durationMs: Date.now() - startedAt,
    });
    return Response.json({ ...result, requestId }, { headers: { "x-request-id": requestId } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Visual preparation failed. Try again.";
    console.error("[visuals:prepare] failed", {
      requestId,
      durationMs: Date.now() - startedAt,
      errorName: error instanceof Error ? error.name : "UnknownError",
      message,
    });
    return Response.json({ error: message, requestId }, { status: 503, headers: { "x-request-id": requestId } });
  }
}
