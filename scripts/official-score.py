"""The locked shared bed for a new dark-lamp dialogue (owner, Dec 22 2026, 6:23 PM PKT): CoachFlow Official.mp3.

  python3 scripts/official-score.py config/fixtures/<id>.json

Writes public/audio/score-<id>.mp3 = public/audio/coachflow-official.mp3 (SHA-256 checked) looped to the fixture's exact
runtime with a 1 s equal-power cross-fade at each join (the track is 113.18 s), a 1.0 s fade-in and a 1.5 s fade-out, and
registers it in public/audio/race-tracks.json as an owner-supplied track (reference_music.check accepts it only with this
source, licence and the official SHA-256). The level under the dialogue is set at render time (RaceStudio.tsx OFFICIAL).
"""
import hashlib, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OFFICIAL = os.path.join(ROOT, "public", "audio", "coachflow-official.mp3")
OFFICIAL_SHA256 = "436b3bed4173cb373cba2fe07624cbda9b2b1a64c8a0cd35a6b3a543567bb730"
SOURCE = LICENCE = "owner:coachflow-official"
FADE_IN, FADE_OUT, XFADE = 1.0, 1.5, 1.0


def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest()


def track_seconds(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True, check=True).stdout
    return float(out)


def main():
    fixture = json.load(open(sys.argv[1], encoding="utf-8"))
    vid, T = fixture["id"], float(fixture["race"]["seconds"])
    if sha(OFFICIAL) != OFFICIAL_SHA256:
        sys.exit("coachflow-official.mp3 is not the locked CoachFlow Official.mp3 (SHA-256 mismatch)")
    L = track_seconds(OFFICIAL)
    passes = 1
    while passes * L - (passes - 1) * XFADE < T:
        passes += 1
    name = f"score-{vid}.mp3"
    out = os.path.join(ROOT, "public", "audio", name)
    ins = sum((["-i", OFFICIAL] for _ in range(passes)), [])
    chain = "".join(f"[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo[a{i}];" for i in range(passes))
    last = "a0"
    for i in range(1, passes):
        chain += f"[{last}][a{i}]acrossfade=d={XFADE}:c1=qsin:c2=qsin[x{i}];"
        last = f"x{i}"
    chain += f"[{last}]atrim=0:{T},asetpts=N/SR/TB,afade=t=in:d={FADE_IN},afade=t=out:st={T - FADE_OUT}:d={FADE_OUT}[out]"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", chain, "-map", "[out]", "-ar", "48000", "-ac", "2",
                    "-b:a", "192k", out], check=True)
    got = track_seconds(out)
    if abs(got - T) > 0.05:
        sys.exit(f"{name} is {got:.3f} s, not {T} s")
    path = os.path.join(ROOT, "public", "audio", "race-tracks.json")
    manifest = json.load(open(path, encoding="utf-8"))
    row = {"file": name, "source": SOURCE, "licence": LICENCE, "official_sha256": OFFICIAL_SHA256,
           "seconds": T, "music_length_ms": int(round(T * 1000)), "instrumental": True, "attribution_required": False,
           "sha256": sha(out), "arrangement": f"CoachFlow Official.mp3 ({L:.2f} s) x{passes} with {XFADE:g} s equal-power cross-fades, "
           f"trimmed to {T} s, {FADE_IN:g} s fade-in, {FADE_OUT:g} s fade-out; locked shared bed (owner, Dec 22 2026, 6:23 PM PKT)"}
    manifest["tracks"] = [t for t in manifest["tracks"] if t.get("file") != name] + [row]
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n")
    print(f"wrote public/audio/{name}: {passes} pass(es), {got:.3f} s")


if __name__ == "__main__":
    main()
