"""Stage gates for the two-figure dialogues (owner rule upgrade, Dec 21 2026, 3:38 PM PKT).

  python3 scripts/dialogue-gates.py pretts config/dark-lamp/<id>.json   (or a fixture)
      PRE-TTS: checks every line against config/pronunciation_map.json (known Kokoro-82M pitfalls, owner repo upgrade
      Dec 21 2026, 5:17 PM PKT) and the banned words before a single clip is voiced.
  python3 scripts/dialogue-gates.py lock config/fixtures/<id>.json
      STAGE 2.5: writes the locked single-source-of-truth script config/locked/<id>.json, one scene per spoken line:
      {scene_id, speaker, start, duration_sec, tts_text, caption_text, visual_cue}. tts_text is what Kokoro-82M speaks.
      caption_text is what the subtitles show (the aligned words DarkLamp.tsx draws). The gate checks the pacing against
      ~140 wpm, the pronunciation map, a 0.3 s minimum breathing buffer after every scene (SCENE_BUFFER: the silence
      between a line's last voiced sample and the next line or the end, so fast lines never clip against a transition
      and sip / mug-down SFX land cleanly; 0.3–0.5 s is the target, longer pauses are allowed for acting beats) and
      zero alcohol / drink and zero religious words.
  /tmp/kvenv/bin/python scripts/dialogue-gates.py diff config/fixtures/<id>.json [--master output/<id>.mp4]
      STAGE 3.5: transcribes every voiced clip with Whisper (faster-whisper small.en, local) and diffs tts_text against the
      transcript and caption_text. Numbers are compared as words. Any dropped, added or misheard word fails.
      With --master it also runs ffprobe (1080x1920, 60 fps CFR, yuv420p, bt709, the fixture runtime) and the loudness
      check (-14.0 ± 0.5 LUFS, <= -2.0 dBTP), and flags dead silence > 1.5 s.
      The report goes to docs/qa/<id>-stage35.md.
Both exit 1 on a failure.
"""
import argparse, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WPM, WPM_TOL = 140, 0.25  # spoken pace target and the allowed spread, words per minute of speech
SCENE_BUFFER = (0.3, 0.5)  # owner, Dec 21 5:17 PM PKT: each scene keeps 0.3–0.5 s of air past its spoken TTS (minimum enforced)
END_TAIL = 1.5  # the last line also needs at least this much music tail before the loop
PRONUNCIATION_MAP = os.path.join(ROOT, "config", "pronunciation_map.json")
BANNED = ["alcohol", "beer", "wine", "whiskey", "whisky", "vodka", "liquor", "cocktail", "drunk", "booze", "shots", "bar",
          "pub", "champagne", "christmas", "xmas", "easter", "eid", "diwali", "hanukkah", "ramadan", "church", "mosque",
          "temple", "pray", "prayer", "god", "jesus", "allah", "bible", "quran", "santa", "holy", "heaven", "religion"]
ACTS = {"tear": "a tear wells in A's eye and rolls", "sad": "A's sad face starts", "calm": "A settles",
        "sigh": "A's shoulders drop", "lookdown": "A looks down at the desk", "lookup": "A looks up, puzzled",
        "protest": "A's brows knit, a firmer open palm", "smile": "a brief small smile on A",
        "lower": "A's gesture hand sinks to the desk", "raise": "A's open hand comes back up",
        "relief": "both smile, A's eyes soften",
        # the playroom set (#7)
        "wish": "the wish lands: the star flies into B's spot and bursts", "appear": "B (the grown-up self) has just appeared",
        "photo": "B holds up a framed photo of one of his kids", "photo2": "the photo becomes his wife's",
        "noise": "thumps upstairs, the lamp shakes, both look up", "toss": "B tosses a red block to the kid",
        "catch": "the kid catches the block and keeps it on his palm", "star": "the wishing star comes back for the kid"}
WHO = {"A": "A (grey hero, left)", "B": "B (calm, right)", "C": "C (the wishing star, off-screen voice)"}


ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def spell(n):
    """0–9999 in words; four-digit years the way they are said (1943 → nineteen forty three, 2000 → two thousand)."""
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if 1100 <= n <= 9999 and n % 1000 >= 10 and not 2000 <= n < 2010:
        hi, lo = divmod(n, 100)
        return spell(hi) + " " + ("hundred" if lo == 0 else ("oh " + ONES[lo] if lo < 10 else spell(lo)))
    if n < 1000:
        return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + spell(n % 100))
    return spell(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + spell(n % 1000))


