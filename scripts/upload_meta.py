"""Upload-metadata sidecar for every rendered video: output/<video-id>.json next to output/<video-id>.mp4.

The owner's Google Apps Script uploader pairs each .mp4 in Drive with the .json of exactly the same base name and reads
title / description / tags (pinned_comment is for the owner to pin by hand — extra keys are ignored by the script):
  {"title": "<contrast 'A vs B: …' or 'Why / How …' question with the keyword, ≤ 61 chars> #shorts",
   "description": "<one SEO sentence with the keyword + takeaway>\\nTry this: <insight>\\n#discipline #motivation #mindset #stickman #shorts",
   "tags": ["discipline", "motivation", "mindset", "stickman", "<exact topic keyword>"],
   "pinned_comment": "<one-line debate / reflection question?>"}
Hashtags and tags match the top 10M+ stickman / mindset Shorts so YouTube files ours alongside them; manipulation videos
(pillar covert-manipulation-defense, or a dark-psych-breakdown batch video) swap #stickman / "stickman" for
#darkpsychology / "dark psychology".
"""
import json
import re
from pathlib import Path

SUFFIX = " #shorts"
TITLE_MAX = 69  # whole title incl. " #shorts" — strictly under 70 characters
TITLE_TEXT_MAX = TITLE_MAX - len(SUFFIX)  # 61 — "under 62 characters + ' #shorts'"
CORE_HASHTAGS, CORE_TAGS = ["#discipline", "#motivation", "#mindset"], ["discipline", "motivation", "mindset"]
STYLES = {"stickman": ("#stickman", "stickman"), "dark": ("#darkpsychology", "dark psychology")}
MANIPULATION_PILLARS = {"covert-manipulation-defense"}
KEYS = {"title", "description", "tags", "pinned_comment"}
DEFAULT_PIN = "Which side are you on right now?"
TOPIC_TAG = {"fog (fear, obligation, guilt)": "guilt tripping", "darvo": "darvo"}


def topic_tag(principle):
    p = (principle or "").strip().lower()
    return TOPIC_TAG.get(p, re.sub(r"\s*\(.*?\)", "", p) or "self improvement")


def _title_text(video):
    t = (video.get("youtube_title") or video.get("title") or video["id"]).strip()
    if len(t) > TITLE_TEXT_MAX:  # older batch videos: cut at a word boundary
        t = t[:TITLE_TEXT_MAX].rsplit(" ", 1)[0].rstrip(" :,-–—")
    return t


def style_of(video):
    """'dark' for manipulation-defense videos (or an old dark-psych batch video without a pillar), else 'stickman'."""
    pillar = video.get("pillar")
    dark = pillar in MANIPULATION_PILLARS if pillar else video.get("template") == "dark-psych-breakdown"
    return "dark" if dark else "stickman"


def hashtags_for(video):
    return CORE_HASHTAGS + [STYLES[style_of(video)][0], "#shorts"]


def tags_for(video, keyword):
    return CORE_TAGS + [STYLES[style_of(video)][1], keyword]


# ── race videos (user, 2026-12-03): zero-voice race / elimination Shorts ──────────────────────────────────────────────
# title: a curiosity / bet hook under 65 characters incl. " #shorts" · description: 2 lines (hook, then the comment CTA +
# hashtags) · tags: exactly these 5 · pinned_comment: asks viewers who they picked.
RACE_TAGS = ["shorts", "motivation", "discipline", "mindset", "stickman"]
RACE_HASHTAGS = "#shorts #motivation #discipline #mindset #stickman"
RACE_TITLE_MAX = 64


def build_race(video):
    return {"title": f"{video['seo_title']}{SUFFIX}", "description": f"{video['hook']}\n{video['cta']} {RACE_HASHTAGS}",
            "tags": list(RACE_TAGS), "pinned_comment": video["pinned_comment"]}


# owner metadata lock (Dec 13 7:45 PM PKT): zero #shorts anywhere — a clean title under 60 characters, a natural 1–2 sentence
# description ending in 2–3 fresh topic hashtags (never the old 5-tag stamp), and 3–5 story keywords as tags
CLEAN_TITLE_MAX = 59
OLD_STAMP = {"#motivation", "#discipline", "#mindset", "#stickman"}


def _uses_shorts(meta):
    return ("shorts" in meta["title"].lower() or "#shorts" in meta["description"].lower()
            or any(str(x).strip().lower().lstrip("#") == "shorts" for x in meta["tags"]))


