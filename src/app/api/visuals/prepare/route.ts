import { prepareVisualSequence, validateCues } from "@/lib/ai-visuals";

export const maxDuration = 75;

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
  try {
    const moments = await prepareVisualSequence(title, cues);
    return Response.json({ moments });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Visual preparation failed. Try again.";
    return Response.json({ error: message }, { status: 503 });
  }
}
