#!/usr/bin/env python3
"""On-demand ElevenLabs music tracks for race videos (user, 2026-12-04).

Generates 8 distinct 30 s instrumental race tracks (1–4 driving phonk / synth, 5–8 super-slowed Brazilian phonk ~80–88
BPM for the winning layouts) with the ElevenLabs Music API and 2 SFX with the Sound Effects API,
saves them in the repo and records them in public/audio/race-tracks.json. After that, every 4-hour render rotates across
the cached files and spends 0 credits. It is NEVER run by the automated 4-hour workflow — only by hand, or when the owner
says "generate new ElevenLabs music tracks".

  python3 scripts/generate-elevenlabs-music.py --status     show what is cached / missing (no API call, no credits)
  python3 scripts/generate-elevenlabs-music.py              generate only the MISSING tracks / SFX (needs ELEVENLABS_API_KEY)
  python3 scripts/generate-elevenlabs-music.py --refresh    generate NEW tracks, replacing every race-track-N.mp3 in TRACKS
  python3 scripts/generate-elevenlabs-music.py --normalize  loudness-normalize cached tracks only (no API call)

The key lives in GitHub Secrets, so the usual way is Actions → "ElevenLabs music tracks" → Run workflow (tick "refresh" for
new tracks); the workflow commits the files to the branch it ran on. The key is read
only from the environment and never printed or logged. Before any generation the account's plan is verified: a free plan
(no Music API, attribution required) or an inactive subscription stops the run. ElevenLabs music terms (Exhibit A): paid
plans may use the output for all online commercial use (excluding film, TV, radio and studio games); no attribution.
"""
import datetime as dt
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "public" / "audio"
SFX_DIR = ROOT / "public" / "sfx"
MANIFEST = AUDIO / "race-tracks.json"
TRACK_MS = 30_000
MUSIC_MODELS = ("music_v2_5", "music_v2", "music_v1")  # newest first; the next one is tried if the account / API refuses
MUSIC_FORMAT = "mp3_44100_128"  # 192 kbps downloads need Pro for music / Creator for SFX — 128 kbps works on Starter
SFX_MODEL = "eleven_text_to_sound_v2"
TARGET_LUFS = -10.0  # the procedural synth tracks measure ≈ -9.3 LUFS, so the music / SFX balance stays the same
NO_VOICE = "Instrumental only: no vocals, no voice, no spoken words, no choir, no lyrics."
# Original prompts — mechanics of a race Short (instant energy, a build, a drop), never an artist, song or style-of-a-creator.
TRACKS = [
    {"file": "race-track-1.mp3", "prompt": "Driving dark phonk instrumental for a high-stakes race, 128 BPM, minor key. Starts instantly at full "
     "energy on the first beat with a punchy kick and distorted 808 bass, a tense cowbell lead and a gritty arpeggio. A riser "
     "builds from 7 to 11 seconds, then a hard beat drop at 11 seconds with heavier bass. Tight, loud, clean mix that stays "
     "intense to the end. " + NO_VOICE},
    {"file": "race-track-2.mp3", "prompt": "High-tension retro synthwave race instrumental, 124 BPM, four-on-the-floor kick from the very first "
     "beat, side-chained saw bass, pulsing 16th-note arpeggio and gated snares. Snare-roll build-up from 8 to 12 seconds, "
     "then a big beat drop at 12 seconds with a brighter lead synth. Driving, motivational, cinematic. " + NO_VOICE},
    {"file": "race-track-3.mp3", "prompt": "Aggressive drift phonk instrumental, 140 BPM, heavy sliding 808s and a fast hi-hat groove from second "
     "zero, dark detuned bell melody, tense and relentless. Short filtered build from 9 to 12 seconds, then a slamming drop "
     "at 12 seconds. Punchy, competitive, high energy throughout. " + NO_VOICE},
    {"file": "race-track-4.mp3", "prompt": "Epic hybrid electronic motivational instrumental, 130 BPM: big synth bass, pounding drums and "
     "staccato string-synth stabs from the first beat, rising tension like a final sprint. Clean build-up with a riser "
     "from 8 to 12 seconds, then a powerful beat drop at 12 seconds with a soaring lead. Triumphant but tense. " + NO_VOICE},
    # slowed phonk (user, 2026-12-04): preferred on the smart-vs-hard layout, also in the general rotation
    {"file": "race-track-5.mp3", "style": "slowed-phonk", "prompt": "Heavy super-slowed Brazilian phonk instrumental, dark funk groove at 88 BPM, "
     "hypnotic and confident. Starts instantly on the first beat with a deep distorted 808 sub-bass, a slow swung cowbell "
     "pattern and a crunchy half-time kick and clap. Dark detuned bell melody, wide reverb, slowed-down tape feel. A short "
     "filtered build from 8 to 11 seconds, then the full sub-bass groove drops back in at 11 seconds. Smooth, heavy, cool "
     "and relentless to the end. " + NO_VOICE},
    {"file": "race-track-6.mp3", "style": "slowed-phonk", "prompt": "Dark slowed funk phonk instrumental, 86 BPM, massive deep sub-bass and "
     "punchy distorted 808 slides from second zero, a lazy swung hi-hat and cowbell groove, eerie slowed vocal-free synth "
     "pad and a minor-key bell hook. Laid-back but powerful, like effortless control. Brief breakdown from 9 to 11 seconds, "
     "then a heavy bass drop at 11 seconds. Clean, loud, hypnotic mix. " + NO_VOICE},
    # 2026-12-07 (user): 2 more super-slowed dark Brazilian funk tracks for the slowed-phonk pool on every winning layout
    {"file": "race-track-7.mp3", "style": "slowed-phonk", "prompt": "Super-slowed dark Brazilian funk phonk instrumental at 82 BPM, moody "
     "tension from the first beat. Heavy rumbling 808 sub-bass with long pitch slides, a slow syncopated tamborzao kick pattern, "
     "crisp half-time snare, a haunting slowed minor-key synth lead and dark reverb. Tension builds from 8 to 11 seconds, then "
     "a heavy sub-bass drop at 11 seconds, menacing and steady to the end. " + NO_VOICE},
    {"file": "race-track-8.mp3", "style": "slowed-phonk", "prompt": "Slow heavy Brazilian phonk / dark funk instrumental at 86 BPM, starts "
     "instantly with a distorted deep 808 bassline and a dragging swung cowbell, slowed-tape texture, dark atmospheric pad and a "
     "tense plucked minor melody. A filtered breakdown from 9 to 11 seconds, then the full groove slams back at 11 seconds with "
     "massive sub-bass. Hypnotic, confident, clean loud mix. " + NO_VOICE},
]
SFX = [
    {"file": "eleven-impact.mp3", "seconds": 1.5, "prompt": "Heavy cinematic impact hit with a deep sub boom and a short metallic crash tail, punchy, no voice"},
    {"file": "eleven-whoosh.mp3", "seconds": 1.0, "prompt": "Fast tight cinematic whoosh swish passing by, clean and punchy, for a camera zoom, no voice"},
]
# 2026-12-08 (user: "use ElevenLabs as much as possible"): an ElevenLabs version of EVERY synthesized race SFX. Each file
# `eleven-<name>.mp3` replaces public/sfx/<name>.mp3 at render time (race_studio.SFX_SWAP → race.sfx_pack.swap → RaceStudio
# Sfx); leading silence is cut so the hit lands on the cue frame, it is trimmed near the synth's length (a short fade) and
# peak-matched to the synth file, so every cue volume tuned in the layouts still fits. A missing one keeps the synth sound.
# ("whoosh" reuses the existing eleven-whoosh.mp3.)
NV = ", no voice, no music"
SWAP_SFX = {
    "deep-hit": (1.2, "Deep cinematic bass hit, a single huge sub boom with a punchy transient and a short dark tail" + NV),
    "crash": (1.0, "Body falling hard onto a wooden floor, a heavy thud with a short rattle of debris" + NV),
    "clank": (1.2, "Heavy steel tool clanking hard on metal and stone, a sharp metallic ring with a short decay" + NV),
    "sub-drop": (1.8, "Cinematic sub bass drop, a deep descending boom that falls in pitch and fades" + NV),
    "day100-drop": (3.0, "Massive trailer bass drop braam, a deep distorted hit with a long rumbling tail" + NV),
    "air-whoosh": (0.6, "Quick air whoosh swish, a short fast swoosh passing close by" + NV),
    "chime": (2.5, "Bright victory chime, a shimmering golden bell sparkle that rings and fades, triumphant" + NV),
    "thunder": (3.0, "Distant rolling thunder rumble in a storm, deep and ominous, fading out" + NV),
    "tap": (0.5, "A single quick footstep on a hard floor, short dry tap" + NV),
    "tick": (0.5, "A single sharp hammer tap on a steel chisel against stone, short click" + NV),
    "rep": (0.5, "A single short metallic barbell plate tick, quick dry click" + NV),
    "soft-pop": (0.5, "A single soft satisfying pop, short and clean, like a brick snapping into place" + NV),
    "scribble": (0.6, "Short scraping of stone on a grindstone, a rough quick grinding scrape" + NV),
}
SFX += [{"file": f"eleven-{n}.mp3", "seconds": sec, "prompt": pr, "match": n} for n, (sec, pr) in SWAP_SFX.items()]


