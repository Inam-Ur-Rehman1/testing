"""Voiceover generator → public/voiceovers/<id>-s<n>.mp3 + public/voiceovers/manifest.json (exact durations + word timings).
Per video "voice":
  "eleven"       ElevenLabs eleven_multilingual_v2 (needs ELEVENLABS_API_KEY; voice = ELEVENLABS_VOICE_ID or Adam
                 pNInz6obpgDQGcFmaJgB; stability .50, similarity .80, style .30). Without a key → falls back to "christopher".
  "ava" (default) / "emma"          free edge-tts, warm calm female (-10% rate, -2Hz pitch)
  "christopher" / "andrew"          free edge-tts, deep calm male
  "none"                            no voiceover
Dead air is trimmed with ffmpeg using the exact speech timestamps, so narration starts within ~0.05 s of each cut.
Unchanged lines are skipped (cached by text + voice + settings).
"""
import argparse, asyncio, base64, hashlib, json, os, re, shutil, subprocess, sys, tempfile, urllib.error, urllib.request
import edge_tts
from mutagen.mp3 import MP3

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "voiceovers"); MANIFEST = os.path.join(OUT, "manifest.json")
EDGE = {"ava": ("en-US-AvaNeural", "-10%", "-2Hz"), "emma": ("en-US-EmmaNeural", "-10%", "-2Hz"),
        "christopher": ("en-US-ChristopherNeural", "-4%", "-3Hz"), "andrew": ("en-US-AndrewNeural", "-8%", "-2Hz")}
ELEVEN_DEFAULT = "pNInz6obpgDQGcFmaJgB"  # Adam — deep, calm, authoritative
ELEVEN_SETTINGS = {"stability": 0.50, "similarity_boost": 0.80, "style": 0.30}
BREATH = 0.5; LEAD = {"unsent-note": 0.6}; TARGET = (11.0, 15.0); PAD_IN, PAD_OUT = 0.04, 0.12
CTA_TAIL = 1.0  # extra seconds after the last line for the cliffhanger end card (must match src/timing.ts via manifest)
norm = lambda w: re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))
ffmpeg = lambda: ["ffmpeg"] if shutil.which("ffmpeg") else ["npx", "remotion", "ffmpeg"]

def align(display, spoken, total):
    starts, j = [], 0
    for w in display:
        n = norm(w)
        if not n: starts.append(starts[-1] if starts else 0.0); continue
        hit = None
        for k in range(j, min(j + 4, len(spoken))):
            b = norm(spoken[k][0])
            if b and (b == n or n.startswith(b) or b.startswith(n)): hit = k; break
        if hit is None and j < len(spoken): hit = j
        if hit is None: starts.append(min(total, (starts[-1] if starts else 0) + 0.25)); continue
        starts.append(round(spoken[hit][1], 3)); j = hit + 1
    return starts

def trim(src, dst, t0, t1):
    """Cut [t0-PAD_IN, t1+PAD_OUT] → returns the seconds removed from the start."""
    a = max(0.0, t0 - PAD_IN)
    subprocess.run(ffmpeg() + ["-loglevel", "error", "-y", "-i", src, "-ss", f"{a:.3f}", "-to", f"{t1 + PAD_OUT:.3f}",
                               "-af", "afade=t=in:d=0.02", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "160k", dst], check=True, cwd=ROOT)
    return a

async def edge_synth(text, voice, rate, pitch, path):
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    for attempt in range(4):
        try:
            c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary", proxy=proxy)
            words = []
            with open(path, "wb") as f:
                async for ch in c.stream():
                    if ch["type"] == "audio": f.write(ch["data"])
                    elif ch["type"] == "WordBoundary": words.append((ch["text"], ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7))
            return words
        except Exception as e:
            print(f"  retry {attempt + 1}: {e}"); await asyncio.sleep(2 + attempt * 3)
    raise RuntimeError(f"edge-tts failed: {text}")

