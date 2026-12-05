import { randomUUID } from "node:crypto";
import { generateExplorationBranch, validateCues } from "@/lib/ai-visuals";
import type { VisualMoment } from "@/lib/visual-template-moments";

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
  const current = input.currentMoment as Partial<VisualMoment> | undefined;
  const target = input.target as Record<string, unknown> | undefined;
  const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
  if (!cues || !current || typeof current.id !== "string" || typeof current.title !== "string" ||
      typeof current.start !== "number" || typeof current.end !== "number" || current.end <= current.start ||
      !target || typeof target.label !== "string" || typeof target.detail !== "string" ||
      typeof target.at !== "number" || target.at < current.start || target.at > current.end ||
      !prompt || prompt.length > 1200) {
    return Response.json({ error: "The exploration needs a selected visual, target, transcript, and prompt." }, { status: 400 });
  }
  const requestId = randomUUID();
  const startedAt = Date.now();
  console.info("[visuals:explore] started", {
    requestId,
    cueCount: cues.length,
    promptCharacters: prompt.length,
    sourceRange: { start: current.start, end: current.end },
    targetAt: target.at,
  });
  try {
    const branch = await generateExplorationBranch({
      title: typeof input.title === "string" ? input.title.slice(0, 160) : "Untitled episode",
      cues,
      currentMoment: current as VisualMoment,
      target: {
        id: typeof target.id === "string" ? target.id.slice(0, 100) : "selected-target",
        label: target.label.slice(0, 100),
        detail: target.detail.slice(0, 500),
        at: target.at,
        evidence: typeof target.evidence === "string" ? target.evidence.slice(0, 500) : "",
      },
      prompt,
      requestId,
    });
    console.info("[visuals:explore] completed", { requestId, durationMs: Date.now() - startedAt });
    return Response.json({ moment: branch, requestId }, { headers: { "x-request-id": requestId } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Exploration generation failed. Try again.";
    console.error("[visuals:explore] failed", {
      requestId,
      durationMs: Date.now() - startedAt,
      errorName: error instanceof Error ? error.name : "UnknownError",
      message,
    });
    return Response.json({ error: message, requestId }, { status: 503, headers: { "x-request-id": requestId } });
  }
}