def fit_sfx(data, match):
    """Cut leading silence, trim near the synth file's length with a short fade and peak-match it to public/sfx/<match>.mp3."""
    ref = SFX_DIR / f"{match}.mp3"
    if not shutil.which("ffmpeg") or not ref.exists():
        return data
    def peak(path):
        r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True)
        v = [float(l.split("max_volume:")[1].split("dB")[0]) for l in r.stderr.splitlines() if "max_volume:" in l]
        return v[-1] if v else None
    def dur(path):
        r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)], capture_output=True, text=True)
        return float(r.stdout.strip() or 0)
    with tempfile.TemporaryDirectory() as d:
        src, cut, out = Path(d) / "in.mp3", Path(d) / "cut.wav", Path(d) / "out.mp3"
        src.write_bytes(data)
        keep = max(dur(ref) * 1.6, 0.25)
        fade = min(0.12, keep / 3)
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af",
                            f"silenceremove=start_periods=1:start_threshold=-45dB,atrim=0:{keep:.3f},afade=t=out:st={keep - fade:.3f}:d={fade:.3f}", str(cut)], capture_output=True)
        a, b = peak(ref), peak(cut) if r.returncode == 0 else None
        if a is None or b is None:
            return data
        r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(cut), "-af", f"volume={a - b:.2f}dB", "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "192k", str(out)], capture_output=True)
        return out.read_bytes() if r.returncode == 0 else data