def norm(text):
    """Lower-case words for comparison: numbers spelled out, hyphens split, other punctuation dropped."""
    t = text.lower().replace("’", "'").replace("-", " ")
    t = re.sub(r"\$(\d+)", r"\1 dollars", t)  # Whisper writes a spoken "eighty dollars" as "$80" (#9)
    t = re.sub(r"\d+", lambda m: " " + spell(int(m.group(0))) + " ", t)
    return [w for w in re.sub(r"[^a-z' ]", " ", t).split() if w.strip("'")]


CONTRACTIONS = {"don't": "do not", "doesn't": "does not", "didn't": "did not", "isn't": "is not", "aren't": "are not",
                "wasn't": "was not", "can't": "cannot", "won't": "will not", "i'm": "i am", "you're": "you are",
                "it's": "it is", "that's": "that is", "i'll": "i will", "i've": "i have", "you've": "you have"}


def caption_of(l):
    """The subtitle words DarkLamp.tsx draws: a Stage 2.5 caption override (`caption` + `caption_words`, e.g. "don't" shown
    for a spoken "do not") or else the spoken words."""
    return " ".join(w[0] for w in (l["caption_words"] if l.get("caption") and l.get("caption_words") else l.get("words", [])))


def spoken(words):
    """A caption's words as they are said: only a caption override may differ from tts_text, and only by contractions."""
    return " ".join(CONTRACTIONS.get(w, w) for w in words).split()


def load(path):
    p = path if os.path.isabs(path) else os.path.join(ROOT, path)
    return json.load(open(p, encoding="utf-8"))


def pronunciation_map(path=PRONUNCIATION_MAP):
    return json.load(open(path, encoding="utf-8"))["entries"]


def pronunciation_hits(text, entries=None, voice=None):
    """Known Kokoro pitfalls in one spoken line: [(entry, matched text)]. An entry with `voices` only applies to lines
    spoken by one of those Kokoro voices (a line whose voice is unknown is checked against every entry)."""
    entries = pronunciation_map() if entries is None else entries
    t = " ".join(text.lower().replace("’", "'").split())
    hits = []
    for e in entries:
        if voice and e.get("voices") and voice not in e["voices"]:
            continue
        m = e["match"].lower()
        if e.get("scope") == "line":
            if t.strip(" .!") == m.strip(" .!"):
                hits.append((e, text))
        elif re.search(r"(?<![a-z'])" + re.escape(m) + r"(?![a-z'])", t):
            hits.append((e, m))
    return hits


def pronunciation_failures(lines, entries=None):
    """lines: [(label, text)] or [(label, text, kokoro voice)] → one failure per known pitfall, with the verified fix."""
    entries = pronunciation_map() if entries is None else entries
    return [f"{label}: known Kokoro pitfall '{hit}' ({e['id']}): use '{e['use']}'. {e['why']}"
            for label, text, *v in lines for e, hit in pronunciation_hits(text, entries, v[0] if v else None)]


def banned_hits(blob):
    return sorted({b for b in BANNED if re.search(rf"\b{b}\b", blob.lower())})


def buffer_failures(lines, seconds):
    """Every scene keeps >= SCENE_BUFFER[0] s of silence after its voiced clip; the last one >= END_TAIL s before the end."""
    f = []
    for i, l in enumerate(lines):
        end = l["at"] + l["dur"]
        nxt = lines[i + 1]["at"] if i + 1 < len(lines) else seconds
        need = SCENE_BUFFER[0] if i + 1 < len(lines) else END_TAIL
        if nxt - end < need - 1e-6:
            f.append(f"scene {i + 1:02d}: only {nxt - end:.2f} s after the line ends, needs >= {need:.1f} s of breathing buffer")
    return f


def script_voice(script, speaker):
    """The Kokoro voice a dark-lamp script gives a speaker (its own `voices`, else the series pair A am_michael / B bm_george)."""
    return (script.get("voices") or {}).get(speaker, [{"A": "am_michael", "B": "bm_george"}.get(speaker)])[0]


