"""Import an externally generated voiceover clip (e.g. ElevenLabs via the Claude connector) into the pipeline.
  python scripts/import-voice.py <video-id> <scene-number> <url-or-file> [provider-label]
Trims dead air, computes word timings, saves public/voiceovers/<id>-s<n>.mp3 and updates manifest.json.
generate-voice.py keeps imported clips as long as the scene text is unchanged."""
import hashlib, json, os, sys, tempfile, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice_align import trim_and_time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
vid, n, src = sys.argv[1], int(sys.argv[2]), sys.argv[3]
label = sys.argv[4] if len(sys.argv) > 4 else "elevenlabs:connector"
data = json.load(open(os.path.join(ROOT, "scripts.json"), encoding="utf-8"))
video = next(v for v in data["videos"] if v["id"] == vid)
text = video["scenes"][n - 1]["text"]
mpath = os.path.join(ROOT, "public", "voiceovers", "manifest.json")
man = json.load(open(mpath, encoding="utf-8")) if os.path.exists(mpath) else {}
with tempfile.TemporaryDirectory() as tmp:
    raw = os.path.join(tmp, "in.mp3")
    if src.startswith("http"): urllib.request.urlretrieve(src, raw)
    else: raw = src
    fname = f"{vid}-s{n}.mp3"
    dur, starts = trim_and_time(raw, os.path.join(ROOT, "public", "voiceovers", fname), text)
entry = man.setdefault(vid, {"total": 0, "scenes": []})
while len(entry["scenes"]) < len(video["scenes"]): entry["scenes"].append(None)
entry["scenes"][n - 1] = {"file": f"voiceovers/{fname}", "duration": dur, "words": starts, "text": text,
                          "hash": hashlib.sha1(f"{label}|{text}".encode()).hexdigest()[:12], "provider": label}
json.dump(man, open(mpath, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
print(f"{vid} s{n}: {dur:.2f}s  words at {starts}")