def eleven_synth(text, voice_id, path):
    body = json.dumps({"text": text, "model_id": "eleven_multilingual_v2", "voice_settings": ELEVEN_SETTINGS}).encode()
    req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128",
                                 data=body, method="POST", headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r: data = json.loads(r.read())
    open(path, "wb").write(base64.b64decode(data["audio_base64"]))
    al = data.get("alignment") or data.get("normalized_alignment") or {}
    chars, st, en = al.get("characters", []), al.get("character_start_times_seconds", []), al.get("character_end_times_seconds", [])
    words, cur, ws, we = [], "", None, None
    for c, a, b in zip(chars, st, en):
        if c.isspace():
            if cur: words.append((cur, ws, we)); cur = ""
            continue
        if not cur: ws = a
        cur += c; we = b
    if cur: words.append((cur, ws, we))
    return words

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--voice", default=os.environ.get("VOICE"), help="override every video's voice")
    args = ap.parse_args(); os.makedirs(OUT, exist_ok=True)
    has_eleven = bool(os.environ.get("ELEVENLABS_API_KEY"))
    eleven_voice = os.environ.get("ELEVENLABS_VOICE_ID") or ELEVEN_DEFAULT
    data = json.load(open(os.path.join(ROOT, "scripts.json"), encoding="utf-8"))
    old = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
    sfx = {k: os.path.exists(os.path.join(ROOT, "public", "sfx", f"{k}.mp3")) for k in ("soft-pop", "air-whoosh", "whoosh", "deep-hit", "sub-drop", "chime", "day100-drop", "tap", "scribble", "tick")}
    manifest = {"_meta": {"breath": BREATH, "lead": LEAD, "chime": sfx["chime"], "sfx": sfx, "ctaTail": CTA_TAIL}}
    for v in data["videos"]:
        key = args.voice or v.get("voice", "ava")
        if key == "none": continue
        use_eleven = key == "eleven" and has_eleven
        if key == "eleven" and not has_eleven: key = "christopher"
        vid = v.get("eleven_voice_id", eleven_voice)
        settings = f"eleven|{vid}|{json.dumps(ELEVEN_SETTINGS)}" if use_eleven else "edge|" + "|".join(EDGE.get(key, EDGE["ava"]))
        scenes = []
        for n, s in enumerate(v["scenes"], 1):
            text = s["text"]; h = hashlib.sha1(f"{settings}|{text}".encode()).hexdigest()[:12]
            fname = f"{v['id']}-s{n}.mp3"; path = os.path.join(OUT, fname)
            prev = (old.get(v["id"], {}).get("scenes") or [])
            prev = prev[n - 1] if len(prev) >= n else None
            if prev and prev.get("hash") == h and os.path.exists(path): scenes.append(prev); continue
            # clips imported with scripts/import-voice.py (e.g. ElevenLabs via the connector) are kept while the text is unchanged
            if prev and str(prev.get("provider", "")).startswith("elevenlabs") and prev.get("text") == text and os.path.exists(path) and v.get("voice") == "eleven":
                scenes.append(prev); continue
            with tempfile.TemporaryDirectory() as tmp:
                raw = os.path.join(tmp, "raw.mp3")
                if use_eleven: words = eleven_synth(text, vid, raw)
                else:
                    voice, rate, pitch = EDGE.get(key, EDGE["ava"]); words = await edge_synth(text, voice, rate, pitch, raw)
                if words: cut = trim(raw, path, words[0][1], words[-1][2])
                else: shutil.copy(raw, path); cut = 0.0
            dur = round(MP3(path).info.length, 3)
            spoken = [(w, max(0.0, a - cut)) for w, a, _ in words]
            scenes.append({"file": f"voiceovers/{fname}", "duration": dur, "words": align(text.split(), spoken, dur), "hash": h, "text": text,
                           "provider": "elevenlabs" if use_eleven else f"edge:{key}"})
            print(f"{v['id']} s{n}: {dur:.2f}s [{scenes[-1]['provider']}] “{text}”")
        lead = LEAD.get(v.get("template", "metaphor"), 0.0)
        holds = sum(float(sc.get("hold", 0)) for sc in v["scenes"])
        total = round(sum(lead + s["duration"] + BREATH for s in scenes) + holds + (CTA_TAIL if v.get("cliffhanger_cta") else 0), 2)
        manifest[v["id"]] = {"total": total, "scenes": scenes}
        viral = v.get("template") in ("day-1-to-100", "side-by-side-stack", "timeline-evolution", "dark-psych-breakdown")
        if viral: total = round(total + 1.5, 2)                     # + blurred end card
        lo, hi = (15.0, 26.0) if viral else TARGET
        flag = "" if lo <= total <= hi else f"  ⚠ outside {lo:.0f}–{hi:.0f}s target"
        print(f"→ {v['id']}: {total}s total{flag}")
    keep = {s["file"].split("/")[-1] for k, m in manifest.items() if not k.startswith("_") for s in m["scenes"] if s}
    # paid ElevenLabs clips are never deleted: they move to the manifest's _archive so they can be reused later
    archive = old.get("_archive", {})
    for vid_old, m in old.items():
        if vid_old.startswith("_") or vid_old in manifest: continue
        paid = [s for s in (m.get("scenes") or []) if s and str(s.get("provider", "")).startswith("elevenlabs")]
        if paid: archive[vid_old] = m
    for m in archive.values():
        keep |= {s["file"].split("/")[-1] for s in m.get("scenes", []) if s}
    if archive: manifest["_archive"] = archive
    for f in os.listdir(OUT):
        if f.endswith(".mp3") and f not in keep: os.remove(os.path.join(OUT, f))
    json.dump(manifest, open(MANIFEST, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("wrote public/voiceovers/manifest.json" + ("" if has_eleven else "  (no ELEVENLABS_API_KEY → free edge-tts voices)"))

if __name__ == "__main__":
    asyncio.run(main())
