import { randomUUID } from "node:crypto";

const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

type Segment = { start?: unknown; end?: unknown; text?: unknown };

function groupSegments(value: unknown) {
  if (!Array.isArray(value) || value.length === 0) throw new Error("The transcription did not include timestamped passages.");
  const cues: { start: number; end: number; text: string }[] = [];
  let group: { start: number; end: number; text: string } | null = null;
  for (const segment of value as Segment[]) {
    if (typeof segment.start !== "number" || typeof segment.end !== "number" ||
        !Number.isFinite(segment.start) || !Number.isFinite(segment.end) || segment.end <= segment.start ||
        typeof segment.text !== "string" || !segment.text.trim()) continue;
    if (group && segment.start - group.start >= 22) {
      cues.push(group);
      group = null;
    }
    if (!group) group = { start: segment.start, end: segment.end, text: segment.text.trim() };
    else {
      group.end = segment.end;
      group.text = `${group.text} ${segment.text.trim()}`.trim();
    }
  }
  if (group) cues.push(group);
  if (!cues.length || cues.length > 700 || cues.reduce((sum, cue) => sum + cue.text.length, 0) > 100_000) {
    throw new Error("The generated transcript is too large to prepare visuals. Add a shorter or pre-made VTT transcript.");
  }
  return cues;
}

export const maxDuration = 240;

export async function POST(request: Request) {
  const requestId = randomUUID();
  const startedAt = Date.now();
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("[visuals:transcribe] failed", { requestId, reason: "Missing OPENAI_API_KEY" });
    return Response.json({ error: "AI is not configured yet. Add OPENAI_API_KEY to your local environment and restart the app." }, { status: 503 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    console.error("[visuals:transcribe] failed", { requestId, reason: "Invalid multipart form data" });
    return Response.json({ error: "Upload an MP3 file to transcribe." }, { status: 400 });
  }
  const audio = form.get("audio");
  if (!(audio instanceof File) || audio.size === 0 || audio.size > MAX_AUDIO_BYTES ||
      (!audio.name.toLocaleLowerCase().endsWith(".mp3") && audio.type !== "audio/mpeg")) {
    console.error("[visuals:transcribe] rejected upload", {
      requestId,
      isFile: audio instanceof File,
      name: audio instanceof File ? audio.name : undefined,
      sizeBytes: audio instanceof File ? audio.size : undefined,
      mimeType: audio instanceof File ? audio.type : undefined,
    });
    return Response.json({ error: "Choose an MP3 smaller than 25 MB, or add a timestamped VTT transcript." }, { status: 400 });
  }
  console.info("[visuals:transcribe] started", {
    requestId,
    name: audio.name,
    sizeBytes: audio.size,
    mimeType: audio.type || "unknown",
    model: process.env.OPENAI_TRANSCRIPTION_MODEL || "whisper-1",
  });

  const providerForm = new FormData();
  providerForm.append("file", audio, audio.name);
  providerForm.append("model", process.env.OPENAI_TRANSCRIPTION_MODEL || "whisper-1");
  providerForm.append("response_format", "verbose_json");
  providerForm.append("timestamp_granularities[]", "segment");

  try {
    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: providerForm,
      signal: AbortSignal.timeout(220_000),
    });
    const result: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const providerError = result && typeof result === "object" && !Array.isArray(result) &&
        "error" in result && result.error && typeof result.error === "object" &&
        "message" in result.error && typeof result.error.message === "string"
        ? result.error.message.replaceAll(apiKey, "[redacted]").slice(0, 400)
        : "No error details were returned.";
      console.error("[visuals:transcribe] provider rejected request", {
        requestId,
        status: response.status,
        durationMs: Date.now() - startedAt,
        error: providerError,
      });
      if (response.status === 401) return Response.json({ error: "The AI provider rejected the API key. Check OPENAI_API_KEY." }, { status: 503 });
      return Response.json({ error: "The audio could not be transcribed. Try again or provide a timestamped VTT file." }, { status: 503 });
    }
    if (!result || typeof result !== "object" || Array.isArray(result)) throw new Error("The transcription response was invalid.");
    const cues = groupSegments((result as Record<string, unknown>).segments);
    console.info("[visuals:transcribe] completed", { requestId, cueCount: cues.length, durationMs: Date.now() - startedAt });
    return Response.json({ cues, requestId }, { headers: { "x-request-id": requestId } });
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError" ? "Transcription took too long. Try a shorter MP3 or provide a VTT transcript." : error instanceof Error ? error.message : "Transcription failed.";
    console.error("[visuals:transcribe] failed", { requestId, durationMs: Date.now() - startedAt, errorName: error instanceof Error ? error.name : "UnknownError", message });
    return Response.json({ error: message, requestId }, { status: 503, headers: { "x-request-id": requestId } });
  }
}
