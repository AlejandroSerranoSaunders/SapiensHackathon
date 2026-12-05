export type Cue = {
  start: number;
  end: number;
  text: string;
};

export type EpisodeChapter = {
  start: number;
  title: string;
};

export type EpisodeMetadata = {
  title?: string;
  creator?: string;
  language?: string;
  chapters?: EpisodeChapter[];
};

function parseTimestamp(value: string): number | undefined {
  const match = /^(?:(\d{2,}):)?(\d{2}):(\d{2})\.(\d{3})$/.exec(value);
  if (!match) return undefined;

  const hours = match[1] === undefined ? 0 : Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  const milliseconds = Number(match[4]);
  if (minutes >= 60 || seconds >= 60) return undefined;
  return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000;
}

/** Parse WebVTT cues with either MM:SS.mmm or HH:MM:SS.mmm timestamps. */
export function parseVttText(text: string): Cue[] {
  if (typeof text !== "string") {
    throw new Error("WebVTT content must be text.");
  }

  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const blocks = normalized.split(/\n[\t ]*\n/);
  const cues: Cue[] = [];
  let sawHeader = false;

  for (const rawBlock of blocks) {
    const lines = rawBlock.split("\n");
    if (!sawHeader) {
      const headerIndex = lines.findIndex((line) => /^WEBVTT(?:[\t ].*)?$/.test(line));
      if (headerIndex < 0) {
        if (rawBlock.trim()) {
          throw new Error("Invalid WebVTT: expected a WEBVTT header at the start of the file.");
        }
        continue;
      }
      sawHeader = true;
      lines.splice(0, headerIndex + 1);
    }

    while (lines.length && !lines[0].trim()) lines.shift();
    if (!lines.length) continue;
    if (/^(?:NOTE|STYLE|REGION)(?:[\t ].*)?$/.test(lines[0])) continue;

    let timingIndex = lines.findIndex((line) => line.includes("-->"));
    if (timingIndex < 0) {
      throw new Error(`Invalid WebVTT cue: missing timing line near “${lines[0].trim()}”.`);
    }
    if (timingIndex > 1) {
      throw new Error("Invalid WebVTT cue: expected at most one cue identifier before the timing line.");
    }

    const timing = /^\s*(\S+)\s+-->\s+(\S+)(?:[\t ].*)?\s*$/.exec(lines[timingIndex]);
    const start = timing ? parseTimestamp(timing[1]) : undefined;
    const end = timing ? parseTimestamp(timing[2]) : undefined;
    if (start === undefined || end === undefined) {
      throw new Error(`Invalid WebVTT timing line: “${lines[timingIndex].trim()}”. Use MM:SS.mmm or HH:MM:SS.mmm.`);
    }
    if (end <= start) {
      throw new Error("Invalid WebVTT cue: cue end time must be after its start time.");
    }

    const cueText = lines.slice(timingIndex + 1).join("\n");
    if (!cueText.trim()) {
      throw new Error("Invalid WebVTT cue: cue text is missing.");
    }
    cues.push({ start, end, text: cueText });
  }

  if (!sawHeader) throw new Error("Invalid WebVTT: expected a WEBVTT header at the start of the file.");
  if (!cues.length) throw new Error("WebVTT file contains no cues.");
  return cues;
}

/** Parse and validate episode metadata from a JSON object. */
export function parseEpisodeMetadata(text: string): EpisodeMetadata {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "unknown JSON error";
    throw new Error(`Invalid episode metadata JSON: ${detail}`);
  }

  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Episode metadata must be a JSON object.");
  }

  const input = value as Record<string, unknown>;
  const result: EpisodeMetadata = {};
  for (const field of ["title", "creator", "language"] as const) {
    const fieldValue = input[field];
    if (fieldValue !== undefined) {
      if (typeof fieldValue !== "string") {
        throw new Error(`Episode metadata field “${field}” must be a string.`);
      }
      result[field] = fieldValue;
    }
  }

  if (input.chapters !== undefined) {
    if (!Array.isArray(input.chapters)) {
      throw new Error('Episode metadata field “chapters” must be an array.');
    }
    result.chapters = input.chapters.map((chapter, index) => {
      if (chapter === null || typeof chapter !== "object" || Array.isArray(chapter)) {
        throw new Error(`Chapter ${index + 1} must be an object with a start and title.`);
      }
      const item = chapter as Record<string, unknown>;
      if (typeof item.start !== "number" || !Number.isFinite(item.start) || item.start < 0) {
        throw new Error(`Chapter ${index + 1} start must be a finite, non-negative number.`);
      }
      if (typeof item.title !== "string" || !item.title.trim()) {
        throw new Error(`Chapter ${index + 1} title must be a nonempty string.`);
      }
      return { start: item.start, title: item.title };
    }).sort((a, b) => a.start - b.start);
  }

  return result;
}

/** Format seconds as MM:SS, or HH:MM:SS for durations of an hour or more. */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new Error("Time must be a finite, non-negative number of seconds.");
  }
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const padded = (part: number) => String(part).padStart(2, "0");
  return hours > 0
    ? `${padded(hours)}:${padded(minutes)}:${padded(secs)}`
    : `${padded(minutes)}:${padded(secs)}`;
}

/** Return a filename without its final extension or directory components. */
export function fileBaseName(name: string): string {
  const leaf = name.split(/[\\/]/).pop() ?? "";
  const extension = leaf.lastIndexOf(".");
  return extension > 0 ? leaf.slice(0, extension) : leaf;
}
