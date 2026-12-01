"""Daily autonomous rotation: writes ONE standalone viral-archetype video into scripts.json.
- Rotates day-1-to-100 → side-by-side-stack → timeline-evolution → dark-psych-breakdown (continues after the last one used).
- Picks the first topic of that archetype in config/viral-topics.json that is not yet in history/used-topics.json.
- Never repeats a topic; when an archetype runs out it moves on, and when everything is used it fails loudly
  (add topics to config/viral-topics.json — e.g. ask Claude "add 20 new topics").
- Every video: deep male voiceover (voice "eleven" → ElevenLabs if ELEVENLABS_API_KEY, else free Christopher),
  3 beats (hook → contrast → payoff) synced to the Day counter, bold 2-line payoff, 1.5 s "FOLLOW / FOR MORE" end card.
  No Part 1 / Part 2, no handle, no watermark.
Usage: python scripts/auto-generate-daily.py [--date YYYY-MM-DD] [--archetype NAME] [--dry-run]
"""
import argparse, datetime as dt, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CFG = os.path.join(ROOT, "config", "viral-topics.json")
HIST = os.path.join(ROOT, "history", "used-topics.json")
DAYS = [(1, 22), (23, 95), (96, 100)]

def youtube_title(t):
    a = t["archetype"]
    if a == "day-1-to-100": s = f"{t['top_label'].title()} vs {t['bottom_label'].title()}: Day 1 to Day 100"
    elif a == "side-by-side-stack": s = f"{t['left_label'].title()} vs {t['right_label'].title()}"
    elif a == "timeline-evolution": s = f"{t['title'].title()}: Today vs In a Year"
    else: s = f"{t['title'].title()}: The Dark Psychology Behind It"
    return s[:90]

def build_video(t, date):
    v = {"id": f"{t['key']}-{date.replace('-', '')}", "title": t["title"], "template": t["archetype"], "audio": "cinematic-rise.mp3", "voice": "eleven"}
    for k in ("top_label", "bottom_label", "left_label", "right_label", "metaphor", "tactic", "rows"):
        if k in t: v[k] = t[k]
    v["punchline"] = t["punchline"]; v["end_card"] = "FOLLOW\nFOR MORE"
    v["scenes"] = [{"text": txt, "caption": cap, "day_start": DAYS[i][0], "day_end": DAYS[i][1]} for i, (txt, cap) in enumerate(t["beats"])]
    v["scenes"][-1]["hold"] = 0.8
    v["caption"] = t["caption"]; v["hashtags"] = list(dict.fromkeys(t["hashtags"] + ["#shorts"]))
    v["youtube_title"] = youtube_title(t)
    text = json.dumps(v, ensure_ascii=False)
    assert "@" not in text, "handles / @-mentions are not allowed in scripts"
    assert "PART 0" not in text.upper(), "Part 1 / Part 2 labels are retired"
    return v

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=dt.date.today().isoformat()); ap.add_argument("--archetype"); ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    cfg = json.load(open(CFG, encoding="utf-8"))
    hist = json.load(open(HIST, encoding="utf-8")) if os.path.exists(HIST) else {"used": []}
    used = {h["key"] for h in hist["used"]}
    order = cfg["archetype_order"]
    last = next((h["archetype"] for h in reversed(hist["used"]) if h.get("archetype") in order), order[-1])
    rotation = [a.archetype] if a.archetype else [order[(order.index(last) + i) % len(order)] for i in range(1, len(order) + 1)]
    pick = None
    for arch in rotation:
        pick = next((t for t in cfg["topics"] if t["archetype"] == arch and t["key"] not in used), None)
        if pick: break
    if not pick:
        sys.exit("ERROR: every topic in config/viral-topics.json has been used. Add new topics (e.g. ask Claude: 'add 20 new topics').")
    video = build_video(pick, a.date)
    left = sum(1 for t in cfg["topics"] if t["key"] not in used) - 1
    print(f"today: {video['id']}  [{pick['archetype']}]  “{' / '.join(pick['punchline'])}”  ({left} unused topics left)")
    if a.dry_run: return
    json.dump({"videos": [video]}, open(os.path.join(ROOT, "scripts.json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    hist["used"].append({"key": pick["key"], "archetype": pick["archetype"], "video_id": video["id"], "date": a.date, "source": "daily"})
    os.makedirs(os.path.dirname(HIST), exist_ok=True)
    json.dump(hist, open(HIST, "w", encoding="utf-8"), indent=2, ensure_ascii=False)

if __name__ == "__main__":
    main()
