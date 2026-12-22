"""Audio-only music swap for a delivered dark-lamp dialogue MP4 (owner, Dec 22 2026, 6:23 / 6:25 PM PKT).

CoachFlow Official.mp3 is the locked background music of every video that is not yet on YouTube. This keeps the picture
untouched (-c:v copy) and rebuilds the audio from the dry stems:

  * the committed Kokoro clips (public/voiceovers/<file>) at their fixture times, each at its `gain`;
  * the set's contact SFX at the same times and relative levels as DarkLamp.tsx (Option 7 / playroom sips + mug-down, the
    playroom's wish / noise / catch / star beats, the alone set's phone tap and chat pops);
  * CoachFlow Official.mp3 looped (1 s equal-power cross-fade) when the cut runs past 113.2 s, 1.0 s fade-in, 1.5 s
    fade-out, ducked to SPEECH_DB under every spoken line (0.25 s attack, 0.6 s release) and BREATH_DB in the pauses,
    both relative to the speech loudness of the voice stem.

Master: 16 kHz low-pass -> static gain to -14 LUFS (re-measured on the AAC, corrected) -> -3.5 dBFS limiter -> AAC 256 kbps stereo 48 kHz.

  /tmp/kvenv/bin/python scripts/swap-music.py config/fixtures/<id>.json <delivered.mp4> <music.mp3> <out.mp4> [--pause-db -5]
"""
import json, os, subprocess, sys, tempfile

import numpy as np
import soundfile as sf

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
SPEECH_DB, BREATH_DB = -20.0, -13.0  # music loudness relative to the speech loudness, under speech / in pauses
ATTACK, RELEASE = 0.25, 0.6
FADE_IN, FADE_OUT, XFADE = 1.0, 1.5, 1.0
SWAP = ("soft-pop", "chime", "air-whoosh")  # the sfx_pack swap of every dark-lamp fixture: eleven-<name>.mp3
SIP_SOUND, SIP_SET = 0.98, 2.12  # DarkLamp.tsx SIP.sound / SIP.set


def decode(path):
    out = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(out, dtype=np.float32).reshape(-1, 2).copy()


def tick(s):  # fr(): SFX land on 1/30 s ticks
    return round(s * 30) / 30


def sfx_events(r):
    lines = r["voiceover"]
    ev = []
    if r.get("set") in ("option7", "playroom"):
        for s in r.get("sips") or []:
            ev += [("sip", tick(s + SIP_SOUND), 0.3), ("mug-down", tick(s + SIP_SET), 0.22)]
    if r.get("set") == "playroom":
        cue = lambda a: next((l for l in lines if a in (l.get("acts") or [])), None)
        wish, noise, catch, star = cue("wish"), cue("noise"), cue("catch"), cue("star")
        if wish:
            tw = wish["at"] + wish["dur"] + 0.3
            ev += [("air-whoosh", tick(tw), 0.3), ("chime", tick(tw + 0.7), 0.35)]
        if noise:
            n0 = noise["at"] - 1.6
            ev += [("tap", tick(n0 + k), 0.4) for k in (0, 0.32, 0.6)] + [("deep-hit", tick(n0 + 0.6), 0.12)]
        if catch:
            ev += [("whoosh", tick(catch["at"] - 0.8), 0.15), ("soft-pop", tick(catch["at"] - 0.05), 0.3)]
        if star:
            ev.append(("chime", tick(star["at"] - 1.2), 0.2))
    if r.get("set") == "alone":
        ev.append(("tap", tick(23.4 + 0.62), 0.35))
        b = next((i for i, l in enumerate(lines) if l["speaker"] == "B"), None)
        if b is not None:
            ev.append(("soft-pop", tick(lines[b]["at"] - 0.05), 0.25))
            if b + 1 < len(lines):
                ev.append(("soft-pop", tick(lines[b + 1]["at"] - 0.05), 0.25))
    return ev


def place(buf, clip, at, gain):
    i = int(round(at * SR))
    n = min(len(clip), len(buf) - i)
    if n > 0:
        buf[i:i + n] += clip[:n] * gain


def loudness(x):
    """Integrated loudness (LUFS) of a float stereo buffer, measured by ffmpeg's ebur128."""
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        sf.write(f.name, x, SR, subtype="FLOAT")
        err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", f.name, "-af", "ebur128", "-f", "null", "-"],
                             capture_output=True, text=True).stderr
    return float(err.rsplit("I:", 1)[1].split("LUFS")[0])


