"""Free cloud voiceover generator (edge-tts, no API key).
For every video + scene in scripts.json it creates public/voiceovers/<id>-s<n>.mp3,
measures the exact duration (mutagen) and word timings, and writes public/voiceovers/manifest.json.

  python scripts/generate-voice.py              # default voice: Ava (warm, soft)
  python scripts/generate-voice.py --voice emma # optional: Emma
  per video in scripts.json: "voice": "ava" | "emma" | "none"
Unchanged clips (same text + voice) are skipped, so re-runs are fast.
"""
import argparse, asyncio, hashlib, json, os, re, sys
import edge_tts
from mutagen.mp3 import MP3

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "voiceovers")
MANIFEST = os.path.join(OUT, "manifest.json")
VOICES = {"ava": "en-US-AvaNeural", "emma": "en-US-EmmaNeural"}
RATE, PITCH = "-10%", "-2Hz"   # calm, warm, healing tone
BREATH = 0.5                    # pause after each scene (seconds) — must match src/timing.ts
LEAD = {"unsent-note": 0.6}     # typing-dots lead-in before the voice, per template
TARGET = (11.0, 15.0)           # ideal runtime for completion rate

norm = lambda w: re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))

def align(display_words, boundaries, total):
    """Map each on-screen word to the time it is spoken."""
    starts, j = [], 0
    for w in display_words:
        n = norm(w)
        if not n:  # e.g. "..." — appears with the previous word
            starts.append(starts[-1] if starts else 0.0); continue
        hit = None
        for k in range(j, min(j + 4, len(boundaries))):
            b = norm(boundaries[k][0])
            if b and (b == n or n.startswith(b) or b.startswith(n)):
                hit = k; break
        if hit is None and j < len(boundaries): hit = j
        if hit is None:
            starts.append(min(total, (starts[-1] if starts else 0.0) + 0.25)); continue
        starts.append(round(boundaries[hit][1], 3)); j = hit + 1
    return starts

async def synth(text, voice, path):
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    for attempt in range(4):
        try:
            c = edge_tts.Communicate(text, voice, rate=RATE, pitch=PITCH, boundary="WordBoundary", proxy=proxy)
            words = []
            with open(path, "wb") as f:
                async for ch in c.stream():
                    if ch["type"] == "audio": f.write(ch["data"])
                    elif ch["type"] == "WordBoundary": words.append((ch["text"], ch["offset"] / 1e7))
            return words
        except Exception as e:  # network hiccup → retry
            print(f"  retry {attempt + 1}: {e}"); await asyncio.sleep(2 + attempt * 3)
    raise RuntimeError(f"edge-tts failed for: {text}")

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--voice", default=os.environ.get("VOICE", "ava"), choices=list(VOICES))
    args = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    data = json.load(open(os.path.join(ROOT, "scripts.json"), encoding="utf-8"))
    old = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
    manifest = {"_meta": {"breath": BREATH, "lead": LEAD, "rate": RATE, "pitch": PITCH,
                          "chime": os.path.exists(os.path.join(ROOT, "public", "sfx", "chime.mp3")),
                          "sfx": {k: os.path.exists(os.path.join(ROOT, "public", "sfx", f"{k}.mp3")) for k in ("soft-pop", "air-whoosh", "deep-hit", "chime")}}}
    warn = False
    for v in data["videos"]:
        key = v.get("voice", args.voice)
        if key == "none": continue
        voice = VOICES.get(key, VOICES["ava"]); scenes = []
        for n, s in enumerate(v["scenes"], 1):
            text = s["text"]; h = hashlib.sha1(f"{voice}|{RATE}|{PITCH}|{text}".encode()).hexdigest()[:12]
            fname = f"{v['id']}-s{n}.mp3"; path = os.path.join(OUT, fname)
            prev = (old.get(v["id"], {}).get("scenes") or [None] * 99)
            prev = prev[n - 1] if len(prev) >= n else None
            if prev and prev.get("hash") == h and os.path.exists(path):
                scenes.append(prev); continue
            words = await synth(text, voice, path)
            dur = round(MP3(path).info.length, 3)
            display = text.split()
            scenes.append({"file": f"voiceovers/{fname}", "duration": dur, "words": align(display, words, dur), "hash": h})
            print(f"{v['id']} s{n}: {dur:.2f}s  “{text}”")
        lead = LEAD.get(v.get("template", "metaphor"), 0.0)
        total = round(sum(lead + s["duration"] + BREATH for s in scenes), 2)
        manifest[v["id"]] = {"voice": voice, "total": total, "scenes": scenes}
        flag = "" if TARGET[0] <= total <= TARGET[1] else f"  ⚠ outside {TARGET[0]:.0f}–{TARGET[1]:.0f}s target"
        warn |= bool(flag); print(f"→ {v['id']}: {total}s total{flag}")
    # remove clips that no longer belong to any video
    keep = {s["file"].split("/")[-1] for k, m in manifest.items() if k != "_meta" for s in m["scenes"]}
    for f in os.listdir(OUT):
        if f.endswith(".mp3") and f not in keep: os.remove(os.path.join(OUT, f))
    json.dump(manifest, open(MANIFEST, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("wrote public/voiceovers/manifest.json" + ("  (some videos outside target runtime)" if warn else ""))

if __name__ == "__main__":
    asyncio.run(main())