def lufs(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=framelog=quiet", "-f", "null", "-"], capture_output=True, text=True)
    vals = [float(l.split("I:")[1].split("LUFS")[0]) for l in r.stderr.splitlines() if " I:" in l]
    return vals[-1] if vals else None


def normalize(data):
    """Loudness-normalize a track to TARGET_LUFS so every cached track mixes at the same level: a measured gain into a
    -1 dBFS brick-wall limiter, corrected over up to 3 passes, always rendered from the original audio (one re-encode).
    Returns (mp3 bytes, normalized?). Without ffmpeg the track is kept as delivered."""
    if not shutil.which("ffmpeg"):
        return data, False
    with tempfile.TemporaryDirectory() as d:
        src, out = Path(d) / "in.mp3", Path(d) / "out.mp3"
        src.write_bytes(data)
        level = lufs(src)
        if level is None:
            return data, False
        gain = TARGET_LUFS - level
        for _ in range(3):
            r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", f"volume={gain:.2f}dB,alimiter=limit=0.891:level=false:attack=2:release=80",
                                "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "192k", str(out)], capture_output=True)
            got = lufs(out) if r.returncode == 0 else None
            if got is None:
                return data, False
            if abs(got - TARGET_LUFS) <= 0.3:
                break
            gain += TARGET_LUFS - got
        return out.read_bytes(), True


def normalize_cached():
    """Loudness-normalize cached tracks the manifest doesn't mark as normalized (no API call, no credits)."""
    m = read_manifest()
    done = []
    for x in m.get("tracks", []):
        f = AUDIO / x["file"]
        # Per-video scores are already normalized and bound to their licensed digest.
        if x["file"].startswith("score-"):
            continue
        if x.get("loudness_lufs") is None and f.exists():
            audio, ok = normalize(f.read_bytes())
            if ok:
                f.write_bytes(audio); x["loudness_lufs"] = round(lufs(f), 1); done.append(x["file"])
    if done:
        MANIFEST.write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"✓ normalized to {TARGET_LUFS} LUFS: {', '.join(done)}")
    return done


