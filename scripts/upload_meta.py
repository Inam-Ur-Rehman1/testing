"""Upload-metadata sidecar for every rendered video: output/<video-id>.json next to output/<video-id>.mp4.

The owner's Google Apps Script uploader pairs each .mp4 in Drive with the .json of exactly the same base name and reads
title / description / tags (pinned_comment is for the owner to pin by hand — extra keys are ignored by the script):
  {"title": "<keyword + curiosity hook, ≤ 61 chars> #shorts",
   "description": "<one SEO sentence with the keyword + takeaway>\\nTry this: <insight>\\n#tag #tag #tag #shorts",
   "tags": ["shorts", "psychology", "dark psychology", "mindset", "<exact topic keyword>"],
   "pinned_comment": "<one-line debate / reflection question?>"}
"""
import json
import re
from pathlib import Path

SUFFIX = " #shorts"
TITLE_MAX = 69  # whole title incl. " #shorts" — strictly under 70 characters
TITLE_TEXT_MAX = TITLE_MAX - len(SUFFIX)  # 61 — "under 62 characters + ' #shorts'"
BROAD_TAGS, NICHE_TAGS = ["shorts", "psychology"], ["dark psychology", "mindset"]
FIXED_TAGS = BROAD_TAGS + NICHE_TAGS  # + 1 exact topic keyword = 5 tags
KEYS = {"title", "description", "tags", "pinned_comment"}
DEFAULT_PIN = "Which side are you on right now?"
DEFAULT_HASHTAGS = ["#psychology", "#mindset", "#psychologyfacts"]
TOPIC_TAG = {"fog (fear, obligation, guilt)": "guilt tripping", "darvo": "darvo"}


def topic_tag(principle):
    p = (principle or "").strip().lower()
    return TOPIC_TAG.get(p, re.sub(r"\s*\(.*?\)", "", p) or "self improvement")


def _title_text(video):
    t = (video.get("youtube_title") or video.get("title") or video["id"]).strip()
    if len(t) > TITLE_TEXT_MAX:  # older batch videos: cut at a word boundary
        t = t[:TITLE_TEXT_MAX].rsplit(" ", 1)[0].rstrip(" :,-–—")
    return t


def _hashtag_line(video):
    tags = [h for h in (video.get("hashtags") or []) if h.lower() != "#shorts"][:3]
    for h in DEFAULT_HASHTAGS:  # older batches with fewer tags: top up to 3–4 incl. #shorts
        if len(tags) >= 2:
            break
        if h not in tags:
            tags.append(h)
    return " ".join(tags + ["#shorts"])


def build(video):
    """Metadata dict for one scripts.json video (daily videos carry keyword / seo_line / insight / pinned_comment;
    older batches fall back to their own fields)."""
    keyword = (video.get("keyword") or topic_tag(video.get("principle"))).strip().lower()
    line1 = (video.get("seo_line") or video.get("caption") or "").strip()
    takeaway = (video.get("insight") or "").strip()
    if not takeaway:  # older batch videos: last spoken line as the takeaway
        takeaway = (video.get("scenes") or [{}])[-1].get("text", "").strip()
    if not takeaway.lower().startswith("try this"):
        takeaway = f"Try this: {takeaway[:1].lower()}{takeaway[1:]}"
    return {
        "title": f"{_title_text(video)}{SUFFIX}",
        "description": f"{line1}\n{takeaway}\n{_hashtag_line(video)}",
        "tags": FIXED_TAGS + [keyword],
        "pinned_comment": (video.get("pinned_comment") or DEFAULT_PIN).strip(),
    }


def _stem_hit(text, keyword):
    """The title carries the keyword or a close form of it ('silent treatment' ~ 'Silence')."""
    low = text.lower()
    if keyword in low:
        return True
    words = re.findall(r"[a-z][a-z'-]+", low)
    return any(len(k) >= 4 and any(w[:5] == k[:5] for w in words) for k in keyword.split())


def validate(meta, keyword=None):
    """Checks the Apps Script uploader and the SEO format rely on. With keyword (daily videos) the keyword must also be in
    the title (or a close form) and in description line 1. Returns a list of problems."""
    f = []
    if set(meta) != KEYS:
        f.append(f"keys must be exactly title / description / tags / pinned_comment (got {sorted(meta)})")
        return f
    title, desc, tags, pin = meta["title"], meta["description"], meta["tags"], meta["pinned_comment"]
    if not title.endswith(SUFFIX):
        f.append("title must end with ' #shorts'")
    if len(title) > TITLE_MAX:
        f.append(f"title is {len(title)} characters (must be under 70 incl. #shorts: ≤ {TITLE_TEXT_MAX} + ' #shorts')")
    if re.search(r"[<>]", title + desc):
        f.append("YouTube rejects < and > in titles / descriptions")
    lines = desc.split("\n")
    if len(lines) != 3 or not all(ln.strip() for ln in lines):
        f.append(f"description needs exactly 3 lines (SEO sentence / Try this / hashtags), got {len(lines)}")
    else:
        if not lines[1].startswith("Try this: "):
            f.append("description line 2 must start with 'Try this: '")
        hashtags = lines[2].split()
        if not 3 <= len(hashtags) <= 4 or not all(re.fullmatch(r"#[a-z0-9]+", h) for h in hashtags) or hashtags[-1] != "#shorts":
            f.append(f"description line 3 must be 3–4 lowercase hashtags ending with #shorts (got {hashtags})")
        if keyword and keyword.lower() not in lines[0].lower():
            f.append(f"description line 1 must contain the keyword “{keyword}”")
    if len(desc) > 5000:
        f.append("description over YouTube's 5000-character limit")
    if not isinstance(tags, list) or len(tags) != 5 or tags[:4] != FIXED_TAGS or not tags[4] or tags[4] != tags[4].lower() \
            or tags[4] in FIXED_TAGS:
        f.append(f"tags must be {FIXED_TAGS} + one exact topic keyword (got {tags})")
    elif sum(len(t) for t in tags) > 450:
        f.append("tags too long for YouTube")
    if keyword and (tags[4:5] != [keyword.lower()] or not _stem_hit(title, keyword.lower())):
        f.append(f"the keyword “{keyword}” must be tag 5 and appear in the title")
    if not isinstance(pin, str) or not pin.endswith("?") or "\n" in pin or len(pin) > 120 or re.search(r"@|https?://", pin):
        f.append("pinned_comment must be one short question (ends with ?, one line, ≤ 120 chars, no @ / links)")
    return f


def sidecar_path(video, out_dir):
    """<out_dir>/<video-id>.json — same base name as render-all.mjs's <out_dir>/<video-id>.mp4."""
    return Path(out_dir) / f"{video['id']}.json"


def write(video, out_dir):
    meta = video.get("upload_meta") or build(video)
    problems = validate(meta, keyword=video.get("keyword"))
    if problems:
        raise ValueError(f"{video['id']}: " + "; ".join(problems))
    path = sidecar_path(video, out_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return path
