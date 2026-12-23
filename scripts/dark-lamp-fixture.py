"""Builds a dark-lamp two-figure dialogue fixture (DarkLamp.tsx) from a compact script in config/dark-lamp/<id>.json.

  python3 scripts/dark-lamp-fixture.py config/dark-lamp/<id>.json            write / refresh config/fixtures/<id>.json
  /tmp/kvenv/bin/python scripts/generate-kokoro-vo.py config/fixtures/<id>.json   voice the lines (Kokoro-82M, Apache-2.0)
  python3 scripts/dark-lamp-fixture.py config/dark-lamp/<id>.json --layout   place every line on the reference-matched timeline

The script file holds the reference ({id, seconds}), the target runtime (within ±3 s of the reference, CLAUDE.md), the
metadata, the amber subtitle words (`accent`) and the lines as [speaker, text, acts?] (acts = DarkLamp acting cues: tear, sad,
calm, sigh, lookdown, lookup, protest, smile, lower, raise, relief). Speaker A = am_michael (the hero, deeper and vulnerable),
B = bm_george (calm and grounded), the same two voices as Dark-Lamp #1, so the series keeps its two characters. A script may
name its own `voices` ({speaker: [kokoro voice, name]}) and a third, off-screen speaker C (the playroom set's wishing star, #7).
--layout keeps 0.4 s of room tone before the first line and a >= 2 s music tail after the last one, and spreads the rest as
pauses between the lines (>= 0.3 s, VO_GAP), longer before and after the emotional beats (tear / sad / sigh / lookdown / relief).
A row's 4th field may pin the line to a reference timecode ({"at": seconds}); when every line is pinned, --layout places
each one exactly there and only checks the gaps (>= 0.3 s) and the tail (>= 2 s): the alone set (#8), where the voiced lines
are a silent reference's own text beats.
Voiced clips are kept when a line's text, voice and speed are unchanged (generate-kokoro-vo.py hashes them).
"""
import argparse, importlib.util, json, math, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICES = {"A": ("am_michael", "Kokoro Michael"), "B": ("bm_george", "Kokoro George")}
SPEED = {"A": 1.04, "B": 1.0}
START, TAIL, MIN_GAP = 0.4, 2.0, 0.3
HEAVY = {"tear", "sad", "sigh", "lookdown", "relief"}
# Option 7 sips (owner, Dec 21 2026, 2:49 PM PKT): the figure beside the mug (`cup`) sips only while the OTHER figure talks,
# 1–5 sips per video. Each takes SIP_DUR s (DarkLamp.tsx SIP.dur) and starts SIP_LEAD s into a calm line of the other
# speaker that runs >= SIP_MIN s; never during a tear / sad / sigh / lookdown / lower beat or 7 s after a tear, never in the
# first 3 s or the closing 8 s, and it ends >= 0.3 s before the sipper's next line. Up to SIPS, spread at 1/5 … 4/5 of the runtime.
SIP_DUR, SIP_LEAD, SIP_MIN, SIPS = 2.4, 0.35, 3.0, 4
NO_SIP = HEAVY | {"lower", "protest"}
# the sets that carry the plain mug: Option 7 (seated at the desk) and the playroom (#7: the grown-up's mug on the toy cabinet)
SIP_SETS = ("option7", "playroom", "printer", "gate", "kitchen", "runner", "hotel", "arcade", "diner", "deadline", "family", "convo")


def _norm(w):
    return "".join(c for c in w.lower() if c.isalnum())


def caption_words(caption, words):
    """[[word, start, end], ...] for each caption word, timed from the spoken words (Stage 2.5: caption_text may differ from
    tts_text, e.g. "do not" spoken / "don't" shown): equal words keep their timing, a changed run spans the spoken run."""
    import difflib
    cap = caption.split()
    a, b = [_norm(w[0]) for w in words], [_norm(w) for w in cap]
    out = [None] * len(cap)
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(a=a, b=b, autojunk=False).get_opcodes():
        if op == "equal":
            for k in range(j2 - j1):
                out[j1 + k] = [cap[j1 + k], words[i1 + k][1], words[i1 + k][2]]
        elif j2 > j1:
            s0 = words[min(i1, len(words) - 1)][1] if i2 > i1 else (words[i1 - 1][2] if i1 else words[0][1])
            e0 = words[i2 - 1][2] if i2 > i1 else s0
            for k in range(j2 - j1):
                out[j1 + k] = [cap[j1 + k], round(s0 + (e0 - s0) * k / (j2 - j1), 3), round(s0 + (e0 - s0) * (k + 1) / (j2 - j1), 3)]
    return out