def load_voice_module():
    spec = importlib.util.spec_from_file_location("gen_voice", ROOT / "scripts" / "generate-voice.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def read_manifest():
    try:
        return json.loads(MANIFEST.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {"tracks": [], "sfx": []}


def status():
    m = read_manifest()
    rows = []
    for kind, items, folder in (("tracks", TRACKS, AUDIO), ("sfx", SFX, SFX_DIR)):
        known = {x["file"]: x for x in m.get(kind, [])}
        for it in items:
            ok = (folder / it["file"]).exists() and str(known.get(it["file"], {}).get("licence", "")).startswith("commercial:")
            rows.append((kind, it["file"], ok))
    return rows


def generate(refresh=False):
    normalize_cached()
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not key:
        print("ELEVENLABS_API_KEY is not set — nothing generated (the procedural synth stays the fallback).")
        return 0
    missing = [r for r in status() if not r[2] or (refresh and r[0] == "tracks")]
    if not missing:
        print("✓ every cached track and SFX already exists — no API call, 0 credits")
        return 0
    gv = load_voice_module()
    try:
        licence, note = gv.check_licence(key)  # stops on a free plan / inactive subscription / unverifiable key
    except gv.VoiceError as e:
        sys.exit(f"✗ MUSIC CACHE STOPPED: {e}")
    print(f"plan: {note}")
    m = read_manifest()
    m.setdefault("tracks", []); m.setdefault("sfx", [])
    today = dt.date.today().isoformat()
    AUDIO.mkdir(parents=True, exist_ok=True); SFX_DIR.mkdir(parents=True, exist_ok=True)
    errors = []
    for it in TRACKS:
        if not refresh and (AUDIO / it["file"]).exists() and any(x["file"] == it["file"] for x in m["tracks"]):
            continue
        got = None
        for model in MUSIC_MODELS:
            body = {"prompt": it["prompt"], "music_length_ms": TRACK_MS, "model_id": model, "force_instrumental": True}
            code, data = gv._request(f"/music?output_format={MUSIC_FORMAT}", key, body, method="POST", timeout=600, raw=True)
            if code == 200 and isinstance(data, (bytes, bytearray)) and len(data) > 50_000:
                got = (model, data)
                break
            msg = gv.api_message(json.loads(data) if isinstance(data, (bytes, bytearray)) and data[:1] == b"{" else data)
            print(f"  {it['file']}: {model} refused (HTTP {code}: {msg})")
            if code in (401, 402) or "permission" in msg.lower() or "quota" in msg.lower():
                break  # a key / plan / credit problem — another model won't help
        if not got:
            errors.append(it["file"])
            continue
        audio, normed = normalize(got[1])
        (AUDIO / it["file"]).write_bytes(audio)
        m["tracks"] = [x for x in m["tracks"] if x["file"] != it["file"]] + [
            {"file": it["file"], "source": "elevenlabs:music", "model": got[0], "seconds": TRACK_MS / 1000, "format": MUSIC_FORMAT,
             "instrumental": True, **({"style": it["style"]} if it.get("style") else {}), "loudness_lufs": round(lufs(AUDIO / it["file"]), 1) if normed else None, "prompt": it["prompt"], "licence": licence, "generated": today}]
        print(f"✓ {it['file']} ({got[0]}, {len(got[1]) // 1024} KB)")
    for it in SFX:
        if (SFX_DIR / it["file"]).exists() and any(x["file"] == it["file"] for x in m["sfx"]):
            continue
        body = {"text": it["prompt"], "duration_seconds": it["seconds"], "prompt_influence": 0.6, "model_id": SFX_MODEL}
        code, data = gv._request("/sound-generation?output_format=mp3_44100_128", key, body, method="POST", timeout=300, raw=True)
        if code != 200 or not isinstance(data, (bytes, bytearray)) or len(data) < 2_000:
            msg = gv.api_message(json.loads(data) if isinstance(data, (bytes, bytearray)) and data[:1] == b"{" else data)
            print(f"  {it['file']}: sound effects refused (HTTP {code}: {msg}) — the synthesized SFX stay in use")
            continue  # SFX are optional ("if supported")
        (SFX_DIR / it["file"]).write_bytes(fit_sfx(data, it["match"]) if it.get("match") else data)
        m["sfx"] = [x for x in m["sfx"] if x["file"] != it["file"]] + [
            {"file": it["file"], "source": "elevenlabs:sound-effects", "model": SFX_MODEL, "seconds": it["seconds"],
             "prompt": it["prompt"], "licence": licence, "generated": today}]
        print(f"✓ {it['file']}")
    m["tracks"].sort(key=lambda x: x["file"]); m["sfx"].sort(key=lambda x: x["file"])
    MANIFEST.write_text(json.dumps(m, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    if errors:
        sys.exit(f"✗ {len(errors)} track(s) not generated: {', '.join(errors)} — the procedural synth covers them meanwhile")
    return 0


if __name__ == "__main__":
    if "--normalize" in sys.argv:
        normalize_cached()
        sys.exit(0)
    if "--status" not in sys.argv:
        sys.exit(generate(refresh="--refresh" in sys.argv))
    for kind, name, ok in status():
        print(f"{'✓' if ok else '·'} {kind:6} {name}{'' if ok else '  (missing — procedural fallback)'}")
