"""Upload-metadata sidecar for every rendered video: output/<video-id>.json next to output/<video-id>.mp4.

The owner's Google Apps Script uploader pairs each .mp4 in Drive with the .json of exactly the same base name and reads:
  {"title": "...#shorts", "description": "hook\\ntakeaway\\n\\n#tag #tag #tag #shorts", "tags": ["shorts", "psychology", "mindset", "<topic>"]}
"""
import json
import re
from pathlib import Path

SUFFIX = " #shorts"
TITLE_MAX = 69  # whole title incl. " #shorts" — strictly under 70 characters
TITLE_TEXT_MAX = TITLE_MAX - len(SUFFIX)  # 61
FIXED_TAGS = ["shorts", "psychology", "mindset"]
TOPIC_TAG = {"fog (fear, obligation, guilt)": "emotional blackmail", "darvo": "darvo"}


def topic_tag(principle):
    p = (principle or "").strip().lower()
    return TOPIC_TAG.get(p, re.sub(r"\s*\(.*?\)", "", p) or "self improvement")


def _title_text(video):
    t = (video.get("youtube_title") or video.get("title") or video["id"]).strip()
    if len(t) > TITLE_TEXT_MAX:  # older batch videos: cut at a word boundary
        t = t[:TITLE_TEXT_MAX].rsplit(" ", 1)[0].rstrip(" :,-–—")
    return t


def build(video):
    """Metadata dict for one scripts.json video (daily videos carry 'insight'; older batches fall back to their fields)."""
    hook = (video.get("caption") or "").strip()
    takeaway = (video.get("insight") or "").strip()
    if not takeaway:  # older batch videos: last spoken line as the takeaway
        takeaway = (video.get("scenes") or [{}])[-1].get("text", "").strip()
    takeaway = takeaway if takeaway.lower().startswith("try this") or not video.get("insight") else f"Try this: {takeaway[0].lower()}{takeaway[1:]}"
    tags = [h for h in (video.get("hashtags") or []) if h.lower() != "#shorts"][:3] + ["#shorts"]
    return {
        "title": f"{_title_text(video)}{SUFFIX}",
        "description": f"{hook}\n{takeaway}\n\n{' '.join(tags)}",
        "tags": FIXED_TAGS + [topic_tag(video.get("principle"))],
    }


def validate(meta):
    """Structural checks the Apps Script uploader relies on. Returns a list of problems."""
    f = []
    if set(meta) != {"title", "description", "tags"}:
        f.append(f"keys must be exactly title / description / tags (got {sorted(meta)})")
        return f
    title, desc, tags = meta["title"], meta["description"], meta["tags"]
    if not title.endswith(SUFFIX):
        f.append("title must end with ' #shorts'")
    if len(title) > TITLE_MAX:
        f.append(f"title is {len(title)} characters (must be under 70 incl. #shorts)")
    if re.search(r"[<>]", title + desc):
        f.append("YouTube rejects < and > in titles / descriptions")
    text, _, hashtag_line = desc.partition("\n\n")
    lines = [ln for ln in text.split("\n") if ln.strip()]
    if len(lines) != 2:
        f.append(f"description needs exactly 2 lines (hook + takeaway) before the hashtags, got {len(lines)}")
    hashtags = hashtag_line.split()
    if not 3 <= len(hashtags) <= 4 or not all(re.fullmatch(r"#[a-z0-9]+", h) for h in hashtags):
        f.append(f"description must end with 3–4 lowercase hashtags (got {hashtags})")
    if len(desc) > 5000:
        f.append("description over YouTube's 5000-character limit")
    if not isinstance(tags, list) or len(tags) != 4 or tags[:3] != FIXED_TAGS or not tags[3]:
        f.append(f"tags must be {FIXED_TAGS} + one topic tag (got {tags})")
    elif sum(len(t) for t in tags) > 450:
        f.append("tags too long for YouTube")
    return f


def sidecar_path(video, out_dir):
    """<out_dir>/<video-id>.json — same base name as render-all.mjs's <out_dir>/<video-id>.mp4."""
    return Path(out_dir) / f"{video['id']}.json"


def write(video, out_dir):
    meta = video.get("upload_meta") or build(video)
    problems = validate(meta)
    if problems:
        raise ValueError(f"{video['id']}: " + "; ".join(problems))
    path = sidecar_path(video, out_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return path
