#!/usr/bin/env python3
"""Turn a podcast + WebVTT transcript into timestamped chunks mapped to content.

Input
-----
content/<id>.content.json   episode metadata plus characters / images / maps
podcasts/<id>.vtt           timestamped transcript (WebVTT)
podcasts/<id>.mp3           audio used by the player

Output
------
content/<id>.episode.json   normalized episode: chunks[] with mapped entity ids

The mapping combines two signals:
  * explicit `audio_ts_sec` on an entity -> the chunk containing that moment
  * entity names/titles appearing in the chunk text -> mention matches

Run:
    python3 scripts/ingest_podcast.py content/san_francisco_rebuild_demo.content.json
    python3 scripts/ingest_podcast.py content/foo.content.json --vtt podcasts/foo.vtt --out /tmp/foo.json
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterable

SCHEMA_VERSION = "1.0"
REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_TARGET_SEC = 30.0
DEFAULT_MAX_SEC = 50.0
DEFAULT_MIN_SEC = 8.0


# ---------------------------------------------------------------------------
# WebVTT
# ---------------------------------------------------------------------------


@dataclass
class Cue:
    index: int
    start: float
    end: float
    text: str


TIMESTAMP_RE = re.compile(
    r"(?:(?P<h>\d+):)?(?P<m>\d{2}):(?P<s>\d{2})[.,](?P<ms>\d{3})"
)
CUE_LINE_RE = re.compile(
    r"^\s*(?P<start>\S+)\s+-->\s+(?P<end>\S+)"
)


def parse_timestamp(value: str) -> float:
    match = TIMESTAMP_RE.search(value)
    if not match:
        raise ValueError(f"not a WebVTT timestamp: {value!r}")
    return (
        int(match.group("h") or 0) * 3600
        + int(match.group("m")) * 60
        + int(match.group("s"))
        + int(match.group("ms")) / 1000.0
    )


def parse_vtt(raw: str) -> list[Cue]:
    """Parse cue start/end/text, ignoring NOTE/STYLE/REGION blocks."""
    lines = raw.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    cues: list[Cue] = []
    index = 0
    i = 0
    while i < len(lines):
        line = lines[i].strip()
        if not line:
            i += 1
            continue
        if line.startswith("WEBVTT"):
            i += 1
            continue
        if line.startswith(("NOTE", "STYLE", "REGION")):
            while i < len(lines) and lines[i].strip():
                i += 1
            continue
        match = CUE_LINE_RE.match(lines[i])
        if not match:
            i += 1
            continue
        start = parse_timestamp(match.group("start"))
        end = parse_timestamp(match.group("end"))
        i += 1
        text_lines: list[str] = []
        while i < len(lines) and lines[i].strip():
            text_lines.append(lines[i].strip())
            i += 1
        text = clean_cue_text(" ".join(text_lines))
        if text:
            cues.append(Cue(index=index, start=start, end=end, text=text))
            index += 1
    cues.sort(key=lambda cue: (cue.start, cue.end))
    return cues


def clean_cue_text(text: str) -> str:
    """Drop WebVTT markup/voice spans while keeping the spoken words."""
    text = re.sub(r"<[^>]+>", "", text)
    text = text.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")
    return re.sub(r"\s+", " ", text).strip()


# ---------------------------------------------------------------------------
# Chunking
# ---------------------------------------------------------------------------


@dataclass
class Chunk:
    index: int
    start: float
    end: float
    text: str
    cue_ids: list[int]

    @property
    def id(self) -> str:
        return f"chunk-{self.index:03d}"


SENTENCE_END_RE = re.compile(r"[.!?…][\"'”’)]?$")


def chunk_cues(
    cues: list[Cue],
    target_sec: float = DEFAULT_TARGET_SEC,
    max_sec: float = DEFAULT_MAX_SEC,
    min_sec: float = DEFAULT_MIN_SEC,
) -> list[Chunk]:
    """Group cues into readable visual beats (roughly `target_sec` long)."""
    if not cues:
        return []

    chunks: list[Chunk] = []
    buffer: list[Cue] = []
    start = cues[0].start

    def make_chunk() -> Chunk:
        return Chunk(
            index=len(chunks),
            start=round(start, 3),
            end=round(buffer[-1].end, 3),
            text=" ".join(cue.text for cue in buffer).strip(),
            cue_ids=[cue.index for cue in buffer],
        )

    for cue in cues:
        if not buffer:
            start = cue.start
        buffer.append(cue)
        duration = cue.end - start
        at_boundary = SENTENCE_END_RE.search(cue.text) is not None
        if duration >= target_sec and (at_boundary or duration >= max_sec):
            chunks.append(make_chunk())
            buffer = []

    if buffer:
        if (buffer[-1].end - start) >= min_sec or not chunks:
            chunks.append(make_chunk())
    return chunks


# ---------------------------------------------------------------------------
# Entities
# ---------------------------------------------------------------------------


TYPE_KEYS = {"characters": "character", "images": "image", "maps": "map"}
STOPWORDS = {
    "the", "a", "an", "and", "of", "at", "in", "on", "for", "to", "from",
    "with", "by", "night", "day", "map", "image", "photo", "postcard",
}


def base_terms(name: str) -> list[str]:
    """Build search phrases from a display name/title."""
    name = (name or "").strip()
    if not name:
        return []
    terms: set[str] = {name}
    # "Abraham 'Abe' Ruef" -> Abraham Ruef, Abe Ruef, Abe, Ruef
    unquoted = re.sub(r"['‘’\"“”]([^'‘’\"“”]+)['‘’\"“”]", r"\1", name)
    terms.add(unquoted)
    for alias in re.findall(r"['‘’\"“”]([^'‘’\"“”]+)['‘’\"“”]", name):
        terms.add(alias)
    # Split parentheticals / comma clauses: "Cort Theatre, 64 Ellis Street"
    for part in re.split(r"[,()]| — | – ", name):
        part = part.strip(" .")
        if len(part) >= 4:
            terms.add(part)
    # Trim trailing scene descriptors: "Tower of Jewels at night"
    terms.add(re.sub(r"\s+(at|in|on|from)\s+.*$", "", name, flags=re.I).strip())
    words = re.findall(r"[A-Za-z][A-Za-z'’-]+", unquoted)
    if len(words) >= 2:
        terms.add(" ".join(words[-2:]))
        surname = words[-1]
        if len(surname) >= 4 and surname.lower() not in STOPWORDS:
            terms.add(surname)
    cleaned = {
        term.strip(" .,")
        for term in terms
        if len(term.strip(" .,")) >= 4
        and term.strip(" .,").lower() not in STOPWORDS
    }
    return sorted(cleaned, key=len, reverse=True)


def build_entities(content: dict[str, Any]) -> list[dict[str, Any]]:
    entities: list[dict[str, Any]] = []
    for key, entity_type in TYPE_KEYS.items():
        for item in content.get(key, []) or []:
            entity = dict(item)
            entity["type"] = entity_type
            display = item.get("name") or item.get("title") or item.get("id", "")
            entity["display"] = display
            entity["terms"] = base_terms(display) + list(item.get("aliases", []) or [])
            entities.append(entity)

    # The transcript often contains ASR mistakes ("Abe Roof" for Abe Ruef).
    # Treat the misheard form as an alias so mentions still map to the entity.
    corrections = (content.get("episode") or {}).get("asr_corrections") or []
    for correction in corrections:
        heard = str(correction.get("heard") or "").strip()
        actual = str(correction.get("actual") or "").strip()
        if not heard or not actual:
            continue
        for entity in entities:
            if name_tokens(actual) & name_tokens(entity["display"]):
                if heard not in entity["terms"]:
                    entity["terms"].append(heard)
    return entities


def name_tokens(value: str) -> set[str]:
    words = re.findall(r"[a-z][a-z'-]{2,}", value.lower())
    return {word for word in words if word not in {"the", "and", "for", "from", "with"}}


def term_regex(term: str) -> re.Pattern[str]:
    escaped = re.escape(term)
    return re.compile(rf"(?<![\w]){escaped}(?![\w])", re.IGNORECASE)


def mention_score(text: str, terms: Iterable[str]) -> tuple[float, list[str]]:
    score = 0.0
    hits: list[str] = []
    for term in terms:
        if len(term) < 4:
            continue
        found = term_regex(term).search(text)
        if not found:
            continue
        hits.append(term)
        score += 1.0 if " " in term else 0.6
    return min(score, 3.0), hits


# ---------------------------------------------------------------------------
# Mapping
# ---------------------------------------------------------------------------


def chunk_for_time(chunks: list[Chunk], seconds: float) -> Chunk | None:
    if not chunks:
        return None
    for chunk in chunks:
        if chunk.start <= seconds <= chunk.end:
            return chunk
    # Fall back to the nearest chunk (covers small VTT/cue gaps).
    return min(
        chunks,
        key=lambda chunk: min(abs(chunk.start - seconds), abs(chunk.end - seconds)),
    )


def map_entities(
    chunks: list[Chunk],
    entities: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[str]]:
    warnings: list[str] = []
    by_id = {entity.get("id"): entity for entity in entities}
    chunk_matches: dict[int, dict[str, dict[str, Any]]] = {
        chunk.index: {} for chunk in chunks
    }

    for entity in entities:
        entity_id = entity.get("id")
        if not entity_id:
            warnings.append(f"{entity['type']} is missing an id; skipped")
            continue

    for entity in entities:
        entity_id = entity.get("id")
        if not entity_id:
            continue

        timestamp = entity.get("audio_ts_sec")
        if isinstance(timestamp, (int, float)):
            chunk = chunk_for_time(chunks, float(timestamp))
            if chunk is None:
                warnings.append(f"{entity_id}: no chunks to map audio_ts_sec to")
            else:
                if chunks[0].start <= float(timestamp) <= chunks[-1].end and not (
                    chunk.start <= float(timestamp) <= chunk.end
                ):
                    warnings.append(
                        f"{entity_id}: audio_ts_sec {timestamp}s falls in a cue gap; "
                        f"mapped to nearest chunk {chunk.id}"
                    )
                add_match(chunk_matches[chunk.index], entity, 3.0, "timestamp")

        for chunk in chunks:
            score, hits = mention_score(chunk.text, entity.get("terms", []))
            if score:
                add_match(
                    chunk_matches[chunk.index],
                    entity,
                    score,
                    "mention",
                    detail=", ".join(hits[:3]),
                )

    # Attach ids to chunks in a stable order and index entity -> chunks.
    entity_chunks: dict[str, list[str]] = {entity["id"]: [] for entity in entities if entity.get("id")}
    output_chunks: list[dict[str, Any]] = []
    for chunk in chunks:
        matches = chunk_matches[chunk.index]
        ordered = sorted(
            matches.values(),
            key=lambda match: (-match["score"], match["type"], match["id"]),
        )
        grouped: dict[str, list[str]] = {key: [] for key in TYPE_KEYS}
        for match in ordered:
            grouped[plural_key(match["type"])].append(match["id"])
        for match in ordered:
            entity_chunks.setdefault(match["id"], []).append(chunk.id)
        output_chunks.append(
            {
                "id": chunk.id,
                "index": chunk.index,
                "start_sec": chunk.start,
                "end_sec": chunk.end,
                "text": chunk.text,
                "cue_ids": chunk.cue_ids,
                "entities": grouped,
                "matches": ordered,
            }
        )

    for entity in entities:
        if entity.get("id") not in by_id:
            continue
        mapped = entity_chunks.get(entity["id"], [])
        entity["chunks"] = mapped
        entity["primary_chunk"] = mapped[0] if mapped else None
        if not mapped:
            warnings.append(f"{entity['id']}: not mapped to any chunk")
    return output_chunks, warnings


def plural_key(entity_type: str) -> str:
    return {"character": "characters", "image": "images", "map": "maps"}[entity_type]


def add_match(
    matches: dict[str, dict[str, Any]],
    entity: dict[str, Any],
    score: float,
    reason: str,
    detail: str | None = None,
) -> None:
    existing = matches.get(entity["id"])
    if existing is None:
        match = {
            "id": entity["id"],
            "type": entity["type"],
            "name": entity.get("display", entity["id"]),
            "score": round(score, 2),
            "reasons": [reason],
        }
        if detail:
            match["detail"] = detail
        matches[entity["id"]] = match
        return
    if reason not in existing["reasons"]:
        existing["reasons"].append(reason)
    existing["score"] = round(existing["score"] + score, 2)
    if detail:
        existing["detail"] = detail


# ---------------------------------------------------------------------------
# IO / validation
# ---------------------------------------------------------------------------


def resolve_path(value: str | None, content_path: Path) -> Path | None:
    if not value:
        return None
    candidate = Path(value)
    if candidate.is_absolute():
        return candidate
    for root in (REPO_ROOT, content_path.parent, content_path.parent.parent, Path.cwd()):
        resolved = (root / candidate).resolve()
        if resolved.exists():
            return resolved
    return (REPO_ROOT / candidate).resolve()


def check_reference(label: str, path: Path | None, warnings: list[str]) -> None:
    if path is None:
        warnings.append(f"{label}: no path in content JSON")
    elif not path.exists():
        warnings.append(f"{label}: missing file {path}")


def ingest(
    content_path: Path,
    vtt_override: Path | None,
    audio_override: Path | None,
    target_sec: float,
) -> tuple[dict[str, Any], list[str]]:
    content = json.loads(content_path.read_text(encoding="utf-8"))
    episode = content.get("episode")
    if not isinstance(episode, dict):
        raise SystemExit(f"{content_path} has no 'episode' object")

    transcript_refs = episode.get("transcript", {}) or {}
    audio_refs = episode.get("audio", {}) or {}
    vtt_path = vtt_override or resolve_path(transcript_refs.get("vtt"), content_path)
    audio_path = audio_override or resolve_path(audio_refs.get("mp3"), content_path)

    warnings: list[str] = []
    check_reference("transcript.vtt", vtt_path, warnings)
    check_reference("audio.mp3", audio_path, warnings)
    for key, value in transcript_refs.items():
        if key != "vtt":
            check_reference(f"transcript.{key}", resolve_path(value, content_path), warnings)

    if vtt_path is None or not vtt_path.exists():
        raise SystemExit("No .vtt transcript found. Pass --vtt or add episode.transcript.vtt.")

    cues = parse_vtt(vtt_path.read_text(encoding="utf-8"))
    if not cues:
        raise SystemExit(f"No cues parsed from {vtt_path}")
    duration = float(episode.get("duration_sec") or cues[-1].end)

    chunks = chunk_cues(cues, target_sec=target_sec)
    entities = build_entities(content)
    mapped_chunks, mapping_warnings = map_entities(chunks, entities)
    warnings.extend(mapping_warnings)

    for entity in entities:
        ts = entity.get("audio_ts_sec")
        if isinstance(ts, (int, float)) and ts > duration + 1:
            warnings.append(
                f"{entity['id']}: audio_ts_sec {ts}s is past episode duration {duration:.1f}s"
            )

    data = {
        "schema_version": SCHEMA_VERSION,
        "episode": {
            **episode,
            "duration_sec": round(duration, 3),
            "audio_url": relative_url(audio_path),
            "transcript_url": relative_url(vtt_path),
        },
        "chunking": {
            "target_sec": target_sec,
            "cue_count": len(cues),
            "chunk_count": len(mapped_chunks),
        },
        "chunks": mapped_chunks,
        "entities": {
            "characters": [e for e in entities if e["type"] == "character"],
            "images": [e for e in entities if e["type"] == "image"],
            "maps": [e for e in entities if e["type"] == "map"],
        },
    }
    return data, warnings


def relative_url(path: Path | None) -> str | None:
    if path is None:
        return None
    try:
        return str(path.resolve().relative_to(REPO_ROOT))
    except ValueError:
        return str(path)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("content", type=Path, help="path to a *.content.json file")
    parser.add_argument("--vtt", type=Path, default=None, help="override the WebVTT transcript path")
    parser.add_argument("--audio", type=Path, default=None, help="override the audio path")
    parser.add_argument("--out", type=Path, default=None, help="output episode JSON path")
    parser.add_argument(
        "--target-chunk-sec",
        type=float,
        default=DEFAULT_TARGET_SEC,
        help=f"approximate chunk length in seconds (default {DEFAULT_TARGET_SEC:g})",
    )
    parser.add_argument("--quiet", action="store_true")
    args = parser.parse_args()

    content_path = args.content.resolve()
    if not content_path.exists():
        raise SystemExit(f"content file not found: {content_path}")

    data, warnings = ingest(content_path, args.vtt, args.audio, args.target_chunk_sec)
    out_path = args.out or content_path.with_name(content_path.name.replace(".content.json", ".episode.json"))
    if out_path.exists():
        # build_toc.py patches a `toc` block into this file; keep it across re-runs.
        try:
            previous = json.loads(out_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            previous = {}
        if isinstance(previous, dict) and "toc" in previous:
            data["toc"] = previous["toc"]
    out_path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    if not args.quiet:
        print(f"wrote {out_path.relative_to(REPO_ROOT) if out_path.is_relative_to(REPO_ROOT) else out_path}")
        print(
            f"  {data['chunking']['cue_count']} cues -> {data['chunking']['chunk_count']} chunks, "
            f"{len(data['entities']['characters'])} characters, "
            f"{len(data['entities']['images'])} images, {len(data['entities']['maps'])} maps"
        )
        for warning in warnings:
            print(f"  warning: {warning}", file=sys.stderr)


if __name__ == "__main__":
    main()
