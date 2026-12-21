"""Voices a two-speaker dialogue fixture's lines (race.voiceover with "speaker": "A" / "B") with Kokoro-82M, an open-weight
TTS model released under Apache-2.0 (commercial use allowed, no attribution required; https://huggingface.co/hexgrad/Kokoro-82M).
It runs locally, so it spends no ElevenLabs credits.

Why this exists (Gemini assignment, Dec 21 2026, 3:46 AM PKT, owner-delegated): the dark-lamp dialogue videos need two distinct
male voices for ~1,250 characters while the shared ElevenLabs Starter key has ~180 credits left until Jan 2. Gemini's directive
says to use "high-quality local/neural two-voice TTS" instead of blocking. Kokoro keeps the owner's "licensed only" rule: the
weights and voices are Apache-2.0, and each clip records `"licence": "commercial:apache-2.0"` and `"model": "kokoro-82m"`.
It is never a silent fallback: it only voices lines whose fixture names a Kokoro voice, and edge-tts stays banned.

Each clip gets the same studio-mic finish as the ElevenLabs clips (generate-voice.py trim: leading / trailing dead air cut,
level-matched, warmth, light compression, -1 dBFS limiter), and the per-word timings (`words`: [[word, start, end], ...]
seconds from the clip's first sample) that drive the word-by-word subtitles and the lip-sync.

Needs Python 3.12 with `kokoro` and a CPU torch (2.6), plus a full ffmpeg:
  python3.12 -m venv /tmp/kvenv && /tmp/kvenv/bin/pip install --index-url https://download.pytorch.org/whl/cpu torch==2.6.0
  /tmp/kvenv/bin/pip install kokoro soundfile mutagen
  /tmp/kvenv/bin/python scripts/generate-kokoro-vo.py config/fixtures/<fixture>.json            (only missing / changed lines)
  /tmp/kvenv/bin/python scripts/generate-kokoro-vo.py config/fixtures/<fixture>.json --status   (no synthesis)
"""
import argparse, hashlib, importlib.util, json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "public", "voiceovers")
MODEL = "kokoro-82m"
LICENCE = "commercial:apache-2.0"
SR = 24000


def load_gv():
    spec = importlib.util.spec_from_file_location("generate_voice", os.path.join(HERE, "generate-voice.py"))
    gv = importlib.util.module_from_spec(spec)
    sys.path.insert(0, HERE)
    spec.loader.exec_module(gv)
    return gv


def line_hash(ln, studio):
    return hashlib.sha1(f"kokoro|{ln['voice']}|{ln.get('speed', 1.0)}|{ln['text']}|{studio}".encode()).hexdigest()[:12]


def pending(lines, studio):
    return [ln for ln in lines if ln.get("voice") and (not os.path.exists(os.path.join(OUT, ln["file"])) or ln.get("hash") != line_hash(ln, studio))]


def synth(pipes, ln):
    import numpy as np
    from kokoro import KPipeline
    lang = "b" if ln["voice"].startswith("b") else "a"
    if lang not in pipes:
        pipes[lang] = KPipeline(lang_code=lang)
    audio, words, offset = [], [], 0.0
    for r in pipes[lang](ln["text"], voice=ln["voice"], speed=ln.get("speed", 1.0)):
        a = r.audio.numpy()
        for t in r.tokens or []:
            if t.start_ts is not None and t.end_ts is not None and any(c.isalnum() for c in t.text):
                words.append([t.text, offset + t.start_ts, offset + t.end_ts])
        audio.append(a)
        offset += len(a) / SR
    return np.concatenate(audio), words


def voice_line(gv, pipes, ln, studio):
    import soundfile as sf
    from mutagen.mp3 import MP3
    audio, words = synth(pipes, ln)
    if not words:
        raise SystemExit(f"no word timings for {ln['file']}")
    with tempfile.TemporaryDirectory() as tmp:
        wav, raw = os.path.join(tmp, "raw.wav"), os.path.join(tmp, "raw.mp3")
        sf.write(wav, audio, SR)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-c:a", "libmp3lame", "-b:a", "192k", raw], check=True)
        dst = os.path.join(OUT, ln["file"])
        cut = gv.trim(raw, dst, words[0][1], words[-1][2])
    ln.update({"dur": round(MP3(dst).info.length, 2), "model": MODEL, "licence": LICENCE, "hash": line_hash(ln, studio),
               "words": [[w, round(max(0.0, s - cut), 3), round(max(0.0, e - cut), 3)] for w, s, e in words]})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("fixture")
    ap.add_argument("--status", action="store_true")
    a = ap.parse_args()
    path = a.fixture if os.path.isabs(a.fixture) else os.path.join(ROOT, a.fixture)
    video = json.load(open(path, encoding="utf-8"))
    lines = video["race"]["voiceover"]
    gv = load_gv()
    todo = pending(lines, gv.STUDIO_VERSION)
    for ln in todo:
        print(f"needs a clip: {ln['file']} [{ln.get('speaker')} {ln['voice']}] {ln['text']!r}")
    if a.status or not todo:
        print(f"{len(todo)} line(s) to voice")
        return
    pipes = {}
    for ln in todo:
        voice_line(gv, pipes, ln, gv.STUDIO_VERSION)
        print(f"voiced {ln['file']} ({ln['dur']} s, {len(ln['words'])} words)")
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(json.dumps(video, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