def validate_race_clean(meta):
    f = []
    if set(meta) != KEYS:
        return [f"keys must be exactly {sorted(KEYS)}"]
    if _uses_shorts(meta):
        f.append("no #shorts / 'shorts' in the title, description or tags (owner lock, Dec 13 7:45 PM)")
    t = meta["title"]
    if len(t) > CLEAN_TITLE_MAX or "#" in t or "???" in t:
        f.append(f"title: under 60 characters, no hashtags, no '???' ({len(t)})")
    if len(t.split()) < 3 or "!" in t or re.search(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]", t) or re.search(r"\b[A-Z]{4,}\b", t):
        f.append("title: ≥ 3 words, no '!', no emoji, no ALL-CAPS words")
    lines = meta["description"].split("\n")
    tags_line = re.search(r"(?:^|\s)((?:#[a-z0-9]+)(?: #[a-z0-9]+){1,2})$", lines[-1])
    if not 1 <= len(lines) <= 2 or not lines[0].strip() or not tags_line or tags_line.start(1) == 0 and len(lines) == 1:
        f.append("description: 1–2 lines of story text ending in 2–3 topic hashtags")
    elif OLD_STAMP <= set(tags_line.group(1).split()) or len(OLD_STAMP & set(tags_line.group(1).split())) >= 3:
        f.append("description: fresh topic hashtags, not the old #motivation #discipline #mindset #stickman stamp")
    tags = meta["tags"]
    if not 3 <= len(tags) <= 5 or any(not isinstance(x, str) or not x.strip() or "#" in x or x != x.lower() for x in tags):
        f.append("tags: 3–5 lowercase story keywords, no '#'")
    p = meta["pinned_comment"]
    if not p.endswith("?") or not 4 <= len(p.split()) <= 16 or "\n" in p or re.search(r"@|https?://|www\.", p):
        f.append("pinned_comment: one short question (4–16 words, ends with ?), no links / @")
    return f


def validate_race(meta):
    f = []
    if set(meta) != KEYS:
        return [f"keys must be exactly {sorted(KEYS)}"]
    if not _uses_shorts(meta):  # the Dec 13 7:45 PM clean format (fixtures from PR #79 Fire on)
        return validate_race_clean(meta)
    t = meta["title"]
    if not t.endswith(SUFFIX) or len(t) > RACE_TITLE_MAX:
        f.append(f"title must end with ' #shorts' and stay under 65 characters ({len(t)})")
    text = t[: -len(SUFFIX)] if t.endswith(SUFFIX) else t
    if "???" in text:  # owner via Gemini, Dec 10: concrete stakes, never the ??? placeholder
        f.append("title: no '???' placeholder")
    if len(text.split()) < 3 or "!" in text or re.search(r"[\U0001F300-\U0001FAFF\u2600-\u27BF]", text) or re.search(r"\b[A-Z]{4,}\b", text):
        f.append("title: ≥ 3 words, no '!', no emoji, no ALL-CAPS words")
    lines = meta["description"].split("\n")
    # owner metadata lock (Dec 13 11:29 AM PKT): a story-specific line + '#shorts' and 2–3 topic hashtags that match the tags
    # one-for-one ("#shorts #teamwork #persistence" ↔ ["shorts", "teamwork", "persistence"]); the old fixed 5-tag stamp stays valid
    topic = re.search(r"(?:^|\s)(#shorts(?: #[a-z0-9]+){2,3})$", lines[1]) if len(lines) == 2 else None
    topic_tags = topic.group(1).replace("#", "").split(" ") if topic else None
    if len(lines) != 2 or not lines[0].strip() or not (lines[1].endswith(RACE_HASHTAGS) or topic):
        f.append(f"description must be 2 lines: the hook, then the comment CTA + '{RACE_HASHTAGS}' or '#shorts' + 2–3 topic hashtags")
    if meta["tags"] != RACE_TAGS and meta["tags"] != topic_tags:
        f.append(f"tags must be exactly {RACE_TAGS} or the description's own topic hashtags")
    p = meta["pinned_comment"]
    if not p.endswith("?") or not 4 <= len(p.split()) <= 16 or "\n" in p or re.search(r"@|https?://|www\.", p):
        f.append("pinned_comment: one short question (4–16 words, ends with ?) asking who they picked, no links / @")
    return f


def is_race(video):
    """Race videos and the standalone stories (format "race", no voice) share the race metadata shape."""
    return video.get("template") == "race" or video.get("format") == "race"


