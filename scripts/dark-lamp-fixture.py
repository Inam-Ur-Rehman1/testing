"""Builds a dark-lamp two-figure dialogue fixture (DarkLamp.tsx) from a compact script in config/dark-lamp/<id>.json.

  python3 scripts/dark-lamp-fixture.py config/dark-lamp/<id>.json            write / refresh config/fixtures/<id>.json
  /tmp/kvenv/bin/python scripts/generate-kokoro-vo.py config/fixtures/<id>.json   voice the lines (Kokoro-82M, Apache-2.0)
  python3 scripts/dark-lamp-fixture.py config/dark-lamp/<id>.json --layout   place every line on the reference-matched timeline

The script file holds the reference ({id, seconds}), the target runtime (within ±3 s of the reference, CLAUDE.md), the
metadata, the amber subtitle words (`accent`) and the lines as [speaker, text, acts?] (acts = DarkLamp acting cues: tear, sad,
calm, sigh, lookdown, lookup, protest, smile, lower, raise, relief). Speaker A = am_michael (the hero, deeper and vulnerable),
B = bm_george (calm and grounded), the same two voices as Dark-Lamp #1, so the series keeps its two characters.
--layout keeps 0.4 s of room tone before the first line and a >= 2 s music tail after the last one, and spreads the rest as
pauses between the lines (>= 0.3 s, VO_GAP), longer before and after the emotional beats (tear / sad / sigh / lookdown / relief).
Voiced clips are kept when a line's text, voice and speed are unchanged (generate-kokoro-vo.py hashes them).
"""
import argparse, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = {"A": ("am_michael", "Kokoro Michael"), "B": ("bm_george", "Kokoro George")}
SPEED = {"A": 1.04, "B": 1.0}
START, TAIL, MIN_GAP = 0.4, 2.0, 0.3
HEAVY = {"tear", "sad", "sigh", "lookdown", "relief"}


def build(spec, old):
    prev = {l["file"]: l for l in (old or {}).get("race", {}).get("voiceover", [])}
    speed = spec.get("speed", SPEED)
    lines = []
    for i, row in enumerate(spec["lines"]):
        who, text = row[0], row[1]
        f = f"{spec['short']}-{i + 1:02d}.mp3"
        ln = {"at": 0.0, "speaker": who, "text": text, "file": f, "voice": VOICES[who][0], "speed": speed[who],
              "voice_name": VOICES[who][1], "gain": 3.0}
        if len(row) > 2 and row[2]:
            ln["acts"] = row[2]
        p = prev.get(f)
        if p and p.get("text") == text and p.get("speed") == ln["speed"] and p.get("voice") == ln["voice"]:
            for k in ("at", "dur", "model", "licence", "hash", "words"):
                if k in p:
                    ln[k] = p[k]
        lines.append(ln)
    T = spec["seconds"]
    meta = {"title": spec["seo_title"], "description": spec["description"], "tags": spec["tags"], "pinned_comment": spec["pinned_comment"]}
    return {
        "id": spec["id"], "template": "race", "format": "race", "voice": "kokoro", "palette": "warm-amber",
        "audio": f"score-{spec['id']}.mp3", "title": spec["title"], "reference": spec["reference"],
        "race": {"layout": spec["id"], "seconds": T, "header": "", "finish": round(T - 5, 1), "prompt_at": round(T - 5, 1),
                 "end_prompt": "", "resets": [],
                 "racers": [{"name": "YOU", "role": "steady", "color": "150,150,155", "winner": True},
                            {"name": "INNER VOICE", "role": "steady", "color": "20,20,24"}],
                 "music": {"seed": spec["music"]["seed"], "track": f"score-{spec['id']}.mp3"},
                 "sfx_pack": {"swap": ["soft-pop", "chime", "air-whoosh"]}, "open_hit": 0,
                 "master_trim_db": (old or {}).get("race", {}).get("master_trim_db", 0.0),
                 "accent": spec["accent"], "voiceover": lines},
        "seo_title": spec["seo_title"], "pinned_comment": spec["pinned_comment"], "scenes": [],
        "hashtags": spec["hashtags"], "upload_meta": meta, "description": spec["description"],
    }


def layout(video):
    lines = video["race"]["voiceover"]
    if any("dur" not in l for l in lines):
        sys.exit("voice the lines first (generate-kokoro-vo.py)")
    T = video["race"]["seconds"]
    speech = sum(l["dur"] for l in lines)
    n = len(lines)
    w = []
    for i in range(1, n):
        a, b = set(lines[i - 1].get("acts", [])), set(lines[i].get("acts", []))
        w.append(1.0 + 1.2 * bool(b & HEAVY) + 0.8 * bool(a & {"tear", "sigh"}) + 0.5 * (lines[i - 1]["speaker"] == lines[i]["speaker"]))
    extra = T - START - TAIL - speech - MIN_GAP * (n - 1) - 0.05 * (n - 1)
    print(f"speech {speech:.2f} s in {T} s: {extra:.2f} s of extra pause over {n - 1} gaps")
    if extra < 0:
        sys.exit(f"too long by {-extra:.2f} s: raise the voice speed in the script file")
    t = START
    for i, l in enumerate(lines):
        l["at"] = round(t, 2)
        if i < n - 1:
            t = l["at"] + l["dur"] + MIN_GAP + 0.05 + extra * w[i] / sum(w)
    last = lines[-1]["at"] + lines[-1]["dur"]
    print(f"last line ends {last:.2f} s, tail {T - last:.2f} s")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--layout", action="store_true")
    a = ap.parse_args()
    spec = json.load(open(os.path.join(ROOT, a.script) if not os.path.isabs(a.script) else a.script, encoding="utf-8"))
    out = os.path.join(ROOT, "config", "fixtures", f"{spec['id']}.json")
    old = json.load(open(out, encoding="utf-8")) if os.path.exists(out) else None
    video = build(spec, old)
    if a.layout:
        layout(video)
    with open(out, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(video, indent=2, ensure_ascii=False) + "\n")
    print("wrote", os.path.relpath(out, ROOT))


if __name__ == "__main__":
    main()