def build(spec, old):
    prev = {l["file"]: l for l in (old or {}).get("race", {}).get("voiceover", [])}
    speed = spec.get("speed", SPEED)
    voices = {k: tuple(v) for k, v in spec.get("voices", VOICES).items()}
    lines = []
    for i, row in enumerate(spec["lines"]):
        who, text = row[0], row[1]
        f = f"{spec['short']}-{i + 1:02d}.mp3"
        ln = {"at": 0.0, "speaker": who, "text": text, "file": f, "voice": voices[who][0], "speed": speed[who],
              "voice_name": voices[who][1], "gain": 3.0}
        if len(row) > 2 and row[2]:
            ln["acts"] = row[2]
        if len(row) > 3 and row[3].get("caption") and row[3]["caption"] != text:
            ln["caption"] = row[3]["caption"]  # Stage 2.5: the on-screen caption_text when it differs from the spoken tts_text
        if len(row) > 3 and row[3].get("pause_after"):
            ln["pause_after"] = row[3]["pause_after"]  # extra seconds of room before the next line (e.g. to finish a sip)
        if len(row) > 3 and row[3].get("at") is not None:
            ln["pin_at"] = row[3]["at"]  # a reference-locked start time (s): --layout places the line exactly there
        p = prev.get(f)
        if p and p.get("text") == text and p.get("speed") == ln["speed"] and p.get("voice") == ln["voice"]:
            for k in ("at", "dur", "model", "licence", "hash", "words"):
                if k in p:
                    ln[k] = p[k]
        if ln.get("caption") and ln.get("words"):
            ln["caption_words"] = caption_words(ln["caption"], ln["words"])
        lines.append(ln)
    T = spec["seconds"]
    meta = {"title": spec["seo_title"], "description": spec["description"], "tags": spec["tags"], "pinned_comment": spec["pinned_comment"]}
    return {
        "id": spec["id"], "template": "race", "format": "race", "voice": "kokoro", "palette": "warm-amber",
        "audio": f"score-{spec['id']}.mp3", "title": spec["title"],
        **({"reference": spec["reference"]} if "reference" in spec else {"original": spec["original"]}),
        "race": {"layout": spec["id"], "seconds": T, "header": spec["title"] if spec.get("set") == "alone" else "", "finish": round(T - 5, 1), "prompt_at": round(T - 5, 1),
                 "end_prompt": "", "resets": [],
                 "racers": [{"name": "YOU", "role": "steady", "color": "150,150,155", "winner": True},
                            {"name": "INNER VOICE", "role": "steady", "color": "20,20,24"}],
                 "music": {"seed": spec["music"]["seed"], "track": f"score-{spec['id']}.mp3", **({"official": True} if spec["music"].get("official") else {})},
                 "sfx_pack": {"swap": ["soft-pop", "chime", "air-whoosh"]}, "open_hit": 0,
                 "master_trim_db": (old or {}).get("race", {}).get("master_trim_db", 0.0),
                 "accent": spec["accent"], "voiceover": lines,
                 **({"set": spec["set"]} if spec.get("set") else {}),
                 **({"scene": spec["scene"]} if spec.get("scene") else {}),
                 **({"cup": spec.get("cup", "A")} if spec.get("set") in SIP_SETS else {}),
                 **({"sip_lines": spec["sip_lines"]} if spec.get("sip_lines") else {})},
        "seo_title": spec["seo_title"], "pinned_comment": spec["pinned_comment"], "scenes": [],
        "hashtags": spec["hashtags"], "upload_meta": meta, "description": spec["description"],
    }


def place_sips(race):
    """race.sips for a mug set (race.set in SIP_SETS), from the voiced timeline."""
    if race.get("set") not in SIP_SETS:
        race.pop("sips", None)
        return
    lines, T, cup = race["voiceover"], race["seconds"], race.get("cup", "A")
    if any("dur" not in l for l in lines):
        return
    tears = [l["at"] for l in lines if "tear" in l.get("acts", [])]
    cands = []
    for i, l in enumerate(lines):
        s0 = l["at"] + SIP_LEAD
        nxt = next((n["at"] for n in lines[i + 1:] if n["speaker"] == cup), T)
        if (l["speaker"] != cup and l["dur"] >= SIP_MIN and not set(l.get("acts", [])) & NO_SIP and s0 >= 3
                and s0 + SIP_DUR <= T - 8 and s0 + SIP_DUR <= nxt - 0.3 and not any(0 <= s0 - a < 7 for a in tears)):
            cands.append(round(s0, 2))
    want = race.get("sip_lines")
    if want:  # the assignment names the lines (1-based) the listener sips under: one sip each. Same safety rules, except a
        # line shorter than SIP_MIN still qualifies when the whole sip fits inside it (it ends before the line does).
        ok = []
        for i in want:
            l = lines[i - 1]
            s0 = round(l["at"] + SIP_LEAD, 2)
            nxt = next((n["at"] for n in lines[i:] if n["speaker"] == cup), T)
            if (l["speaker"] != cup and not set(l.get("acts", [])) & NO_SIP and s0 >= 3 and s0 + SIP_DUR <= T - 8
                    and s0 + SIP_DUR <= min(nxt - 0.3, l["at"] + max(l["dur"], SIP_MIN)) and not any(0 <= s0 - a < 7 for a in tears)):
                ok.append(s0)
        race["sips"] = sorted(ok)
        if len(race["sips"]) != len(want):
            sys.exit(f"sip_lines {want}: only {race['sips']} fit (each needs a calm line of the other speaker >= {SIP_MIN} s"
                     f" that ends >= 0.3 s before the sipper talks); add pause_after or slow the line")
        return
    picked = []
    for k in range(1, SIPS + 1):
        left = [c for c in cands if c not in picked and all(abs(c - p) >= 8 for p in picked)]
        if left:
            picked.append(min(left, key=lambda c: abs(c - T * k / (SIPS + 1))))
    race["sips"] = sorted(picked)