def build(video):
    if is_race(video):
        return build_race(video)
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
        "description": f"{line1}\n{takeaway}\n{' '.join(hashtags_for(video))}",
        "tags": tags_for(video, keyword),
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
        allowed = [CORE_HASHTAGS + [style[0], "#shorts"] for style in STYLES.values()]
        if hashtags not in allowed:
            f.append(f"description line 3 must be {' '.join(allowed[0])} (or #darkpsychology instead of #stickman for "
                     f"manipulation videos), got {hashtags}")
        if keyword and keyword.lower() not in lines[0].lower():
            f.append(f"description line 1 must contain the keyword “{keyword}”")
    if len(desc) > 5000:
        f.append("description over YouTube's 5000-character limit")
    styles = [s[1] for s in STYLES.values()]
    if not isinstance(tags, list) or len(tags) != 5 or tags[:3] != CORE_TAGS or tags[3] not in styles or not tags[4] \
            or tags[4] != tags[4].lower() or tags[4] in CORE_TAGS + styles:
        f.append(f"tags must be {CORE_TAGS} + stickman / dark psychology + one exact topic keyword (got {tags})")
    elif len(lines) == 3 and ("#stickman" in lines[2].split()) != (tags[3] == "stickman"):
        f.append("tag 4 and the hashtag line must agree (stickman ↔ #stickman, dark psychology ↔ #darkpsychology)")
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
    problems = validate_race(meta) if is_race(video) else validate(meta, keyword=video.get("keyword"))
    if problems:
        raise ValueError(f"{video['id']}: " + "; ".join(problems))
    path = sidecar_path(video, out_dir)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    path.with_suffix(".txt").write_text(social_txt(meta), encoding="utf-8")
    return path


# owner rule (Dec 21 2026, 4:44 PM PKT): every Drive Incoming delivery is a trio with one slug — <slug>.mp4, <slug>.json (the
# uploader) and <slug>.txt = copy-paste-ready social metadata in labelled sections TITLE / CAPTION / DESCRIPTION / HASHTAGS /
# PINNED COMMENT, with zero #shorts, zero episode / season numbering and zero alcohol / religious references.
TXT_SECTIONS = ("TITLE", "CAPTION", "DESCRIPTION", "HASHTAGS", "PINNED COMMENT")
TXT_BANNED = re.compile(
    r"#?\bshorts?\b|\bS\d+\s*E\d+\b|\b(?:episode|season|part)\s*\d+|\bep\.?\s*\d+|\b(?:alcohol\w*|beer|wine|whisk(?:e)?y|vodka|"
    r"rum|gin|cocktails?|drunk|liquor|booze|bars?|pubs?|god|jesus|church|pray\w*|bible|christmas|xmas|eid|ramadan|diwali|"
    r"easter|hanukkah|religio\w*|faith|blessed|heaven)\b", re.I)


def social_txt(meta):
    """<slug>.txt for the owner's 4:44 PM rule, built from the same upload metadata as <slug>.json."""
    title = re.sub(r"\s*#shorts\b", "", meta["title"], flags=re.I).strip()
    tags = re.findall(r"#[A-Za-z0-9_]+", meta["description"])
    # the JSON tags too (Dot 4, Dec 21 5:32 PM PKT): "self worth" -> #selfworth, de-duplicated case-insensitively
    tags += ["#" + re.sub(r"[^A-Za-z0-9_]", "", t) for t in meta.get("tags", []) if re.sub(r"[^A-Za-z0-9_]", "", t)]
    seen, hashtags = set(), []
    for t in tags:
        if t.lower() not in seen and t.lower() != "#shorts":
            seen.add(t.lower())
            hashtags.append(t)
    body = " ".join(re.sub(r"#[A-Za-z0-9_]+", "", line).strip() for line in meta["description"].splitlines())
    body = re.sub(r"\s+", " ", body).strip()
    pinned = (meta.get("pinned_comment") or "").strip()
    first = re.split(r"(?<=[.!?])\s+", body)[0] if body else title
    caption = first if (not pinned or pinned in first) else f"{first} {pinned}"
    parts = {"TITLE": title, "CAPTION": caption, "DESCRIPTION": body or title, "HASHTAGS": " ".join(hashtags),
             "PINNED COMMENT": pinned}
    return "\n\n".join(f"{k}\n{parts[k]}" for k in TXT_SECTIONS) + "\n"


def social_txt_failures(text):
    f = [f"missing section {k}" for k in TXT_SECTIONS if not re.search(rf"^{k}$", text, re.M)]
    hits = sorted({m.group(0).lower() for m in TXT_BANNED.finditer(text)})
    if hits:
        f.append("banned words in the .txt: " + ", ".join(hits))
    return f