def master_lufs(path):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-map", "0:a", "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return float(err.rsplit("I:", 1)[1].split("LUFS")[0])


def music_bed(music, n):
    """The track looped to n samples (1 s equal-power cross-fade at each join), faded in and out."""
    XFADE_N = int(XFADE * SR)
    out = music[:n].copy()
    while len(out) < n:
        k = np.linspace(0, np.pi / 2, XFADE_N)[:, None]
        tail = out[-XFADE_N:] * np.cos(k) + music[:XFADE_N] * np.sin(k)
        out = np.concatenate([out[:-XFADE_N], tail, music[XFADE_N:]])
    out = out[:n]
    fi, fo = int(FADE_IN * SR), int(FADE_OUT * SR)
    out[:fi] *= np.linspace(0, 1, fi)[:, None]
    out[-fo:] *= np.linspace(1, 0, fo)[:, None]
    return out


def duck_env(lines, n, speech_gain, pause_gain):
    t = np.arange(n) / SR
    g = np.full(n, pause_gain, dtype=np.float32)
    for l in lines:
        a, b = l["at"], l["at"] + l["dur"]
        down = np.clip((t - (a - ATTACK)) / ATTACK, 0, 1) * np.clip(1 - (t - b) / RELEASE, 0, 1)
        g = np.minimum(g, pause_gain + (speech_gain - pause_gain) * down)
    return g[:, None]


def main():
    fixture, mp4, music_path, out = sys.argv[1:5]
    global BREATH_DB
    if len(sys.argv) > 6 and sys.argv[5] == "--pause-db":  # a near-silent montage (#8) carries the score in its long gaps
        BREATH_DB = float(sys.argv[6])
    v = json.load(open(fixture, encoding="utf-8"))
    r = v["race"]
    T = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4],
                             capture_output=True, text=True, check=True).stdout)
    n = int(round(T * SR))
    voice = np.zeros((n, 2), dtype=np.float32)
    for l in r["voiceover"]:
        place(voice, decode(os.path.join(ROOT, "public", "voiceovers", l["file"])), l["at"], l.get("gain", 1.0))
    sfx = np.zeros((n, 2), dtype=np.float32)
    for name, at, vol in sfx_events(r):
        f = f"eleven-{name}" if name in SWAP else name
        place(sfx, decode(os.path.join(ROOT, "public", "sfx", f"{f}.mp3")), at, vol)
    # speech loudness = the voice stem measured over its spoken stretches only
    spoken = np.concatenate([voice[int(l["at"] * SR):int((l["at"] + l["dur"]) * SR)] for l in r["voiceover"]])
    speech_lufs = loudness(spoken)
    music = decode(music_path)
    bed = music_bed(music, n)
    music_lufs = loudness(bed[int(FADE_IN * SR):-int(FADE_OUT * SR)])
    to = lambda db: 10 ** ((speech_lufs + db - music_lufs) / 20)
    bed *= duck_env(r["voiceover"], n, to(SPEECH_DB), to(BREATH_DB))
    # voice (gain) and SFX (volume) keep the original mix's ratio: RaceStudio plays both through the same mixGain
    mix = voice + sfx + bed
    with tempfile.TemporaryDirectory() as d:
        wav = os.path.join(d, "mix.wav")
        sf.write(wav, mix, SR, subtype="FLOAT")
        os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
        gain = -14.0 - loudness(mix)  # static gain to -14 LUFS, then the -3.5 dBFS limiter; one corrective pass
        for _ in range(3):
            chain = f"lowpass=f=16000,volume={gain:.2f}dB,alimiter=limit=0.668:level=false:attack=1:release=50"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                            "-af", chain, "-ar", str(SR), "-ac", "2", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart",
                            "-shortest", out], check=True)
            got = master_lufs(out)
            if abs(got + 14.0) <= 0.05:
                break
            gain += -14.0 - got
    print(json.dumps({"id": v["id"], "speech_lufs": round(speech_lufs, 2), "music_lufs": round(music_lufs, 2),
                      "music_under_speech_db": SPEECH_DB, "music_in_pauses_db": BREATH_DB, "loops": int(np.ceil(T / (len(music) / SR))) - 1,
                      "master_gain_db": round(gain, 2), "out": out}))


if __name__ == "__main__":
    main()
