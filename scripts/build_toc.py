#!/usr/bin/env python3
"""Build a hierarchical table of contents aligned to episode chunks.

Structure is parts -> sections -> chunks, so headings are real topics while
every boundary still falls on an existing chunk boundary (nothing drifts when
the cue timing changes).

Titles and summaries live in `<id>.toc.json`; this script fills in derived
timings, cue ranges and the entities that appear inside each section.

Usage:
    python3 scripts/build_toc.py content/denim_demo.toc.json
    python3 scripts/build_toc.py content/denim_demo.toc.json --episode path.json
"""
import argparse
import json
from pathlib import Path


def load_cards(path):
    data = json.loads(Path(path).read_text())
    cards = []
    for c in data.get("characters", []):
        cards.append(("characters", c["id"], c.get("name", ""), c["audio_ts_sec"]))
    for m in data.get("maps", []):
        cards.append(("maps", m["id"], m.get("title", ""), m["audio_ts_sec"]))
    for i in data.get("images", []):
        cards.append(("images", i["id"], i.get("title", ""), i["audio_ts_sec"]))
    return cards


def cards_in(cards, start, end):
    found = {"characters": [], "images": [], "maps": []}
    for kind, cid, _name, ts in sorted(cards, key=lambda c: c[3]):
        if start <= ts < end and cid not in found[kind]:
            found[kind].append(cid)
    return found


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("toc", help="toc json with parts[].sections[] and chunk ranges")
    ap.add_argument("--episode", help="episode json (defaults to <id>.episode.json)")
    ap.add_argument("--content", help="content json (defaults to <id>.content.json)")
    args = ap.parse_args()

    toc_path = Path(args.toc)
    toc = json.loads(toc_path.read_text())
    ep_id = toc["episode_id"]
    ep_path = (Path(args.episode) if args.episode
               else toc_path.with_name(f"{ep_id}.episode.json"))
    episode = json.loads(ep_path.read_text())
    chunks = episode["chunks"]

    content_path = (Path(args.content) if args.content
                    else toc_path.with_name(f"{ep_id}.content.json"))
    cards = load_cards(content_path)

    parts_out = []
    for pi, part in enumerate(toc["parts"]):
        sections_out = []
        for si, s in enumerate(part["sections"]):
            lo, hi = s["chunk_start"], s["chunk_end"]
            span = [c for c in chunks if lo <= c["index"] <= hi]
            if not span:
                raise SystemExit(f"{s['id']}: no chunks in range {lo}-{hi}")
            first, last = span[0], span[-1]
            # the first section also owns cards stamped before the first cue
            card_start = float("-inf") if (pi == 0 and si == 0) else first["start_sec"]
            sections_out.append({
                "id": s["id"],
                "index": si,
                "title": s["title"],
                "summary": s.get("summary", ""),
                "start_sec": first["start_sec"],
                "end_sec": last["end_sec"],
                "chunk_start": lo,
                "chunk_end": hi,
                "chunk_ids": [c["id"] for c in span],
                "cue_range": [first["cue_ids"][0], last["cue_ids"][-1]],
                **cards_in(cards, card_start, last["end_sec"] + 0.01),
            })
        p_start = float("-inf") if pi == 0 else sections_out[0]["start_sec"]
        p_end = sections_out[-1]["end_sec"]
        parts_out.append({
            "id": part["id"],
            "index": pi,
            "title": part["title"],
            "summary": part.get("summary", ""),
            "start_sec": sections_out[0]["start_sec"],
            "end_sec": sections_out[-1]["end_sec"],
            "chunk_start": sections_out[0]["chunk_start"],
            "chunk_end": sections_out[-1]["chunk_end"],
            **cards_in(cards, p_start, p_end + 0.01),
            "sections": sections_out,
        })

    toc["parts"] = parts_out
    toc["part_count"] = len(parts_out)
    toc["section_count"] = sum(len(p["sections"]) for p in parts_out)
    toc["chunk_count"] = len(chunks)
    toc["duration_sec"] = round(episode["episode"]["duration_sec"], 1)
    toc_path.write_text(json.dumps(toc, indent=2, ensure_ascii=False) + "\n")

    episode["toc"] = [
        {
            "id": p["id"], "title": p["title"],
            "start_sec": p["start_sec"], "end_sec": p["end_sec"],
            "sections": [
                {"id": s["id"], "title": s["title"],
                 "start_sec": s["start_sec"], "end_sec": s["end_sec"],
                 "chunk_start": s["chunk_start"], "chunk_end": s["chunk_end"]}
                for s in p["sections"]
            ],
        }
        for p in parts_out
    ]
    ep_path.write_text(json.dumps(episode, indent=2, ensure_ascii=False) + "\n")

    for p in parts_out:
        print(f"{int(p['start_sec']) // 60:02d}:{int(p['start_sec']) % 60:02d}  {p['title']}")
        for s in p["sections"]:
            print(f"   {int(s['start_sec']) // 60:02d}:{int(s['start_sec']) % 60:02d}"
                  f"  chunks {s['chunk_start']:02d}-{s['chunk_end']:02d}  {s['title']}")
    print(f"{len(parts_out)} parts, {toc['section_count']} sections -> {toc_path.name}")


if __name__ == "__main__":
    main()