def pretts(script):
    """Pre-TTS check on a dark-lamp script (config/dark-lamp/<id>.json, [speaker, text, acts] lines) or a fixture."""
    if "race" in script:
        lines = [(f"scene {i + 1:02d}", l["text"], l.get("voice")) for i, l in enumerate(script["race"]["voiceover"])]
        meta = script.get("upload_meta", {})
    else:
        lines = [(f"line {i + 1:02d}", l[1], script_voice(script, l[0])) for i, l in enumerate(script["lines"])]
        meta = script
    fails = pronunciation_failures(lines)
    blob = " ".join([l[1] for l in lines] + [str(meta.get(k, "")) for k in ("title", "seo_title", "description", "pinned_comment")])
    hits = banned_hits(blob)
    if hits:
        fails.append(f"banned drink / religious words: {', '.join(hits)}")
    print(f"pre-TTS: {len(lines)} lines checked against {len(pronunciation_map())} known Kokoro pitfalls")
    return fails


def lock(video):
    r = video["race"]
    lines, sips, cup = r["voiceover"], r.get("sips", []), r.get("cup")
    scenes, fails = [], []
    for i, l in enumerate(lines):
        cap = caption_of(l)
        cue = [f"{WHO[l['speaker']]} speaks"
               + {"A": " with an open palm", "B": " with a small hand gesture", "C": ", the star glows with each word"}[l["speaker"]]]
        cue += [ACTS[a] for a in l.get("acts", []) if a in ACTS]
        for s in sips:
            if l["at"] <= s <= l["at"] + l["dur"]:
                cue.append(f"{cup} sips from the plain mug at {s:.2f} s (sip SFX {s + 0.98:.2f} s)")
        scenes.append({"scene_id": f"{i + 1:02d}", "speaker": l["speaker"], "start": l["at"], "duration_sec": l["dur"],
                       "tts_text": l["text"], "caption_text": cap, "visual_cue": "; ".join(cue)})
        if spoken(norm(cap)) != spoken(norm(l["text"])):
            fails.append(f"scene {i + 1:02d}: caption_text differs from tts_text: {cap!r} vs {l['text']!r}")
    words = sum(len(norm(l["text"])) for l in lines)
    speech = sum(l["dur"] for l in lines)
    wpm = 60 * words / speech
    if abs(wpm - WPM) > WPM * WPM_TOL:
        fails.append(f"spoken pace {wpm:.0f} wpm is outside {WPM} ± {int(WPM * WPM_TOL)}")
    meta = video.get("upload_meta", {})
    blob = " ".join([l["text"] for l in lines] + [meta.get("title", ""), meta.get("description", ""), " ".join(meta.get("tags", [])),
                     meta.get("pinned_comment", ""), video.get("title", "")]).lower()
    hits = banned_hits(blob)
    if hits:
        fails.append(f"banned drink / religious words: {', '.join(hits)}")
    pron = pronunciation_failures([(f"scene {i + 1:02d}", l["text"], l.get("voice")) for i, l in enumerate(lines)])
    fails += pron
    buf = buffer_failures(lines, r["seconds"])
    fails += buf
    for i, sc in enumerate(scenes):
        nxt = lines[i + 1]["at"] if i + 1 < len(lines) else r["seconds"]
        sc["buffer_sec"] = round(nxt - (lines[i]["at"] + lines[i]["dur"]), 3)
    out = {"id": video["id"], "reference": video.get("reference"), "seconds": r["seconds"], "set": r.get("set"), "cup": cup,
           "sips": sips, "pace": {"words": words, "speech_sec": round(speech, 2), "wpm": round(wpm, 1), "target_wpm": WPM,
           "runtime_wpm": round(60 * words / r["seconds"], 1)}, "content_check": {"banned_hits": hits},
           "pronunciation_check": {"map_entries": len(pronunciation_map()), "hits": pron},
           "buffer_check": {"min_sec": SCENE_BUFFER[0], "target_sec": list(SCENE_BUFFER), "end_tail_sec": END_TAIL,
                            "shortest_sec": min(sc["buffer_sec"] for sc in scenes), "fails": buf}, "scenes": scenes}
    path = os.path.join(ROOT, "config", "locked", f"{video['id']}.json")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(out, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote {os.path.relpath(path, ROOT)}: {len(scenes)} scenes, {words} words, {wpm:.0f} wpm of speech")
    return fails


def master_checks(video, mp4):
    out, fails = [], []
    pr = json.loads(subprocess.check_output(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", mp4]))
    v = next(s for s in pr["streams"] if s["codec_type"] == "video")
    dur = float(pr["format"]["duration"])
    spec = (v["width"], v["height"], v["r_frame_rate"], v.get("pix_fmt"), v.get("color_space"))
    out.append(f"ffprobe: {v['width']}x{v['height']}, {v['r_frame_rate']} fps, {v.get('pix_fmt')}, {v.get('color_space')}, "
               f"{v.get('nb_frames')} frames, {dur:.3f} s")
    if spec != (1080, 1920, "60/1", "yuv420p", "bt709") or abs(dur - video["race"]["seconds"]) > 0.05:
        fails.append("ffprobe: not 1080x1920 60/1 yuv420p bt709 at the fixture runtime")
    log = subprocess.run(["ffmpeg", "-nostats", "-i", mp4, "-af", "ebur128=peak=true,silencedetect=n=-50dB:d=1.5", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])
    peak = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", log)[-1])
    silences = re.findall(r"silence_start: ([\d.]+)", log)
    out.append(f"loudness: {lufs:.1f} LUFS integrated, true peak {peak:.1f} dBTP, dead silence > 1.5 s: {len(silences)}")
    if abs(lufs + 14) > 0.5 or peak > -2.0:
        fails.append(f"loudness {lufs} LUFS / {peak} dBTP outside -14.0 ± 0.5 / <= -2.0")
    if silences:
        fails.append(f"dead silence > 1.5 s at {', '.join(silences)} s")
    return out, fails


def diff(video, master=None):
    import numpy as np
    from faster_whisper import WhisperModel
    model = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4)
    rows, fails, heard = [], [], []
    for i, l in enumerate(video["race"]["voiceover"]):
        f = os.path.join(ROOT, "public", "voiceovers", l["file"])
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
        segs, _ = model.transcribe(np.frombuffer(raw, np.float32), beam_size=5, language="en", condition_on_previous_text=False)
        asr = " ".join(s.text.strip() for s in segs)
        heard.append({"scene_id": f"{i + 1:02d}", "speaker": l["speaker"], "text": asr})
        cap = caption_of(l)
        a, b, c = norm(l["text"]), norm(asr), norm(cap)
        ok = a == b and spoken(c) == spoken(a)  # speech word for word; the caption may differ only by contractions
        rows.append(f"| {i + 1:02d} | {l['speaker']} | {l['text']} | {asr} | {'PASS' if ok else 'FAIL'} |")
        if not ok:
            fails.append(f"scene {i + 1:02d}: tts {' '.join(a)!r} / asr {' '.join(b)!r} / caption {' '.join(c)!r}")
    out = [f"# STAGE 3.5 — {video['id']}", "", "3-way diff: locked tts_text ↔ Whisper (faster-whisper small.en, int8, per clip) ↔ "
           "caption_text (the aligned subtitle words). Words are compared lower-case, numbers as words, punctuation dropped.", "",
           "| Scene | Who | tts_text | Whisper | Result |", "|---|---|---|---|---|", *rows, ""]
    if master:
        m, mf = master_checks(video, master)
        out += ["## Master", "", *[f"- {x}" for x in m], ""]
        fails += mf
    out += ["## Result", "", "PASS" if not fails else "FAIL", "", *[f"- {x}" for x in fails]]
    # the per-clip transcript for scripts/gate1_dialogue_check.py (owner, Dec 22 2026, 1:25 PM PKT)
    wpath = os.path.join(ROOT, "docs", "qa", f"{video['id']}-whisper.json")
    os.makedirs(os.path.dirname(wpath), exist_ok=True)
    with open(wpath, "w", encoding="utf-8") as fh:
        fh.write(json.dumps({"id": video["id"], "source": "per-clip", "model": "faster-whisper small.en int8", "scenes": heard},
                            indent=2, ensure_ascii=False) + "\n")
    path = os.path.join(ROOT, "docs", "qa", f"{video['id']}-stage35.md")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(out) + "\n")
    print(f"wrote {os.path.relpath(path, ROOT)}")
    return fails


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("stage", choices=["pretts", "lock", "diff"])
    ap.add_argument("fixture")
    ap.add_argument("--master")
    a = ap.parse_args()
    video = load(a.fixture)
    fails = pretts(video) if a.stage == "pretts" else lock(video) if a.stage == "lock" else diff(video, a.master)
    for f in fails:
        print("✗", f)
    print("PASS" if not fails else "FAIL")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