def layout_pinned(lines, T):
    """Every line pinned to its reference timecode (`at` in the script row): the line starts exactly there; the gaps keep
    >= MIN_GAP of air and the last line >= TAIL of music before the loop, or the build stops."""
    prev_end = START
    for i, l in enumerate(lines):
        l["at"] = round(l["pin_at"], 2)
        if l["at"] < prev_end + (MIN_GAP if i else 0):
            sys.exit(f"line {i + 1:02d} pinned at {l['at']} s starts before line {i:02d} ends + {MIN_GAP} s ({prev_end:.2f} s): move the pin or speed the line up")
        prev_end = l["at"] + l["dur"]
    if T - prev_end < TAIL:
        sys.exit(f"the last line ends at {prev_end:.2f} s: only {T - prev_end:.2f} s of tail (needs {TAIL} s)")
    print(f"pinned timeline: last line ends {prev_end:.2f} s, tail {T - prev_end:.2f} s")


def layout(video):
    lines = video["race"]["voiceover"]
    if any("dur" not in l for l in lines):
        sys.exit("voice the lines first (generate-kokoro-vo.py)")
    T = video["race"]["seconds"]
    if any("pin_at" in l for l in lines):
        if not all("pin_at" in l for l in lines):
            sys.exit("pin every line's `at` or none")
        return layout_pinned(lines, T)
    speech = sum(l["dur"] for l in lines)
    n = len(lines)
    w = []
    for i in range(1, n):
        a, b = set(lines[i - 1].get("acts", [])), set(lines[i].get("acts", []))
        w.append(1.0 + 1.2 * bool(b & HEAVY) + 0.8 * bool(a & {"tear", "sigh"}) + 0.5 * (lines[i - 1]["speaker"] == lines[i]["speaker"]))
    fixed = sum(l.get("pause_after", 0) for l in lines[:-1])
    extra = T - START - TAIL - speech - MIN_GAP * (n - 1) - 0.05 * (n - 1) - fixed
    print(f"speech {speech:.2f} s in {T} s: {extra:.2f} s of extra pause over {n - 1} gaps")
    if extra < 0:
        sys.exit(f"too long by {-extra:.2f} s: raise the voice speed in the script file")
    t = START
    for i, l in enumerate(lines):
        # round each start down from the unrounded running time, so 2-decimal rounding never piles up and eats the tail
        l["at"] = math.floor(t * 100) / 100
        if i < n - 1:
            t += l["dur"] + MIN_GAP + 0.05 + l.get("pause_after", 0) + extra * w[i] / sum(w)
    last = lines[-1]["at"] + lines[-1]["dur"]
    print(f"last line ends {last:.2f} s, tail {T - last:.2f} s")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--layout", action="store_true")
    a = ap.parse_args()
    spec = json.load(open(os.path.join(ROOT, a.script) if not os.path.isabs(a.script) else a.script, encoding="utf-8"))
    # pre-TTS gate (owner, Dec 21 2026, 5:17 PM PKT): known Kokoro pitfalls in config/pronunciation_map.json stop the
    # build before a single line is voiced
    gates = importlib.util.spec_from_file_location("dialogue_gates", os.path.join(ROOT, "scripts", "dialogue-gates.py"))
    dg = importlib.util.module_from_spec(gates)
    gates.loader.exec_module(dg)
    pron = dg.pronunciation_failures([(f"line {i + 1:02d}", l[1], dg.script_voice(spec, l[0])) for i, l in enumerate(spec["lines"])])
    if pron:
        sys.exit("pre-TTS FAIL:\n" + "\n".join("  " + f for f in pron))
    out = os.path.join(ROOT, "config", "fixtures", f"{spec['id']}.json")
    old = json.load(open(out, encoding="utf-8")) if os.path.exists(out) else None
    video = build(spec, old)
    if a.layout:
        layout(video)
    place_sips(video["race"])
    if video["race"].get("sips") is not None:
        print("sips at", video["race"]["sips"], "(cup:", video["race"]["cup"] + ")")
    with open(out, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(video, indent=2, ensure_ascii=False) + "\n")
    print("wrote", os.path.relpath(out, ROOT))


if __name__ == "__main__":
    main()
