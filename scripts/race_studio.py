"""Race & elimination studio (user, 2026-12-03): zero-voice multi-competitor stickman race videos — casting, beat schedule,
checks, rotation, 6-hour slots and the SEO sidecar fields.

The daily workflow runs every 6 hours (owner, Dec 11 2026: 4 videos a day at 03:00 / 09:00 / 15:00 / 21:00 PKT = cron
"0 4,10,16,22 * * *") and makes ONE video per slot (slot key YYYYMMDD-HH = the UTC date and hour the slot started: 04, 10,
16 or 22). Each video: one of 4 layouts (never the same layout twice in a row, least-recently-used first), a
cast drawn from the trait libraries below (a cast is never repeated; the winner trait doesn't come back within the last
7 videos — the barbell's mystery ??? is exempt), jittered beats, a rotated palette and its own synth track.
"""
import datetime as dt
import math
import hashlib
import json
import random
import re
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LAYOUTS = ["pullup-bar-endurance", "rope-climb-race", "barbell-elimination", "mountain-climb-race", "escape-chase", "smart-vs-hard", "the-mine",
           "build-with-haters"]
SHORT = {"pullup-bar-endurance": "pullup", "rope-climb-race": "rope", "barbell-elimination": "barbell", "mountain-climb-race": "mountain",
         "escape-chase": "escape", "smart-vs-hard": "smart", "the-mine": "mine", "build-with-haters": "haters"}
MINE, HATERS = "the-mine", "build-with-haters"
# v3 (user, 2026-12-07): the barbell and the pull-up bar are PAUSED (kept renderable with --layout, never picked by the
# rotation unless nothing else can be cast); the rotation = these six, least-recently-used, never the same twice in a row
ACTIVE = ("smart-vs-hard", "rope-climb-race", "mountain-climb-race", "escape-chase", MINE, HATERS)
PAUSED = ("pullup-bar-endurance", "barbell-elimination")
# a layout held for named slots only. escape-chase (Gemini, daily brief Dec 9 2026, 11:37 AM PKT: the pause is confined strictly
# to the affected slot until the Escape overlap fix earns Codex QA): unheld, the rotation would put it on Wed 5:00 PM PKT
# (20261209-12). In a held slot the layout drops to the fallback group, like a paused one; every other slot is unchanged
SLOT_HOLDS = {"escape-chase": ("20261209-12",)}
# Creative Director (user, 2026-12-04): moving races (labels above the heads, the camera follows, ×1.30–1.35 fail push-ins)
# vs stationary challenges (the Zone A scoreboard); 18–26 s; the final prompt holds ≤ 1.0 s and cuts straight back to frame 0
MOVING = ("rope-climb-race", "mountain-climb-race", "escape-chase", "smart-vs-hard", MINE, HATERS)
MOTION = ("rope-climb-race", "mountain-climb-race", "escape-chase", MINE, HATERS)  # the "who gets there / breaks through?" races
# smart-vs-hard (user, 2026-12-04, mechanics of a 38.3M-view "work smart over hard" Short): 2 stickmen on the same task —
# ~20–25 % of slots: it comes up as soon as it is not in the last LEVER_GAP videos (1 in 4), unless a stationary challenge is
# due that slot (then it waits one) → 1 in 4–5. It counts as a moving race for the stationary quota.
LEVER = "smart-vs-hard"
LEVER_GAP = 3
# Retention data (user, 2026-12-04, 48 h YouTube Studio): rope 57.8 % / mountain 56.6 % stayed-to-watch vs barbell 44.3 % with
# 0 feed reach → ~75 % of slots are motion races ("who gets to the flag / summit / exit?"): a stationary challenge only when
# none of the last STATIONARY_GAP races was one (3 motion races, then 1 stationary = 75 %), and the barbell at most once in
# any 6 consecutive videos (not in the last BARBELL_GAP). Runtime 18–23 s (Avg. % viewed was ~76 % at 28–30 s).
STATIONARY_GAP = 3
BARBELL_GAP = 5
SECONDS = (18.0, 22.0)
# Reference-matched runtime (owner rule, Dec 10 2026, relayed + approved by Gemini in the brief doc): a video built 1-to-1 from a
# reference runs within ±REF_TOL s of the reference's own runtime (a 36.9 s reference → 33.9–39.9 s) instead of the 18–22 s
# window. Only for owner-pinned fixtures that carry {"reference": {"id": <YouTube id>, "seconds": <reference runtime>}}.
REF_TOL = 3.0
# Owner re-cut (Dec 12 2026, 10:20 AM PKT: cut the dead time; 11:01 AM quality lock: tempo about 1.2–1.35×): ONLY an explicitly
# approved fixture may name reference.tempo, and only its approved value (Codex FIX on PR #72: no generic widening of the gate);
# its runtime is then reference seconds / tempo, ±REF_TOL. Every other reference keeps the plain ±REF_TOL check.
REF_TEMPO = {("life-doesnt-get-easier", "I_NoDX7v3ms"): 1.35}


def _duration(x):
    """A finite, positive number of seconds (bools excluded), else None."""
    return float(x) if isinstance(x, (int, float)) and not isinstance(x, bool) and math.isfinite(x) and x > 0 else None


VO_DIR = Path(__file__).resolve().parent.parent / "public" / "voiceovers"
VO_GAP = 0.3  # s of clear air between two spoken lines


def voiceover_failures(video):
    """Spoken lines (race.voiceover, owner Dec 10 2026): each committed clip exists, carries a commercial ElevenLabs licence,
    lies inside the runtime, and never overlaps another line."""
    r = video.get("race") or video
    vo, out, end = r.get("voiceover") or [], [], None
    sec = _duration(r.get("seconds")) or 0
    for i, l in enumerate(sorted(vo, key=lambda x: x.get("at", 0))):
        f, at, dur = l.get("file", ""), (_duration(l.get("at")) if l.get("at") else 0.0), _duration(l.get("dur"))
        if not (f and (VO_DIR / f).is_file()):
            out.append(f"voiceover line {i + 1}: clip public/voiceovers/{f} is missing")
        if not str(l.get("licence", "")).startswith("commercial:") or l.get("licence") == "commercial:free":
            out.append(f"voiceover line {i + 1}: no commercial ElevenLabs licence record")
        if dur is None or at is None or at + dur > sec - 0.5:
            out.append(f"voiceover line {i + 1}: {at}–{(at or 0) + (dur or 0)} s does not end 0.5 s before the {sec} s runtime")
        elif end is not None and at < end + VO_GAP:
            out.append(f"voiceover line {i + 1} starts {at} s, < {VO_GAP} s after the previous line ends ({end} s)")
        else:
            end = at + dur
    return out


CAM_KEY_MAX_Z = 1.9  # push-ins on reference-led pins only, at the source-verified beats; the owner asked for a visibly closer framing than the source scale (Dec 10)


def camera_key_failures(video):
    """race.camera_keys ([t, z, x, y], owner via Gemini/Codex Dec 10 2026): only on a pin that names its reference; times rise
    inside the runtime, 1 ≤ z ≤ CAM_KEY_MAX_Z, and every push-in starts and ends on the 1× wide shot (z 1 at x 540, y 850)."""
    r = video.get("race") or video
    keys = r.get("camera_keys")
    if not keys:
        return []
    if "reference" not in video:
        return ["camera_keys are only allowed on a reference-led pin (auto-rotation stays fixed 1×)"]
    out, sec = [], _duration(r.get("seconds")) or 0
    if any(not (isinstance(k, list) and len(k) == 4) for k in keys):
        return ["camera_keys must be [t, z, x, y] lists"]
    if [k[0] for k in keys] != sorted(k[0] for k in keys) or keys[0][0] < 0 or keys[-1][0] > sec:
        out.append("camera_keys times must rise inside the runtime")
    if any(not (1 <= k[1] <= CAM_KEY_MAX_Z) for k in keys):
        out.append(f"camera_keys zoom outside 1–{CAM_KEY_MAX_Z}")
    for k in (keys[0], keys[-1]):
        if k[1:] != [1, 540, 850]:
            out.append("camera_keys must start and end on the wide shot [t, 1, 540, 850]")
    return out


def runtime_failures(video):
    """The runtime rule for a pinned fixture: reference-matched (±REF_TOL s) when it names its reference, else SECONDS."""
    r = video.get("race") or video
    sec = _duration(r.get("seconds"))
    if sec is None:
        return [f"runtime {r.get('seconds')!r} is not a finite positive number of seconds"]
    if "reference" in video:
        ref = video["reference"]
        rid = ref.get("id") if isinstance(ref, dict) else None
        src = _duration(ref.get("seconds")) if isinstance(ref, dict) else None
        if not (isinstance(rid, str) and rid.strip() and src is not None):
            return ["reference must be {\"id\": <YouTube id string>, \"seconds\": <finite positive reference runtime>}"]
        tempo = 1.0
        if "tempo" in ref:
            approved = REF_TEMPO.get((video.get("id"), rid))
            if approved is None or ref["tempo"] != approved or isinstance(ref["tempo"], bool):
                return [f"reference tempo {ref['tempo']!r} is not approved for {video.get('id')!r} / {rid!r}"]
            tempo = approved
        want = src / tempo
        if abs(sec - want) > REF_TOL + 1e-9:
            return [f"runtime {sec} s is not within ±{REF_TOL:.0f} s of the reference's {src} s" + (f" at {tempo}× tempo ({want:.1f} s)" if tempo != 1.0 else "")]
        return []
    return [] if SECONDS[0] <= sec <= SECONDS[1] else [f"runtime {sec} s outside {SECONDS[0]:.0f}–{SECONDS[1]:.0f} s"]


# v3 beats (user, 2026-12-07; 48 h data: viewers stay through the race and swipe at 0:17–0:20 once the winner is clear) — a
# twist inside 0:03–0:05, the next ≈ 4.6 s apart, the decisive late overtake ≈ 1.7 s before the win, the win itself ~1.5 s
# later than before (18.3 s), then a 0.4 s celebration pose and the 2–3 word stamp + prompt overlay for 0.6 s → ≈ 19.3 s,
# cut straight back to frame 0
BEAT = (4.2, 9.0, 13.4, 16.6)  # first twist · second · the slip · the decisive overtake / late quit (± jitter)
FINISH = 18.3
CELEBRATE = 0.4  # the winner's celebration pose before the overlay
PROMPT_HOLD = 0.6  # seconds the end prompt + stamp are on screen (≤ 1.0)
FIRST_TWIST = (3.0, 5.0)  # the mid-hook twist window
DECISIVE = (1.2, 2.4)  # the overtake / late quit lands this many seconds before the finish
LATE = 3.1  # spec.ts LATE: a beat this close to the finish gets only its push-in (no pan / wide)
UNDERDOG = ("pullup-bar-endurance", "rope-climb-race", "mountain-climb-race", "escape-chase", MINE)  # the winner starts last
MYSTERY = ("rope-climb-race", "mountain-climb-race")  # v3: the winner is a ??? silhouette ("vs ???" titles, "WHO IS ???" prompts)
TAUNT = "TOO SLOW"
# ElevenLabs music rotation (user, 2026-12-04): public/audio/race-track-1..4.mp3 are generated ON DEMAND only
# (scripts/generate-elevenlabs-music.py / Actions → "ElevenLabs music tracks") and committed; the scheduled runs just rotate
# across the committed files (0 credits) and fall back to the per-video procedural synth when none is there.
# Owner via Gemini, Dec 11 2026 10:19 PM / 11:18 PM PKT: new builds use ONLY the heavy super-slowed phonk pool phonk-heavy-N
# (ElevenLabs music_v2_5 on the Starter plan, style "heavy-phonk"); race-track-1..8 are retired for new builds — they stay in
# the repo for delivered videos and the paused Codex stories (story.ts StoryOptions.music), never in this rotation.
MUSIC_TRACKS = [f"phonk-heavy-{i}.mp3" for i in range(1, 13)]
RETIRED_TRACKS = tuple(f"race-track-{i}.mp3" for i in range(1, 9))  # 1–4 synth / phonk drive, 5–8 slowed phonk (Dec 4 / Dec 7)
LEVER_STYLE = "heavy-phonk"  # the track style every active layout prefers (race-tracks.json "style")
PHONK_LAYOUTS = ACTIVE
MUSIC_MANIFEST = ROOT / "public" / "audio" / "race-tracks.json"
SFX_PACK = {"impact": "eleven-impact", "whoosh": "eleven-whoosh"}
# 2026-12-08 (user): every synthesized race SFX has an ElevenLabs twin public/sfx/eleven-<name>.mp3; the ones that exist with a
# commercial licence go into race.sfx_pack.swap and RaceStudio plays them instead of the synth file (missing → synth stays)
SFX_SWAP = ("deep-hit", "crash", "clank", "sub-drop", "day100-drop", "air-whoosh", "whoosh", "chime", "thunder", "tap", "tick",
            "rep", "soft-pop", "scribble")


def cached_tracks(root=ROOT):
    """The ElevenLabs tracks that exist AND carry a commercial licence in the manifest, in rotation order."""
    try:
        known = {x["file"]: x for x in json.loads((root / "public" / "audio" / "race-tracks.json").read_text(encoding="utf-8")).get("tracks", [])}
    except (OSError, ValueError):
        return []
    return [t for t in MUSIC_TRACKS if (root / "public" / "audio" / t).exists() and str(known.get(t, {}).get("licence", "")).startswith("commercial:")]


# Usable length of each cached track (Codex QA on PR #53, Dec 10): "usable_s" in the manifest = the end of the last 50 ms
# window of the decoded mono audio whose RMS is above USABLE_DB (e.g. race-track-8 decodes to 29.05 s and is silent from
# 28.75 s; ReferenceDurationTests re-measures every track with ffmpeg). A video longer than one pass loops the track at race.music.loop_s (default TRACK_S): the
# outgoing pass fades out over the TRACK_XFADE_S before loop_s, so loop_s must not pass the track's usable end.
TRACK_S, TRACK_XFADE_S, USABLE_DB = 30.0, 1.0, -50


def track_usable_s(track, root=ROOT):
    """The measured usable end of a cached track (seconds), or None when the manifest has no measurement."""
    try:
        known = {x["file"]: x for x in json.loads((root / "public" / "audio" / "race-tracks.json").read_text(encoding="utf-8")).get("tracks", [])}
    except (OSError, ValueError):
        return None
    return _duration(known.get(track, {}).get("usable_s"))


CACHED_TRACK = re.compile(r"(?:race-track|phonk-heavy)-\d+\.mp3")  # RaceStudio.tsx CACHED_TRACK: only these loop (phonk-heavy-N = the Dec 12 heavy pool)


def is_cached_track(name):
    return isinstance(name, str) and bool(CACHED_TRACK.fullmatch(name))


LOOP_FPS = 60  # the race videos' frame rate: musicSegments steps by round(loop·fps) − round(xfade·fps) frames


def music_loop_failures(video, root=ROOT):
    """Codex QA on PR #53: the cached track a video actually plays (top-level `audio`, which RaceStudio's musicFile loads,
    and race.music.track must agree) has to cover the whole video — one pass ends by the track's measured usable end, and a
    longer video loops it at race.music.loop_s ≤ usable end, with a cross-fade step of at least one frame."""
    r = video.get("race") or video
    music = r.get("music") or {}
    track, audio = music.get("track"), video.get("audio")
    if track and audio and audio != track:
        return [f"audio {audio!r} and race.music.track {track!r} disagree — the renderer plays `audio`"]
    if bool(track) != bool(audio) and is_cached_track(track or audio):
        return [f"a cached track needs both `audio` and race.music.track set to {track or audio!r} (only one is set)"]
    asset = track if is_cached_track(track) else None
    sec = _duration(r.get("seconds"))
    if not asset or sec is None:
        return []  # the per-video procedural synth is made exactly as long as the video
    loop = _duration(music.get("loop_s", TRACK_S))
    x = round(TRACK_XFADE_S * LOOP_FPS)
    if loop is None or round(loop * LOOP_FPS) - x < x:
        return [f"music loop_s {music.get('loop_s')!r} must be a finite number ≥ {2 * TRACK_XFADE_S:g} s (each step ≥ the cross-fade, so at most two passes overlap)"]
    usable = track_usable_s(asset, root)
    if usable is None:
        return [] if sec <= SECONDS[1] else [f"{asset} has no measured usable_s in race-tracks.json — refused for a {sec} s video"]
    if sec <= loop:
        return [] if sec <= usable + 1e-9 else [f"{asset} goes silent at {usable} s, before the {sec} s video ends — set race.music.loop_s ≤ {usable}"]
    if loop > usable + 1e-9:
        return [f"{asset} goes silent at {usable} s but would loop at {loop} s — set race.music.loop_s ≤ {usable}"]
    return []


# Codex QA on PR #69 / #71 (Dec 12): new builds fail closed unless they play a licensed, cached, usable phonk-heavy track.
# Only these exact already-cleared fixture records keep their old race-track (fixture path, id, track, SHA-256 of the file
# bytes as cleared): a fixture with the same id at another path, edited bytes or another track is a NEW build.
LEGACY_MUSIC_RECORDS = frozenset({
    ("config/fixtures/puck-power-angle-touch-20261209-20.json", "puck-power-angle-touch-20261209-20", "race-track-6.mp3", "6abe26509a1d5526fd314db0785517d0a1e59425f6d6b0c101911952b7de90e0"),
    ("config/fixtures/results-discipline-not-luck.json", "results-discipline-not-luck", "race-track-7.mp3", "69b11f2bfb73fedd9f3b76e022089019843200a7b55085a9b80dabb057659d96"),
    ("config/fixtures/shredder-who-gets-out.json", "shredder-who-gets-out", "race-track-8.mp3", "cad651c0bee72288d0182c6f4b0ae078e67e5e4e4f5d6d617f325102cee5dd8e"),
    ("config/fixtures/stairs-discipline-distraction.json", "stairs-discipline-distraction", "race-track-6.mp3", "ee38958194135a1cd2fb37de1cb1a001847241c92948e3d8abc05ee8ea1faf37"),
    ("config/fixtures/stone-doer-overthinker.json", "stone-doer-overthinker", "race-track-5.mp3", "a389ac71dc63093bb917cdfb27a987231b64315d68cd03139f81464b5660d861"),
    ("config/fixtures/timing-gates-react-reset-plan-20261209-16.json", "timing-gates-react-reset-plan-20261209-16", "race-track-5.mp3", "3a8eca5b997d0c5bb3050f784c3c581e123d8869377f8947ea846e73aa9428e7"),
})


def legacy_music_record(fixture, root=ROOT):
    """(path, id, track, sha256) of a fixture file, as LEGACY_MUSIC_RECORDS keys it, or None when it can't be read."""
    try:
        raw = (root / fixture).read_bytes()
        v = json.loads(raw)
    except (OSError, ValueError, TypeError):
        return None
    return (str(fixture), v.get("id"), v.get("audio"), hashlib.sha256(raw).hexdigest())


def music_pool_failures(video, root=ROOT, fixture=None):
    """[] when a new build plays an eligible heavy-pool track (top-level `audio` and race.music.track must match); an exact
    LEGACY_MUSIC_RECORDS fixture is exempt. No eligible track (retired race-track, the procedural synth, a missing /
    unlicensed file, a mismatch, or one shorter than the video) = a failure, never a fallback."""
    if fixture is not None:
        rec = legacy_music_record(fixture, root)
        if rec in LEGACY_MUSIC_RECORDS and rec[1] == video.get("id") and rec[2] == video.get("audio"):
            return []
    r = video.get("race") or video
    track, audio = (r.get("music") or {}).get("track"), video.get("audio")
    if track != audio:
        return [f"audio {audio!r} and race.music.track {track!r} must name the same heavy-pool track"]
    if isinstance(track, str) and track.startswith("score-"):
        import reference_music
        return reference_music.check(root, track, video)
    if track in RETIRED_TRACKS:
        return [f"{track} is retired for new builds (owner Dec 11: only the phonk-heavy pool)"]
    if track not in cached_tracks(root):
        return [f"new builds need a licensed, cached phonk-heavy track (got {track!r}) — fail closed, no fallback"]
    usable, sec = track_usable_s(track, root), _duration(r.get("seconds"))
    # a video longer than one pass loops it (race.music.loop_s ≤ usable_s, a second pass cross-faded over TRACK_XFADE_S,
    # RaceStudio's musicSegments) — allowed only when music_loop_failures passes for exactly that loop (Cave, Dec 13: 61.45 s
    # on a ~48 s heavy-pool track)
    loop = _duration((r.get("music") or {}).get("loop_s"))
    looped = usable is not None and sec is not None and loop is not None and loop < sec and loop <= usable + 1e-9 and not music_loop_failures(video, root)
    if usable is None or (sec is not None and sec > usable and not looped):
        return [f"{track} has no measured usable_s covering the {sec} s video"]
    return []


def track_styles(root=ROOT):
    """{file: style} from the manifest (only tracks that declare one, e.g. "slowed-phonk")."""
    try:
        return {x["file"]: x["style"] for x in json.loads((root / "public" / "audio" / "race-tracks.json").read_text(encoding="utf-8")).get("tracks", [])
                if x.get("style")}
    except (OSError, ValueError):
        return {}


def cached_sfx(root=ROOT):
    """{"impact": "eleven-impact", …} for the ElevenLabs SFX that exist with a commercial licence."""
    try:
        known = {x["file"]: x for x in json.loads((root / "public" / "audio" / "race-tracks.json").read_text(encoding="utf-8")).get("sfx", [])}
    except (OSError, ValueError):
        return {}
    ok = lambda v: (root / "public" / "sfx" / f"{v}.mp3").exists() and str(known.get(f"{v}.mp3", {}).get("licence", "")).startswith("commercial:")
    pack = {k: v for k, v in SFX_PACK.items() if ok(v)}
    swap = [n for n in SFX_SWAP if ok(f"eleven-{n}")]
    return {**pack, "swap": swap} if swap else pack


def layout_order(races, slot=None):
    """Layouts to try for the next slot, best first (v3, user 2026-12-07): only the six ACTIVE layouts, never the previous
    layout; smart-vs-hard as soon as it is not in the last LEVER_GAP videos (the spacing alternates 4 / 5 → ≈ 22 %), otherwise
    the least-recently-used active layout. The paused barbell / pull-up come last, only as a fallback if nothing else can be cast."""
    prev = races[-1]["layout"] if races else None
    last = lambda l: max((i for i, h in enumerate(races) if h.get("layout") == l), default=-1)
    lev = [i for i, h in enumerate(races) if h.get("layout") == LEVER]
    gap = LEVER_GAP + 1 if len(lev) >= 2 and lev[-1] - lev[-2] == LEVER_GAP + 1 else LEVER_GAP
    lever_ok = LEVER not in [h.get("layout") for h in races[-gap:]]
    allowed = lambda l: l in ACTIVE and (l != LEVER or lever_ok) and slot not in SLOT_HOLDS.get(l, ())
    rank = lambda l: 0 if l == LEVER else 1
    cands = [l for l in LAYOUTS if l != prev]
    return sorted(cands, key=lambda l: (not allowed(l), rank(l), last(l), LAYOUTS.index(l)))


def pick_track(races, available, prefer=()):
    """Least-recently-used cached track, never the previous race's track (when there is a choice); None → procedural.
    `prefer` (smart-vs-hard: the slowed-phonk tracks) narrows the pick to those tracks whenever one of them is cached."""
    if not available:
        return None
    last = lambda t: max((i for i, h in enumerate(races) if h.get("music") == t), default=-1)
    prev = races[-1].get("music") if races else None
    pool = [t for t in available if t in prefer] or list(available)
    cands = [t for t in pool if t != prev] or pool
    return sorted(cands, key=lambda t: (last(t), available.index(t)))[0]


# the no-zoom cut camera (owner direction, Dec 8 2026; Codex FIX on PR #41, Dec 9): bound ONLY to these named rope videos,
# never to any other video. Wed 5:00 PM PKT's rope (slot 20261209-12) is the one candidate.
CUT_CAM_IDS = ("rope-intensity-rush-quick-fix-20261209-12",)
WINNER_WINDOW = 7  # the "7-video cooldown": a winner trait doesn't headline again within the last 7 videos
TWIST_GAP = 6.0  # seconds: the longest stretch without a plot twist
# 9:16 eye-tracking rules (user, 2026-12-03): a pattern reset (camera push-in / pan, impact, time jump, weather shift) at least
# every 4 s, with one around 40 % and around 80 % of the runtime. Camera keys in ticks of 1/30 s — mirrors KEY in spec.ts.
TICK = 30
KEYS = {"pre": 34, "close": 8, "hold": 24, "pan": 44, "wide": 66, "fin_pre": 26, "fin_close": 4, "fin_hold": 34,
        "reset_in": 18, "reset_hold": 24, "reset_out": 18}
RESET_GAP = 4.0
MARKS = (0.4, 0.8)
MARK_TOL = 0.75
TEASE_AT, TEASE_Z = 0.8, 1.35  # the opening push-in on the fake-out lead (v3: 0.8 s, so it clears a first twist at 4.0 s)
TEASE_Z_MOVING = 1.22  # moving races: a gentler tease under the ×1.32 fail push-ins
RESET_LEN = (KEYS["reset_in"] + KEYS["reset_hold"] + KEYS["reset_out"]) / TICK
WORD_GAP = 0.28  # em between words on every HUD card (flex gap) — zones.ts
CARD_W = 764  # the 780 px column (x 100–880, v3) minus a little air
SLOT_HOURS = 6  # 4 videos a day (owner, Dec 11 2026; 6 a day / 4-hour slots before)
SLOT_START_UTC = 4  # slots start 04 / 10 / 16 / 22 UTC = 09:00 / 15:00 / 21:00 / 03:00 PKT
PALETTES = ["warm-amber", "cool-cyan", "crimson", "emerald", "silver-blue"]
RACE_TAGS = ["shorts", "motivation", "discipline", "mindset", "stickman"]
RACE_HASHTAGS = "#shorts #motivation #discipline #mindset #stickman"

COLORS = {  # glowing, colour-coded — every trait has its own hue
    "FEAR": "168, 120, 255", "EGO": "255, 196, 70", "ANGER": "255, 72, 86", "DOUBT": "150, 172, 205", "EXCUSES": "255, 150, 90",
    "LAZINESS": "120, 200, 190", "PRIDE": "255, 100, 200", "ENVY": "120, 230, 120", "PANIC": "255, 232, 92", "COMFORT": "255, 172, 196",
    "DISTRACTION": "90, 222, 255", "OVERTHINKING": "140, 140, 255", "STRESS": "205, 118, 255", "NERVES": "182, 206, 255",
    "REGRET": "176, 152, 140", "IMPATIENCE": "255, 118, 58", "JEALOUSY": "100, 212, 150", "GREED": "212, 222, 80",
    "HYPE": "255, 90, 170", "SHORTCUT": "160, 255, 90", "TALENT": "255, 214, 120", "LUCK": "120, 255, 200", "SPEED": "255, 240, 140",
    "RUSH": "255, 124, 124", "QUICK FIX": "176, 255, 130", "FLEX": "255, 176, 92",
    "HUSTLE": "255, 186, 60", "FRENZY": "255, 92, 150", "OVERWORK": "236, 120, 80",
    "OBSESSION": "255, 140, 50", "INTENSITY": "255, 104, 68", "ADRENALINE": "255, 80, 124", "PERFECTION": "232, 202, 255", "OVERDRIVE": "255, 164, 36",
    "MOTIVATION": "255, 110, 199", "INSPIRATION": "255, 150, 232", "EXCITEMENT": "255, 202, 104", "MOOD": "192, 162, 255", "WILLPOWER": "255, 222, 146",
    "DISCIPLINE": "90, 170, 255", "CONSISTENCY": "80, 222, 255", "PATIENCE": "130, 240, 200", "FOCUS": "202, 236, 255", "GRIT": "172, 192, 212",
    "HABIT": "110, 200, 255", "ROUTINE": "142, 212, 255", "PERSISTENCE": "100, 190, 240", "RESILIENCE": "120, 232, 255",
    # smart-vs-hard: the HARD side burns warm, the SMART side runs cool
    "HARD WORK": "255, 96, 72", "FORCE": "255, 128, 64", "BRUTE FORCE": "255, 84, 110", "MUSCLE": "255, 150, 96", "SWEAT": "255, 176, 72",
    "GRIND": "236, 104, 88", "EFFORT": "255, 120, 150", "STRAIN": "230, 90, 70",
    "SMART WORK": "70, 210, 255", "LEVERAGE": "120, 150, 255", "STRATEGY": "90, 230, 200", "SYSTEMS": "150, 120, 255", "BRAINS": "200, 140, 255",
    "TOOLS": "110, 240, 160", "PLANNING": "100, 190, 255", "PHYSICS": "80, 230, 230",
    "DAY 1": "236, 236, 236", "BEGINNER": "236, 236, 236", "NEW YOU": "236, 236, 236", "???": "205, 212, 255",
}
ALTS = ["255, 72, 86", "90, 170, 255", "160, 255, 90", "255, 196, 70", "168, 120, 255", "255, 110, 199", "80, 222, 255", "255, 140, 50"]
TRAITS = {
    "loser": ["FEAR", "EGO", "ANGER", "DOUBT", "EXCUSES", "LAZINESS", "PRIDE", "ENVY", "PANIC", "COMFORT", "DISTRACTION", "OVERTHINKING",
              "STRESS", "NERVES", "REGRET", "IMPATIENCE", "JEALOUSY", "GREED"],
    "surge": ["EGO", "SHORTCUT", "HYPE", "TALENT", "LUCK", "SPEED", "RUSH", "QUICK FIX", "FLEX", "GREED"],
    "burnout": ["OBSESSION", "INTENSITY", "ADRENALINE", "PERFECTION", "OVERDRIVE", "HUSTLE", "FRENZY", "OVERWORK"],
    # the pull-up quitter: the fleeting feelings, plus the everyday excuses that also let go early (2026-12-04)
    "quitter": ["MOTIVATION", "INSPIRATION", "EXCITEMENT", "MOOD", "HYPE", "WILLPOWER", "EXCUSES", "LAZINESS", "COMFORT", "DISTRACTION",
                "DOUBT", "FEAR"],
    "winner": ["DISCIPLINE", "CONSISTENCY", "PATIENCE", "FOCUS", "GRIT", "HABIT", "ROUTINE", "PERSISTENCE", "RESILIENCE"],
    "rookie": ["DAY 1", "BEGINNER", "NEW YOU"],
}
CALLOUTS = {
    "barbell": ["{N} FOLDS", "{N} CRACKS", "{N} DROPS IT", "{N} GIVES IN", "{N} BREAKS"],
    "quitter": ["{N} LETS GO", "{N} FADES", "{N} QUITS"],
    "burnout": ["BURNED OUT", "{N} BURNS OUT", "OUT OF FUEL"],
    "surge": ["{N} SLIPS", "{N} SNAPS", "{N} FALLS"],
    "falsepeak": ["FALSE PEAK"],
    "storm": ["STORM HITS", "{N} TURNS BACK"],
    "stall": ["OUT OF GAS", "{N} STALLS"],
    "caught": ["{N} IS CAUGHT", "{N} FREEZES", "{N} LOOKS BACK"],
    "trip": ["{N} TRIPS", "{N} WIPES OUT", "{N} GOES DOWN"],
    "gassed": ["{N} BURNS OUT", "OUT OF GAS", "{N} GIVES OUT", "{N} COLLAPSES"],
    # v3 (user, 2026-12-07)
    "slip": ["{N} SLIPS", "{N} SLIDES", "GRIP GONE"],  # the rival leader slips, recovers, gets passed late
    "rockslip": ["ROCK GIVES", "{N} SLIPS", "LOOSE ROCK"],
    "breaker": ["PICK SNAPS", "{N} GIVES UP", "TOOL BROKEN"],
    "quit_short": ["1 HIT SHORT", "SO CLOSE", "{N} QUITS"],
    "pick_cracks": ["PICK CRACKS", "QUICK REPAIR"],
    "hater": ["OUT OF BRICKS", "{N} GIVES UP", "{N} WALKS OFF", "{N} GOES QUIET"],
    "knocked": ["KNOCKED DOWN", "BACK UP"],
}
SMART_SLIP = {"rollers": "ROLLER SLIPS", "wheel": "WHEEL WOBBLES", "axe": "AXE STUCK", "bridge": "PLANK SHAKES"}  # SMART's setback (the "tool" twist)
BUBBLES = {
    "quit_early": ["I'll start tomorrow", "Maybe Monday", "Too tired today", "Not today"],
    "quit_late": ["He was lucky", "Must be genetics", "Easy for him", "Just lucky"],
    "surge": ["Watch this", "Easy way up", "Too slow", "Catch me"],
    "falsepeak": ["Made it!", "Too easy", "Top already?"],
    "rookie": ["We made it", "Thanks, coach", "Never quitting"],
    "react": ["NO WAY", "WHO IS THAT?", "IMPOSSIBLE", "WAIT, WHAT?"],  # the beaten racers react to the winner ("HOW?!" first)
    "hater": ["GIVE UP", "YOU'LL FAIL", "NOBODY CARES", "TOO SLOW", "STOP TRYING", "NOT YOU"],
}
HEADERS = {  # the bet, 2–4 words on one line under the live counter (Zone A)
    "barbell-elimination": ["LAST ONE HOLDING WINS", "WHO HOLDS IT LONGEST?", "LAST ONE STANDING WINS"],
    "pullup-bar-endurance": ["WHO LETS GO FIRST?", "LAST ONE HANGING WINS", "WHO'S STILL HANGING ON?"],
    "rope-climb-race": ["WHO REACHES THE TOP?", "WHO CLIMBS FASTEST?", "WHO IS ???"],
    "mountain-climb-race": ["WHO REACHES THE TOP?", "WHO SUMMITS FIRST?", "WHO IS ???"],
    "escape-chase": ["WHO SURVIVES?", "WHO ESCAPES?", "WHO MAKES IT OUT?"],
    "smart-vs-hard": ["WHO MOVES IT FIRST?", "SAME TASK. WHO WINS?", "SMART OR HARD?"],
    MINE: ["WHO BREAKS THROUGH?", "WHO DIGS DEEPEST?", "WHO FINDS THE {ORE}?"],
    HATERS: ["WHO REACHES THE TOP?", "BRICKS OR STAIRS?", "CAN BRICKS BUILD STAIRS?"],
}
PROMPTS = {
    # one clean line of 2–4 words each (≥ 60 px inside the 800 px column), so the last frame reads instantly and loops
    "barbell-elimination": ["WHO IS ??? COMMENT.", "NAME THE ???", "GUESS WHO ??? IS."],
    "smart-vs-hard": ["WHICH ONE ARE YOU?", "SMART OR HARD?"],
    "rope-climb-race": ["WHO IS ??? COMMENT.", "GUESS WHO ??? IS.", "NAME THE ???"],
    "mountain-climb-race": ["WHO IS ??? COMMENT.", "GUESS WHO ??? IS.", "NAME THE ???"],
    HATERS: ["WHO DOUBTED YOU?", "WHICH ONE ARE YOU?", "BUILD OR QUIT?"],
    "other": ["WHICH ONE ARE YOU?", "WHO DID YOU PICK?", "COMMENT YOUR PICK.", "PICK YOUR RACER."],
}
# v3: the 2–3 word punchline stamped in Zone C over the final 0.6 s (one line ≥ 64 px)
STAMPS = {
    "rope-climb-race": ["??? WINS.", "SLOW WINS.", "KEEP CLIMBING."],
    "mountain-climb-race": ["??? WINS.", "SLOW WINS.", "KEEP CLIMBING."],
    "escape-chase": ["KEEP RUNNING.", "NEVER STOP.", "LAST TO FIRST."],
    "smart-vs-hard": ["WORK SMART.", "THINK FIRST.", "USE LEVERAGE."],
    MINE: ["KEEP SWINGING.", "ONE MORE HIT.", "NEVER QUIT."],
    HATERS: ["BUILD WITH IT.", "USE THE BRICKS.", "KEEP BUILDING."],
}
TITLES = {  # curiosity / bet titles (Title Case names), under 65 characters with " #shorts"
    "barbell-elimination": ["{A} vs {B} vs {C}: Who Holds It Longest?", "Who Holds {TO} KG the Longest?", "{A}, {B} or {C}: Who Drops It First?"],
    "pullup-bar-endurance": ["{Q} vs {B} vs {W}: Who Lets Go First?", "{Q} vs {W}: Day 1 to Day 365", "Who Is Still Hanging on Day 365?"],
    # v3 (user, 2026-12-07): question hooks only — "The Summit Race" is retired. Owner via Gemini (Dec 10): no "???"
    # placeholder in any title — concrete stakes only (the ??? silhouette stays in the video itself)
    "rope-climb-race": ["{S1} vs {R}: Who Reaches the Top?", "{S1} vs {B} vs {R}: Who Climbs Fastest?", "Who Reaches the Top First?"],
    "mountain-climb-race": ["{F} vs {T}: Who Reaches the Summit?", "{F} vs {S} vs {T}: Who Summits First?", "Who Reaches the Summit First?"],
    "escape-chase": ["{S} vs {B} vs {W}: Who Escapes?", "{S} vs {W}: Who Makes It Out?", "Who Outruns the {HAZ}?"],
    "smart-vs-hard": ["{H} vs {S}: Who Moves It First?", "{H} vs {S}: Who Moves {LOAD} KG First?", "Work Smart or Work Hard?"],
    MINE: ["{Q} vs {W}: Who Breaks Through?", "{S} vs {Q} vs {W}: Who Breaks Through?", "Who Finds the {ORE} First?"],
    HATERS: ["{A} vs {B} vs {W}: Who Gets to the Top?", "Can {W} Turn Bricks Into Stairs?", "Who Gets to the Top First?"],
}
HOOKS = {
    "barbell-elimination": "{A}, {B} and {C} hold {FROM} KG overhead while the weight climbs to {TO}.",
    "pullup-bar-endurance": "{Q}, {B} and {W} hang on the same bar from Day 1 to Day 365.",
    "rope-climb-race": "{S1} and {R} race up the ropes first, but nobody knows who ??? is.",
    "mountain-climb-race": "{F} hits a false peak, the storm picks off the climbers, and ??? is still coming.",
    "escape-chase": "{S} sprints ahead while the {haz} swallows the slow ones, but the runner in last place isn't done yet.",
    "smart-vs-hard": "{H} shoves {LOAD} KG with bare hands while {S} uses {tool}. Who gets it to the finish first?",
    MINE: "{Q} quits one hit before the {ore} while {W} keeps swinging.",
    HATERS: "{A}, {B} and {C} throw bricks at {W}, who catches every one and builds stairs.",
}
# Experiment A (Gemini [SCRIPT APPROVED FOR CLAUDE CODE], daily brief Dec 8 2026): the next build-with-haters videos run these
# three title / script variants, in order, on the UNCHANGED v3 layout (19.3 s, the v3 beats, cameras): a clean single-variable
# test of the "X vs Y vs Z: Who Builds Highest?" hook. Each runs once (its cast key) and only if it passes every gate —
# otherwise that slot gets the usual random cast. Cast = 3 haters (fall order: sits down 4.2 s, walks off 9.0 s, goes quiet
# 16.6 s) + the builder (knocked two steps down 13.4 s, wins 18.3 s); one jeer per hater.
HATERS_PACK = [
    {"key": "haters-focus", "title": "Ego vs Envy vs Focus: Who Builds Highest?", "bet": "WHO BUILDS HIGHEST?",
     "cast": ["EGO", "ENVY", "DOUBT", "FOCUS"], "callouts": ["EGO SITS DOWN", "ENVY WALKS OFF", "LOST TWO STEPS", "DOUBT GOES QUIET"],
     "bubbles": [(0.6, "THAT WON'T HOLD"), (2.3, "STILL TOO LOW"), (10.6, "TRY WITHOUT US")],
     "end_prompt": "WHO DID YOU PICK?", "pin": "Did you expect Focus to use the next brick that way?"},
    {"key": "haters-routine", "title": "Pride vs Regret vs Routine: Who Builds Highest?", "bet": "WHO BUILDS HIGHEST?",
     "cast": ["PRIDE", "EXCUSES", "REGRET", "ROUTINE"], "callouts": ["PRIDE SITS DOWN", "EXCUSES WALKS OFF", "LOST TWO STEPS", "REGRET GOES QUIET"],
     "bubbles": [(0.6, "THAT LOOKS SMALL"), (2.3, "WHY KEEP BUILDING?"), (10.6, "STILL NOT THERE")],
     # the script's "WHICH MINDSET ARE YOU?" is too wide for the one-line prompt at >= 60 px (the safe-zone gate), so the
     # layout's own approved "WHICH ONE ARE YOU?"
     "end_prompt": "WHICH ONE ARE YOU?", "pin": "Would you have kept building after losing those two steps?"},
    {"key": "haters-patience", "title": "Anger vs Comfort vs Patience: Who Builds Highest?", "bet": "WHO BUILDS HIGHEST?",
     "cast": ["ANGER", "COMFORT", "DISTRACTION", "PATIENCE"], "callouts": ["ANGER SITS DOWN", "COMFORT WALKS OFF", "LOST TWO STEPS", "DISTRACTION GOES QUIET"],
     "bubbles": [(0.6, "YOU'RE STILL HERE"), (2.3, "LEAVE THAT THERE"), (10.6, "LOOK OVER HERE")],
     "end_prompt": "WHO DID YOU PICK?", "pin": "Which moment changed your pick from Anger to Patience?"},
]
CTAS = ["Who did you pick?", "Who did you bet on?", "Which one are you?", "Did you guess the winner?"]
PINS = ["Who did you pick before the end?", "Which one did you bet on?", "Who did you think would win?",
        "Which one are you right now?", "Did you guess right? Who did you pick?"]
# ── endless variety (user, 2026-12-04: "never stop at 6 videos a day") ───────────────────────────────────────────────
# Besides the cast, three layouts carry a visible variant that is part of the uniqueness key (cast_key):
# barbell = the weight ladder, pull-up = the weather arc across the 3 time jumps, escape = the hazard chasing the runners.
COUNTERS = [(frm, to) for frm in (40, 50, 60, 70, 80) for to in range(200, 310, 10)]  # 55 KG ladders, all in 10 KG pops
# atmosphere across the time jumps (user, 2026-12-03): a dark spotlight (Day 1) → one weather per DAYS LATER card → a warm
# golden spotlight on the winner (GoldenSpot at the finish). The first arc is the original; each arc escalates.
WEATHER = [("clear", "rain", "snow"), ("clear", "storm", "snow"), ("rain", "storm", "snow"), ("clear", "rain", "storm"),
           ("rain", "snow", "storm"), ("clear", "snow", "storm"), ("rain", "snow", "dawn"), ("storm", "snow", "dawn")]
# escape-chase: what chases the runners (Escape.tsx HAZARDS — fire, flood, toxic sludge, sandstorm) and its word in the copy
HAZARDS = {"fire": "FIRE", "flood": "FLOOD", "toxic": "SLUDGE", "sand": "SANDSTORM"}
HAZARD_HEADERS = ["WHO OUTRUNS THE {H}?", "ESCAPE THE {H}"]
# the-mine: what glows behind the rock (Mine.tsx ORES) — the variant
ORES = {"diamond": "DIAMONDS", "gold": "GOLD", "emerald": "EMERALDS", "ruby": "RUBIES"}
# smart-vs-hard casting: one HARD name (the fake-out lead) vs one SMART name (the winner), a task (what they move and the tool
# SMART builds) and a load in KG — task-load is the variant. The two classic pairs are cast about half the time.
LEVER_HARD = ["HARD WORK", "FORCE", "BRUTE FORCE", "MUSCLE", "SWEAT", "GRIND", "EFFORT", "STRAIN"]
LEVER_SMART = ["SMART WORK", "LEVERAGE", "STRATEGY", "SYSTEMS", "BRAINS", "TOOLS", "PLANNING", "PHYSICS"]
LEVER_PAIRS = [("HARD WORK", "SMART WORK"), ("FORCE", "LEVERAGE")]
# v3 (user, 2026-12-07): physically believable only — the sail is gone. Leverage.tsx draws each task + its materials, which lie
# on the floor of BOTH lanes from frame 0 (HARD ignores them, SMART picks them up)
# (user, 2026-12-07, "break repetition"): 4 visually distinct scenarios, rotated so each comes back only after the other three
LEVER_TASKS = {"axe": "a grindstone", "wheel": "a chisel", "bridge": "planks", "rollers": "log rollers"}
LEVER_KG = ("wheel", "rollers")  # the scenarios that move a load (KG in the title / variant); axe = 5 logs, bridge = one canyon
LEVER_HEADERS = {"axe": ["WHO CHOPS IT FIRST?", "SAME AXE. WHO WINS?", "SMART OR HARD?"], "bridge": ["WHO CROSSES FIRST?", "SAME GAP. WHO WINS?", "SMART OR HARD?"],
                 "wheel": ["WHO MOVES IT FIRST?", "SAME STONE. WHO WINS?", "SMART OR HARD?"], "rollers": ["WHO MOVES IT FIRST?", "SAME TASK. WHO WINS?", "SMART OR HARD?"]}
LEVER_TITLES = {"axe": ["{H} vs {S}: Who Chops It First?", "Work Smart or Work Hard?"], "bridge": ["{H} vs {S}: Who Crosses First?", "Work Smart or Work Hard?"],
                "wheel": ["{H} vs {S}: Who Moves {LOAD} KG First?", "{H} vs {S}: Same Stone, Who Wins?"], "rollers": ["{H} vs {S}: Who Moves {LOAD} KG First?", "{H} vs {S}: Who Moves It First?"]}
LEVER_HOOKS = {"axe": "Same dull axe: {H} swings harder while {S} sharpens it first. Who chops the logs first?",
               "wheel": "Same square stone: {H} pushes it flat while {S} carves it into a wheel. Who moves it first?",
               "bridge": "Same canyon: {H} climbs down the rock while {S} lays a plank bridge. Who crosses first?",
               "rollers": "{H} shoves {LOAD} KG with bare hands while {S} slides logs under it. Who gets it to the finish first?"}
HARD_SLIP = {"axe": ["AXE BOUNCES", "DULL BLADE"], "bridge": ["{N} SLIPS", "LOOSE ROCK"], "wheel": ["{N} SLIPS", "FEET SLIDE"], "rollers": ["{N} SLIPS", "FEET SLIDE"]}
LEVER_LOADS = list(range(300, 1000, 100))
LEVER_MOCK = "LAZY?"  # HARD mocks SMART while it stops to build (by LEVER_MOCK_BY s)
LEVER_MOCK_BY = 1.5
REPEAT_WINDOW = 720  # race videos (= 180 days at 4 a day): once every fresh cast is used, a cast may come back after this
VARIETY_MODES = ("fresh", "rotate", "reuse")  # race_video tries them in order, so the generator can never run dry


def variant_of(r):
    """The visible variant of a race spec beyond its cast ("" for rope / mountain)."""
    lay = r.get("layout")
    if lay == "barbell-elimination" and r.get("counter"):
        return f"{r['counter']['from']}-{r['counter']['to']}kg"
    if lay == "pullup-bar-endurance" and r.get("events"):
        return "-".join(e.get("weather", "clear") for e in r["events"])
    if lay == "escape-chase":
        return r.get("hazard", "fire")
    if lay == LEVER and r.get("task"):
        return f"{r['task']}-{r['load']}kg" if r.get("load") else r["task"]
    if lay == MINE:
        return r.get("ore", "diamond")
    return ""


def cast_key(layout, names, variant=""):
    return f"{layout}:{'+'.join(sorted(names))}" + (f"|{variant}" if variant else "")


def cast_used(key, keys):
    """A cast is used when its exact key is, or — for history written before variants existed — its bare cast is."""
    return key in keys or key.split("|")[0] in keys


def recent_variants(races, layout, n=None):
    """The variants (weight ladder / weather arc / hazard / smart-vs-hard task) of the last n videos of `layout` — the next one
    picks another (n = 2; smart-vs-hard 3, so its 4 scenarios all play before one repeats)."""
    n = n or (3 if layout == LEVER else 2)
    return [h["key"].split("|")[1] for h in [h for h in races if h.get("layout") == layout and "|" in h.get("key", "")][-n:]]


def pack_next(races, recent_winners=()):
    """Experiment A: the next approved build-with-haters variant that has not aired, or None. Consumption is read from the FULL
    history in every variety mode (fresh / rotate / reuse) — by its `script` field, or by its exact cast — so a variant airs
    once and the pack never skips ahead (Codex QA of PR #38, bf14dde)."""
    keys = {h.get("key") for h in races}
    done = {h.get("script") for h in races} | {p["key"] for p in HATERS_PACK if cast_key(HATERS, p["cast"]) in keys}
    pk = next((p for p in HATERS_PACK if p["key"] not in done), None)
    # the scripted winner keeps its cooldown in EVERY variety mode — even reuse, which clears the generic recent-winner list
    # (Codex QA of 08370b2): blocked → None, so the slot gets a normal cast and this variant stays next
    return None if pk and pk["cast"][3] in recent_winners else pk


def variety_casts(races, mode):
    """The cast keys a new video must avoid: all of history (fresh), the last REPEAT_WINDOW races (rotate), none (reuse)."""
    if mode == "reuse":
        return set()
    return {h.get("key") for h in (races if mode == "fresh" else races[-REPEAT_WINDOW:])}

# ── text measuring (same Inter metrics as the Remotion text fit) ─────────────────────────────────────────────────────
_M = json.loads((ROOT / "src" / "templates" / "viral" / "inter-metrics.json").read_text(encoding="utf-8"))


def text_width(s, size, tracking=1):
    return sum(_M["widths"].get(c, _M["fallback"]) for c in s) * size + tracking * max(0, len(s) - 1)


def fits_lines(text, size, maxw=784, lines=2):
    words, rows, cur = text.split(), [], ""
    for w in words:
        nxt = (cur + " " + w).strip()
        if text_width(nxt, size) <= maxw:
            cur = nxt
        else:
            if not cur or text_width(w, size) > maxw:
                return False
            rows.append(cur)
            cur = w
    rows.append(cur)
    return len(rows) <= lines


def card_lines(text, size, maxw=CARD_W, lines=2):
    """The HUD's card split (zones.ts cardLines): words joined by the 0.28 em gap, the most balanced ≤ `lines` split, or None."""
    words = text.split()
    width = lambda ws: sum(text_width(w, size) for w in ws) + WORD_GAP * size * max(0, len(ws) - 1)
    if width(words) <= maxw:
        return [" ".join(words)]
    if lines < 2:
        return None
    best = None
    for i in range(1, len(words)):
        a, b = words[:i], words[i:]
        if width(a) <= maxw and width(b) <= maxw and (best is None or abs(width(a) - width(b)) < best[0]):
            best = (abs(width(a) - width(b)), [" ".join(a), " ".join(b)])
    return best[1] if best else None


def title_case(name):
    return "???" if name == "???" else " ".join(w if w.isdigit() else w.capitalize() for w in name.split())


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


# ── slots ────────────────────────────────────────────────────────────────────────────────────────────────────────────
def slot_key(now):
    """YYYYMMDD-HH of the 6-hour slot (UTC) that `now` falls in: it started at 04, 10, 16 or 22 UTC (09:00 / 15:00 / 21:00 /
    03:00 PKT). 00:00–03:59 UTC still belongs to the previous day's 22 slot (03:00 PKT), so its key keeps that date."""
    start = now.replace(minute=0, second=0, microsecond=0) - dt.timedelta(hours=(now.hour - SLOT_START_UTC) % SLOT_HOURS)
    return f"{start:%Y%m%d}-{start.hour:02d}"


def slot_date(slot):
    return f"{slot[:4]}-{slot[4:6]}-{slot[6:8]}"


# ── casting + beats ──────────────────────────────────────────────────────────────────────────────────────────────────
def _distinct_colors(names):
    out = []
    for n in names:
        c = COLORS.get(n, ALTS[len(out) % len(ALTS)])
        rgb = [int(x) for x in c.split(",")]
        if any(sum((a - b) ** 2 for a, b in zip(rgb, [int(x) for x in o.split(",")])) ** 0.5 < 70 for o in out) and n != "???":
            c = next(a for a in ALTS if all(sum((p - q) ** 2 for p, q in zip([int(x) for x in a.split(",")], [int(x) for x in o.split(",")])) ** 0.5 >= 70 for o in out))
        out.append(c)
    return out


def _callout(rnd, kind, name, avoid=()):
    opts = [c.replace("{N}", name) for c in CALLOUTS[kind]]
    ok = [c for c in opts if len(c.split()) <= 3]
    fresh = [c for c in ok if c.replace(name, "{N}") not in avoid]
    return rnd.choice(fresh or ok or ["FALLS"])


def _j(rnd, x, a=0.3):
    return round(x + rnd.uniform(-a, a), 1)


def _taunts(racers, rnd, who):
    """Underdog twist: the racers in `who` (in order) flash "TOO SLOW" at the last-placed winner — 0.4 s, then 2.3 s."""
    for k, x in enumerate(who[:2]):
        x.setdefault("bubbles", []).insert(0, {"at": [0.4, 2.3][k], "text": TAUNT})


AFTER = {"barbell-elimination": 1.6, "pullup-bar-endurance": 2.0}  # the paused layouts keep their old finish → prompt spacing


def _beats(rnd):
    """The v3 beat schedule (seconds): first twist (3–5 s), second, the slip, the decisive overtake / late quit, the finish."""
    return _j(rnd, BEAT[0], 0.2), _j(rnd, BEAT[1], 0.2), _j(rnd, BEAT[2], 0.2), _j(rnd, BEAT[3], 0.1), _j(rnd, FINISH, 0.1)


def _how(x, fin, text="HOW?!"):
    x.setdefault("bubbles", []).append({"at": round(fin + 0.15, 2), "text": text})


def build_race(layout, rnd, recent_winners, used_casts, recent_variants=(), pack=None):
    """One cast + beat schedule for `layout`; returns (spec, names dict for titles) or None if no fresh cast was found.
    v3 beats (user, 2026-12-07): a twist inside 0:03–0:05, then ≈ every 4.6 s, the decisive late overtake ≈ 1.7 s before the
    win at ≈ 18.3 s, a 0.4 s celebration, then the stamp + prompt overlay for 0.6 s (≈ 19.3 s in all)."""
    pick_winner = lambda: rnd.choice([n for n in TRAITS["winner"] if n not in recent_winners] or TRAITS["winner"])
    fresh = lambda opts, tag: rnd.choice([o for o in opts if tag(o) not in recent_variants] or opts)  # not the last 2 variants
    for attempt in range(200):
        if layout == "barbell-elimination":
            losers = rnd.sample(TRAITS["loser"], 3)
            racers = [{"name": n, "role": "loser"} for n in losers] + [{"name": "???", "role": "steady", "winner": True, "mystery": True}]
            rnd.shuffle(racers)
            outs = [_j(rnd, 4.4, 0.2), _j(rnd, 8.8, 0.2), _j(rnd, 13.2, 0.2)]
            order = rnd.sample(losers, 3)
            used_calls = []
            for n in order:  # in fail order, each with its own callout
                x = next(r for r in racers if r["name"] == n)
                x["out"] = outs[order.index(n)]
                x["callout"] = _callout(rnd, "barbell", n, used_calls)
                used_calls.append(x["callout"].replace(n, "{N}"))
            fin = _j(rnd, 16.8, 0.1)
            wi = next(i for i, x in enumerate(racers) if x.get("winner"))  # the two lifters beside ??? react to it
            for k, i in enumerate(sorted((i for i in range(4) if i != wi), key=lambda i: (abs(i - wi), i))[:2]):
                racers[i]["bubbles"] = [{"at": round(fin + 0.3 + 0.7 * k, 1), "text": "HOW?!" if k == 0 else rnd.choice(BUBBLES["react"])}]
            frm, to = fresh(COUNTERS, lambda c: f"{c[0]}-{c[1]}kg")
            spec = {"counter": {"from": frm, "to": to, "unit": "KG"}, "finish": fin}
            names = {"A": order[0], "B": order[1], "C": order[2], "W": "???", "FROM": frm, "TO": to}
        elif layout == "pullup-bar-endurance":
            q = rnd.choice(TRAITS["quitter"]); b = rnd.choice(TRAITS["burnout"]); w = pick_winner()
            c30, c100, c365 = _j(rnd, 3.6, 0.1), _j(rnd, 9.0, 0.1), _j(rnd, 14.2, 0.1)
            fin = round(c365 + 2.6, 1)
            wx = fresh(WEATHER, "-".join)
            Q = {"name": q, "role": "quitter", "out": _j(rnd, c30 + 2.4, 0.15), "callout": _callout(rnd, "quitter", q)}
            B = {"name": b, "role": "burnout", "out": _j(rnd, c100 + 2.6, 0.15), "callout": _callout(rnd, "burnout", b)}
            W = {"name": w, "role": "steady", "winner": True}
            B["bubbles"] = [{"at": round(fin + 0.3, 1), "text": "HOW?!"}]  # the burnout watches the steady one win
            Q["bubbles"] = [{"at": round(Q["out"] + 1.4, 1), "text": rnd.choice(BUBBLES["quit_early"])},
                            {"at": round(fin + 1.0, 1), "text": rnd.choice(BUBBLES["quit_late"])}]
            _taunts([Q, B, W], rnd, [B, Q])
            racers = [Q, B, W]
            rnd.shuffle(racers)
            spec = {"events": [{"at": c30, "card": "30 DAYS LATER", "day": 30, "weather": wx[0]}, {"at": c100, "card": "100 DAYS LATER", "day": 100, "weather": wx[1]},
                               {"at": c365, "card": "365 DAYS LATER", "day": 365, "weather": wx[2]}], "finish": fin}
            names = {"Q": q, "B": b, "W": w}
        elif layout == "rope-climb-race":  # 4 lanes: two fake-out leaders fall, the rival slips and is passed late by ???
            s1, r_ = rnd.sample(TRAITS["surge"], 2); b = rnd.choice(TRAITS["burnout"])
            t1, t2, t3, over, fin = _beats(rnd)
            S1 = {"name": s1, "role": "surge", "out": t1, "callout": _callout(rnd, "surge", s1)}
            B = {"name": b, "role": "burnout", "out": t2, "callout": _callout(rnd, "burnout", b)}
            RV = {"name": r_, "role": "rival", "slip": t3, "callout": _callout(rnd, "slip", r_)}
            W = {"name": "???", "role": "comeback", "winner": True, "mystery": True}
            _taunts([S1, RV], rnd, [S1, RV])
            _how(RV, fin)
            racers = [S1, B, RV, W]
            rnd.shuffle(racers)
            spec = {"finish": fin, "overtake": over}
            names = {"S1": s1, "B": b, "R": r_, "W": "???"}
        elif layout == "mountain-climb-race":  # the false peak, the storm, the rival slips — ??? comes back to take the top
            f, t = rnd.sample(TRAITS["surge"], 2); st = rnd.choice([n for n in TRAITS["loser"] if n not in (f, t)])
            fp = _j(rnd, 3.0, 0.1)
            _, t2, t3, over, fin = _beats(rnd)
            F = {"name": f, "role": "falsepeak", "out": round(fp + 1.2, 1), "callout": "FALSE PEAK", "bubbles": [{"at": round(fp + 0.1, 1), "text": rnd.choice(BUBBLES["falsepeak"])}]}
            ST = {"name": st, "role": "storm", "out": t2, "callout": _callout(rnd, "storm", st)}
            T = {"name": t, "role": "rival", "slip": t3, "callout": _callout(rnd, "rockslip", t)}
            W = {"name": "???", "role": "comeback", "winner": True, "mystery": True}
            _taunts([F, T], rnd, [F, T])
            _how(T, fin)
            three = [ST, T, W]
            rnd.shuffle(three)
            racers = three + [F]  # the false-peak climber takes the right-hand route over the false peak
            spec = {"false_peak": fp, "finish": fin, "overtake": over, "weather": "storm"}
            names = {"F": f, "T": t, "W": "???", "S": st}
        elif layout == LEVER:  # HARD shoves from frame 0; SMART picks up the same materials, slips once, passes HARD late
            if rnd.random() < 0.5:
                h, sm = rnd.choice(LEVER_PAIRS)
            else:
                h, sm = rnd.choice(LEVER_HARD), rnd.choice([n for n in LEVER_SMART if n not in recent_winners] or LEVER_SMART)
            recent_tasks = [str(v).split("-")[0] for v in recent_variants[-3:]]  # a variant is "wheel-600kg" / "axe": its task part
            # all 4 before a repeat; once a scenario has no fresh cast left (axe / bridge carry no KG variant: 64 casts each), any
            # other scenario rather than no smart-vs-hard video at all
            task = rnd.choice(([k for k in LEVER_TASKS if k not in recent_tasks] if attempt < 120 else []) or list(LEVER_TASKS))
            load = rnd.choice(LEVER_LOADS) if task in LEVER_KG else None
            tool, t2, t3, over, fin = _beats(rnd)
            H = {"name": h, "role": "surge", "slip": t2, "callout": rnd.choice(HARD_SLIP[task]).replace("{N}", h),
                 "bubbles": [{"at": 0.6, "text": LEVER_MOCK}, {"at": round(fin + 0.15, 2), "text": "HOW?!"}]}
            S = {"name": sm, "role": "smart", "winner": True, "slip": t3, "callout": SMART_SLIP[task]}
            racers = [H, S]  # HARD in the upper lane, SMART in the lower lane (Leverage.tsx)
            spec = {"finish": fin, "task": task, "tool_at": tool, "overtake": over, **({"load": load} if load else {})}
            names = {"H": h, "S": sm, "W": sm, "LOAD": load or "", "tool": LEVER_TASKS[task], "TASK": task}
        elif layout == MINE:  # 4 miners dig toward the glowing ore: one burns out, one's pick snaps, one quits 1 hit short
            sg = rnd.choice(TRAITS["surge"]); q = rnd.choice([n for n in TRAITS["quitter"] if n != sg] or TRAITS["loser"])
            b = rnd.choice([n for n in TRAITS["loser"] if n not in (sg, q)]); w = pick_winner()
            t1, t2, t3, over, fin = _beats(rnd)
            S = {"name": sg, "role": "surge", "out": t1, "callout": _callout(rnd, "burnout", sg)}
            B = {"name": b, "role": "breaker", "out": t2, "callout": _callout(rnd, "breaker", b)}
            Q = {"name": q, "role": "quitter", "out": over, "callout": _callout(rnd, "quit_short", q)}
            W = {"name": w, "role": "comeback", "winner": True, "slip": t3, "callout": _callout(rnd, "pick_cracks", w)}
            _taunts([S, Q], rnd, [S, Q])
            _how(Q, fin)
            racers = [S, B, Q, W]
            rnd.shuffle(racers)
            ore = fresh(list(ORES), str)
            spec = {"finish": fin, "ore": ore}
            names = {"S": sg, "Q": q, "B": b, "W": w, "ORE": ORES[ore]}
        elif layout == HATERS and pack is not None and attempt == 0:  # Experiment A: only the NEXT unused variant (pack_next);
            pk = pack  # blocked (winner cooldown, a used cast) → a normal cast this slot, never a later variant
            a_, b_, c_, w = pk["cast"]
            t1, t2, t3, over, fin = BEAT[0], BEAT[1], BEAT[2], BEAT[3], FINISH  # the scripted beats, exactly
            A = {"name": a_, "role": "hater", "out": t1, "callout": pk["callouts"][0], "bubbles": [{"at": pk["bubbles"][0][0], "text": pk["bubbles"][0][1]}]}
            Bh = {"name": b_, "role": "hater", "out": t2, "callout": pk["callouts"][1], "bubbles": [{"at": pk["bubbles"][1][0], "text": pk["bubbles"][1][1]}]}
            C = {"name": c_, "role": "hater", "out": over, "callout": pk["callouts"][3], "bubbles": [{"at": pk["bubbles"][2][0], "text": pk["bubbles"][2][1]}]}
            W = {"name": w, "role": "builder", "winner": True, "slip": t3, "callout": pk["callouts"][2]}
            racers = [A, Bh, C, W]
            spec = {"finish": fin, "script": pk["key"]}
            names = {"A": a_, "B": b_, "C": c_, "W": w, "PACK": pk}
        elif layout == HATERS:  # 3 haters throw bricks; the builder catches each one and lays it as the next stair
            pool = [n for n in TRAITS["loser"] if n not in ("PANIC", "NERVES")]
            if len(pool) < 3:  # a tiny library (tests): borrow from every trait list
                pool = sorted({n for k, v in TRAITS.items() if k not in ("winner", "rookie") for n in v})
            a_, b_, c_ = rnd.sample(pool, 3); w = pick_winner()
            t1, t2, t3, over, fin = _beats(rnd)
            jeers = rnd.sample(BUBBLES["hater"], 3)
            A = {"name": a_, "role": "hater", "out": t1, "callout": _callout(rnd, "hater", a_), "bubbles": [{"at": 0.4, "text": jeers[0]}]}
            Bh = {"name": b_, "role": "hater", "out": t2, "callout": _callout(rnd, "hater", b_, [A["callout"].replace(a_, "{N}")]), "bubbles": [{"at": 2.3, "text": jeers[1]}]}
            C = {"name": c_, "role": "hater", "out": over, "callout": _callout(rnd, "hater", c_, [A["callout"].replace(a_, "{N}"), Bh["callout"].replace(b_, "{N}")]),
                 "bubbles": [{"at": round(t2 + 1.6, 1), "text": jeers[2]}]}
            W = {"name": w, "role": "builder", "winner": True, "slip": t3, "callout": _callout(rnd, "knocked", w)}
            racers = [A, Bh, C, W]  # the haters stand left to right on the ground, the builder's stairs rise on the right
            spec = {"finish": fin}
            names = {"A": a_, "B": b_, "C": c_, "W": w}
        else:  # escape-chase: the panicking runner is caught, the overdriven one burns out, the leader trips and is passed late
            c = rnd.choice(TRAITS["loser"]); b = rnd.choice(TRAITS["burnout"]); sg = rnd.choice([n for n in TRAITS["surge"] if n != c])
            w = pick_winner()
            t1, t2, t3, over, fin = _beats(rnd)
            C = {"name": c, "role": "caught", "out": t1, "callout": _callout(rnd, "caught", c)}
            B = {"name": b, "role": "burnout", "out": t2, "callout": _callout(rnd, "burnout", b)}
            S = {"name": sg, "role": "rival", "slip": t3, "callout": _callout(rnd, "trip", sg)}
            W = {"name": w, "role": "comeback", "winner": True}
            _taunts([S, B], rnd, [S, B])
            _how(S, fin)
            racers = [W, C, B, S]  # back to front at frame 0: the underdog last, right ahead of the wave
            hz = fresh(list(HAZARDS), str)
            spec = {"finish": fin, "overtake": over, "hazard": hz}
            names = {"S": sg, "B": b, "C": c, "W": w, "HAZ": HAZARDS[hz]}
        names_all = [x["name"] for x in racers]
        if len(set(names_all)) != len(names_all):
            continue
        if layout not in MOVING and not all(board_fits(n, len(racers)) for n in names_all):
            continue  # a scoreboard cell must hold the name at ≥ 16 px
        spec["layout"] = layout
        key = cast_key(layout, names_all, variant_of(spec))
        winner = next(x["name"] for x in racers if x.get("winner"))
        if cast_used(key, used_casts) or (winner != "???" and winner in recent_winners):
            continue
        for x, c in zip(racers, _distinct_colors(names_all)):
            x["color"] = c
        headers = (LEVER_HEADERS[spec["task"]] if layout == LEVER else HEADERS[layout]) + ([h.replace("{H}", HAZARDS[spec["hazard"]]) for h in HAZARD_HEADERS] if spec.get("hazard") else [])
        headers = [h.replace("{ORE}", ORES.get(spec.get("ore", "diamond"), "DIAMONDS")) for h in headers]
        spec.update({"layout": layout, "racers": racers, "header": rnd.choice(headers),
                     "end_prompt": rnd.choice(PROMPTS[layout if layout in PROMPTS else "other"])})
        if names.get("PACK"):  # Experiment A: the approved bet and prompt
            spec.update({"header": names["PACK"]["bet"], "end_prompt": names["PACK"]["end_prompt"]})
        if layout in UNDERDOG:
            spec["twist"] = "underdog"
        if layout in STAMPS:
            spec["stamp"] = rnd.choice(STAMPS[layout])
            spec["prompt_at"] = round(spec["finish"] + CELEBRATE, 2)
        else:
            spec["prompt_at"] = round(spec["finish"] + AFTER[layout], 1)
        spec["seconds"] = round(spec["prompt_at"] + PROMPT_HOLD, 2)
        lead_role = {"barbell-elimination": None, "pullup-bar-endurance": "burnout", "rope-climb-race": "surge", "mountain-climb-race": "falsepeak",
                     "escape-chase": "rival", LEVER: "surge", MINE: "surge", HATERS: "hater"}[layout]
        leads = [i for i, x in enumerate(racers) if (x.get("mystery") if lead_role is None else x.get("role") == lead_role)]
        lead = min(leads, key=lambda i: racers[i].get("out", 99))  # the first to fall (ahead at frame 0)
        # smart-vs-hard: a push-in on SMART that lands as its tool is finished (the first twist)
        fixed = [{"at": round(spec["tool_at"] - KEYS["reset_in"] / TICK, 2), "focus": 1}] if layout == LEVER else []
        plan_resets(spec, lead, fixed)
        return spec, names, key, winner
    return None


# Zone A scoreboard (zones.ts boardLayout): the 780 px column (v3: x 100–880) minus 2 × 8 px inset, a 120 px live hub and 12 px gaps
BOARD_W, BOARD_HUB, BOARD_GAP, BOARD_MIN, BOARD_TRACK = 780 - 16, 120, 12, 16, 0.06


def board_fits(name, n):
    cell = (BOARD_W - BOARD_HUB - n * BOARD_GAP) / n
    return text_width(name, BOARD_MIN, BOARD_MIN * BOARD_TRACK) <= cell - 16


# ── attention resets (user, 2026-12-03) ─────────────────────────────────────────────────────────────────────────────
def attention_moments(r):
    """Seconds at which the picture resets attention: every camera move the studio makes (push-in before a fail, the impact,
    the pan, the pull-back), every time jump / weather shift, the false peak, the finale push-in, the finish, the prompt and
    each attention-reset push-in + pull-back (spec.ts cameraKeys)."""
    k = lambda n: KEYS[n] / TICK
    m = []
    for _, t in beats(r):  # every fail and every slip (v3); the late beat gets no pan (spec.ts LATE)
        m += [t - k("pre"), t, t + k("hold")] + ([t + k("pan"), t + k("wide")] if t <= r["finish"] - LATE else [])
    m += [e["at"] for e in r.get("events", [])]
    if r.get("false_peak") is not None:
        m.append(r["false_peak"])
    m += [r[k] for k in ("tool_at", "overtake") if r.get(k) is not None]  # smart-vs-hard: the tool is built, SMART takes the lead
    fin = r["finish"]
    m += [fin - k("fin_pre"), fin, min(fin + k("fin_hold"), r["prompt_at"]), r["prompt_at"]]
    for s in r.get("resets", []):
        m += [s["at"], s["at"] + k("reset_in") + k("reset_hold")]
    return sorted(round(t, 3) for t in m if 0 <= t <= r["seconds"])


def beats(r):
    """(racer index, seconds) of every fail and every slip, in time order — the beats the camera covers (spec.ts beats)."""
    return sorted(((i, t) for i, x in enumerate(r["racers"]) for t in (x.get("out"), x.get("slip")) if t is not None), key=lambda b: b[1])


def attention_gap(r):
    pts = [0.0] + attention_moments(r) + [r["seconds"]]
    return max(b - a for a, b in zip(pts, pts[1:]))


def _reset_free(r, at, resets):
    """Can a reset (push-in, hold, pull-back: RESET_LEN s) start at `at` without touching a fail's camera move or the finale?"""
    k = lambda n: KEYS[n] / TICK
    if at < 0.5 or at + RESET_LEN > r["finish"] - k("fin_pre"):
        return False
    for _, t in beats(r):
        if not (at + RESET_LEN <= t - k("pre") or at >= t + k("wide")):
            return False
    return all(at >= s["at"] + RESET_LEN or at + RESET_LEN <= s["at"] for s in resets)


def plan_resets(r, lead, fixed=()):
    """The opening tease on the fake-out lead, then a push-in wherever the 40 % / 80 % marks or a > 4 s stretch has no reset
    (deterministic: no random draws, so a slot's cast and titles stay what the seed gave them)."""
    z = TEASE_Z_MOVING if r.get("layout") in MOVING else TEASE_Z
    resets = [{"at": TEASE_AT, "focus": lead, "z": z}]
    for fx in fixed:  # layout beats that need their own push-in (kept only where it is clear of the tease and every fail)
        if _reset_free(r, fx["at"], resets):
            resets.append({"z": z, **fx})
    def focus_after(at):  # the racer the next beat is about: the next to fail, else the winner
        nxt = [i for i, t in beats(r) if t > at]
        return nxt[0] if nxt else next(i for i, x in enumerate(r["racers"]) if x.get("winner"))
    def add_near(target, starts):
        for d in (0, -0.25, 0.25, -0.5, 0.5, -0.75, 0.75, -1.0, 1.0):
            for st in starts:
                at = round(st + d, 2)
                if _reset_free(r, at, resets):
                    resets.append({"at": at, "focus": focus_after(at), "z": z})
                    resets.sort(key=lambda s: s["at"])
                    return True
        return False
    hold = (KEYS["reset_in"] + KEYS["reset_hold"]) / TICK
    for mark in MARKS:
        t = mark * r["seconds"]
        r["resets"] = resets
        if not any(abs(a - t) <= MARK_TOL for a in attention_moments(r)):
            add_near(t, (t, t - hold))
    for _ in range(4):  # fill any stretch longer than RESET_GAP
        r["resets"] = resets
        pts = [0.0] + attention_moments(r) + [r["seconds"]]
        gaps = [(b - a, a, b) for a, b in zip(pts, pts[1:]) if b - a > RESET_GAP]
        if not gaps or not add_near((gaps[0][1] + gaps[0][2]) / 2, ((gaps[0][1] + gaps[0][2]) / 2 - 0.7,)):
            break
    r["resets"] = resets
    return resets


def seo(layout, names, rnd):
    if names.get("PACK"):  # Experiment A: the approved title + pinned comment (the hook sentence and CTA as usual)
        pk, fmt = names["PACK"], {k: title_case(v) for k, v in names.items() if isinstance(v, str)}
        return pk["title"], HOOKS[layout].format(**fmt), rnd.choice(CTAS), pk["pin"]
    fmt = {k: (title_case(v) if isinstance(v, str) else v) for k, v in names.items()}
    fmt["haz"] = str(names.get("HAZ", "wave")).lower()
    fmt["ore"] = str(names.get("ORE", "diamonds")).lower()
    fmt["tool"] = names.get("tool", "")  # smart-vs-hard: lower case inside the hook sentence
    titles = [t.format(**fmt) for t in (LEVER_TITLES[names["TASK"]] + TITLES[layout][2:] if layout == LEVER else TITLES[layout])]
    fitting = [t for t in titles if len(t) + len(" #shorts") < 65]
    title = rnd.choice(fitting[:2] or fitting or [titles[-1]])
    hook = (LEVER_HOOKS[names["TASK"]] if layout == LEVER else HOOKS[layout]).format(**fmt)
    return title, hook, rnd.choice(CTAS), rnd.choice(PINS)


# ── checks (the race part of the compliance gate) ────────────────────────────────────────────────────────────────────
def check(video, used, safety, mode="fresh"):
    """Returns {rule: [failures]} for a race video. `used` = history entries before this video; `safety(text)` → list.
    `mode` (VARIETY_MODES): fresh = a cast + variant never used before; rotate = not used in the last REPEAT_WINDOW videos
    (only once the fresh ones run out); reuse = any cast that passes every other rule (the last resort, never a dead stop)."""
    r, f = video["race"], {k: [] for k in ("structure", "inauthentic_content", "advertiser_friendly", "safe_zone_text_fit", "honest_metadata")}
    lay = r.get("layout")
    if lay not in LAYOUTS:
        f["structure"].append(f"unknown layout {lay}")
        return f
    # v3: multi-lane races are capped at 4 lanes (x 100–880)
    need = {"barbell-elimination": (4, 4), "pullup-bar-endurance": (3, 3), "rope-climb-race": (4, 4), "mountain-climb-race": (4, 4), "escape-chase": (4, 4), LEVER: (2, 2),
            MINE: (4, 4), HATERS: (4, 4)}[lay]
    racers = r.get("racers", [])
    if not need[0] <= len(racers) <= need[1]:
        f["structure"].append(f"{lay} needs {need[0]}–{need[1]} racers (got {len(racers)})")
    if sum(1 for x in racers if x.get("winner")) != 1:
        f["structure"].append("exactly one winner")
    outs = sorted(x["out"] for x in racers if x.get("out") is not None)
    if any(b - a < 4.0 for a, b in zip(outs, outs[1:])):
        f["structure"].append(f"eliminations must be ≥ 4 s apart so each close-up lands cleanly ({outs})")
    bts = [t for _, t in beats(r)]
    if any(b - a < 2.8 for a, b in zip(bts, bts[1:])):
        f["structure"].append(f"fails / slips must be ≥ 2.8 s apart ({bts})")
    if lay in ACTIVE:  # v3 beats (user, 2026-12-07)
        early = sorted(bts + [r[k] for k in ("tool_at", "false_peak") if r.get(k) is not None])
        if not any(FIRST_TWIST[0] <= t <= FIRST_TWIST[1] for t in early):
            f["structure"].append(f"no twist inside {FIRST_TWIST[0]:.0f}–{FIRST_TWIST[1]:.0f} s (leader slips, tool breaks or the contraption kicks in)")
        decisive = [r["overtake"]] if r.get("overtake") is not None else [t for t in outs if t > r["finish"] - LATE]
        if not any(DECISIVE[0] <= r["finish"] - t <= DECISIVE[1] for t in decisive):
            f["structure"].append(f"the decisive overtake / late quit must land {DECISIVE[0]}–{DECISIVE[1]} s before the finish ({decisive})")
        if [t for t in outs if t > r["finish"] - LATE][1:]:
            f["structure"].append("at most one late fail")
        if abs(r["prompt_at"] - r["finish"] - CELEBRATE) > 0.011:
            f["structure"].append(f"the winner celebrates {CELEBRATE} s before the overlay (finish {r['finish']}, overlay {r['prompt_at']})")
        st = r.get("stamp", "")
        if not 2 <= len(st.split()) <= 3 or not card_lines(st, 64, CARD_W - 44, 1):
            f["structure"].append(f"punchline stamp “{st}” must be 2–3 words on one line at 64 px")
        if lay in MYSTERY and not any(x.get("winner") and x.get("mystery") and x["name"] == "???" for x in racers):
            f["structure"].append(f"{lay} needs the ??? mystery winner")
    elif outs and (outs[0] < 2.0 or outs[-1] + 3.1 > r["finish"]):
        f["structure"].append("first fail after 2 s, last fail ≥ 3.1 s before the finish (camera: fail → pan → wide → winner)")
    if not (r["finish"] < r["prompt_at"] < r["seconds"]):
        f["structure"].append("finish < debate prompt < end")
    if not SECONDS[0] <= r["seconds"] <= SECONDS[1]:
        f["structure"].append(f"runtime {r['seconds']} s outside {SECONDS[0]:.0f}–{SECONDS[1]:.0f} s")
    if r["seconds"] - r["prompt_at"] > 1.0 + 1e-9:  # tight loop: the prompt lands, then the video cuts back to frame 0
        f["structure"].append(f"the end prompt holds {r['seconds'] - r['prompt_at']:.1f} s (max 1.0 s)")
    # underdog twist: the winner starts last while the others flash "TOO SLOW" in the first seconds
    if lay in UNDERDOG and (r.get("twist") != "underdog" or not any(b["text"] == TAUNT and b["at"] <= 2.5 for x in racers if not x.get("winner") for b in x.get("bubbles", []))):
        f["structure"].append("no underdog twist (the winner starts last while the others flash TOO SLOW)")
    if lay == LEVER:  # v3: tool → HARD slips → SMART's tool slips → SMART overtakes late → SMART finishes; HARD never quits
        hard = next((x for x in racers if x.get("role") == "surge"), None)
        smart = next((x for x in racers if x.get("winner")), None)
        if r.get("task") not in LEVER_TASKS or (r.get("load") not in LEVER_LOADS if r.get("task") in LEVER_KG else r.get("load") is not None):
            f["structure"].append(f"smart-vs-hard needs a known task + load ({r.get('task')}, {r.get('load')})")
        if not (hard and smart and hard is not smart):
            f["structure"].append("smart-vs-hard needs one HARD (surge) and one SMART (winner)")
        elif not (1.0 <= r.get("tool_at", 0) < hard.get("slip", 0) < smart.get("slip", 0) < r.get("overtake", 0) < r["finish"]) or hard.get("out") is not None:
            f["structure"].append("smart-vs-hard beats: tool → HARD slips → SMART's tool slips → SMART overtakes → finish (HARD never drops out)")
        elif not any(b["text"] == LEVER_MOCK and b["at"] <= LEVER_MOCK_BY for b in hard.get("bubbles", [])):
            f["structure"].append(f"HARD must mock the builder (“{LEVER_MOCK}”) by {LEVER_MOCK_BY} s")
        if r["end_prompt"] not in PROMPTS[LEVER]:
            f["structure"].append(f"smart-vs-hard ends on one of {PROMPTS[LEVER]}")
    if video.get("voice") != "none":
        f["structure"].append("race videos have no voiceover (voice: none)")
    # plot-twist pacing (user, 2026-12-03): a twist (fail, time jump, false peak, finish, prompt) at least every 6 s
    twists = sorted([t for _, t in beats(r)] + [e["at"] for e in r.get("events", [])] + [r["finish"], r["prompt_at"]]
                    + ([r["false_peak"]] if r.get("false_peak") else []) + [r[k] for k in ("tool_at", "overtake") if r.get(k) is not None])
    gap = max(b - a for a, b in zip([0.0] + twists, twists))
    if gap > TWIST_GAP + 1e-9:
        f["structure"].append(f"{gap:.1f} s without a twist (max {TWIST_GAP:.0f} s)")
    # pattern resets (user, 2026-12-03): one at least every 4 s, one around 40 % and one around 80 % of the runtime
    agap = attention_gap(r)
    if agap > RESET_GAP + 1e-9:
        f["structure"].append(f"{agap:.1f} s without an attention reset (max {RESET_GAP:.0f} s)")
    moments = attention_moments(r)
    for mark in MARKS:
        if not any(abs(a - mark * r["seconds"]) <= MARK_TOL for a in moments):
            f["structure"].append(f"no attention reset around {mark:.0%} of the runtime")
    resets = r.get("resets", [])
    if not resets or resets[0]["at"] > 2.0:
        f["structure"].append("no opening push-in on the fake-out lead in the first 2 s")
    for k, st in enumerate(resets):
        if not 0 <= st.get("focus", -1) < len(racers) or not _reset_free(r, st["at"], resets[:k] + resets[k + 1:]):
            f["structure"].append(f"reset at {st['at']} s collides with a fail / the finale or has no racer")
    # fake-out: never a smooth leader-wins race — someone surges / burns out / false-peaks early, or the mystery ??? wins
    if not any(x.get("role") in ("surge", "burnout", "falsepeak", "rival", "hater") for x in racers) and not any(x.get("mystery") and x.get("winner") for x in racers):
        f["structure"].append("no fake-out (an early leader who surges then crashes, or a ??? winner)")
    # variety (inauthentic / repetitious content)
    races = [h for h in used if h.get("format") == "race"]
    key = cast_key(lay, [x["name"] for x in racers], variant_of(r))
    if mode not in VARIETY_MODES:
        f["inauthentic_content"].append(f"unknown variety mode {mode}")
    elif cast_used(key, variety_casts(races, mode)):
        f["inauthentic_content"].append(f"cast {key} was already used" + (f" in the last {REPEAT_WINDOW} videos" if mode == "rotate" else ""))
    if races and races[-1].get("layout") == lay:
        f["inauthentic_content"].append(f"layout {lay} repeats the previous video")
    w = next((x["name"] for x in racers if x.get("winner")), None)
    if mode != "reuse" and w and w != "???" and w in [h.get("winner") for h in races[-WINNER_WINDOW:]]:
        f["inauthentic_content"].append(f"winner {w} headlined within the last {WINNER_WINDOW} videos")
    # advertiser-friendly
    txt = " ".join([r["header"], r["end_prompt"], video.get("seo_title", ""), video.get("hook", ""), video.get("pinned_comment", "")]
                   + [x["name"] for x in racers] + [x.get("callout", "") for x in racers] + [b["text"] for x in racers for b in x.get("bubbles", [])])
    f["advertiser_friendly"] += safety(txt)
    # mobile readability (user, 2026-12-03): every HUD card is 2–4 words in ≤ 2 lines, set with the 0.28 em word gap inside the
    # 800 px column at the HUD's sizes (zones.ts): Zone A = the live line (one line ≥ 56 px) over the bet (one line ≥ 36 px),
    # later the prompt (one line ≥ 60 px); Zone C = the callouts (2–3 words, ≤ 2 lines ≥ 60 px) and the DAYS LATER cards
    words = lambda t: len(t.split())
    if not 2 <= words(r["header"]) <= 4 or not card_lines(r["header"], 36, lines=1):
        f["safe_zone_text_fit"].append(f"bet header “{r['header']}” must be 2–4 words on one line")
    if not 2 <= words(r["end_prompt"]) <= 4 or not card_lines(r["end_prompt"], 60, lines=1):
        f["safe_zone_text_fit"].append(f"end prompt “{r['end_prompt']}” must be 2–4 words on one line at 60 px")
    if lay in MOVING:  # the live leader line: "EGO LEADS" → "DISCIPLINE WINS" / "GRIT ESCAPES" (the stairs: "STEP 9" → "GRIT WINS")
        done = "ESCAPES" if lay == "escape-chase" else "WINS"
        for x in racers:
            leads = [f"{x['name']} LEADS"] if x.get("role") not in ("rookie", "hater") else []
            for line in leads + ([f"{x['name']} {done}"] if x.get("winner") else []) + (["STEP 12"] if lay == HATERS and x.get("winner") else []):
                if not card_lines(line, 56, lines=1):
                    f["safe_zone_text_fit"].append(f"live line “{line}” is not one line at 56 px")
    for e in r.get("events", []):
        if not 2 <= words(e["card"]) <= 4 or not card_lines(e["card"], 56, lines=1):
            f["safe_zone_text_fit"].append(f"time-jump card “{e['card']}” must be 2–4 words on one line")
    shown = sorted([(t + 2 / TICK, t + 42 / TICK) for x in racers for t in [x.get("out", x.get("slip"))] if x.get("callout") and t is not None]
                   + [(e["at"], e["at"] + 38 / TICK) for e in r.get("events", [])])
    if any(b0 < a1 for (a0, a1), (b0, b1) in zip(shown, shown[1:])):
        f["safe_zone_text_fit"].append("Zone C: a callout and a DAYS LATER card would overlap")
    if lay not in MOVING:  # stationary: the Zone A scoreboard — the bet as its title (one line ≥ 30 px), names in the cells ≥ 16 px
        if not card_lines(r["header"], 30, CARD_W - 24, 1):
            f["safe_zone_text_fit"].append(f"scoreboard title “{r['header']}” is not one line")
        for x in racers:
            if not board_fits(x["name"], len(racers)):
                f["safe_zone_text_fit"].append(f"name {x['name']} does not fit its scoreboard cell at {BOARD_MIN} px")
    for x in racers:
        if len(x["name"]) > 13:
            f["safe_zone_text_fit"].append(f"name {x['name']} too long for its tag (≤ 13)")
        if x.get("callout") and (not 2 <= words(x["callout"]) <= 3 or not card_lines(x["callout"], 60)):
            f["safe_zone_text_fit"].append(f"callout “{x['callout']}” must be 2–3 words that fit")
        for b in x.get("bubbles", []):
            if len(b["text"].split()) > 3 or text_width(b["text"], 30, 0.5) > 360:
                f["safe_zone_text_fit"].append(f"bubble “{b['text']}” must be ≤ 3 short words")
    return f


# ── standalone stories (Codex's scenes; rotation wiring = Claude Code) ────────────────────────────────────────────────
# underdog-comeback / rising-flood-chamber (src/templates/stories, PR #27 + #29 variants). Every slot casts a fresh variant:
# underdog = setting × palette × hero + 2 mockers; flood = medium × mechanism × palette × panic / rage / doubt / calm names.
# key = "<story>:<names>|<variant>", the same fresh → rotate → reuse variety as the races. At most one story every
# STORY_GAP videos (≈ 1 in 4), so the race mix keeps most slots; the two stories alternate (least-recently-used).
STORIES = ("underdog-comeback", "rising-flood-chamber")
STORY_SHORT = {"underdog-comeback": "underdog", "rising-flood-chamber": "flood"}
STORY_GAP = 3  # a story only when none is in the last 3 videos
# HELD (Gemini Studio decision in the daily brief, Dec 8 2026: "Not Selected on Day 1" 17.74 % stayed, "The Walls Keep
# Closing"): both stories are PAUSED: never picked by the rotation, still renderable with --layout. Lift a hold only when
# the brief logs it lifted.
STORIES_PAUSED = ("underdog-comeback", "rising-flood-chamber")
STORY_SECONDS = 19.3  # story.ts STORY_SECONDS
# story.ts StoryOptions.music only knows race-track-5/6, which the owner retired for new builds (Dec 11, 11:18 PM PKT). Until
# a story accepts a phonk-heavy track, no new story can be built (fail closed, Codex QA on PR #71); both stories are held anyway.
RETIRED_STORY_TRACKS = ("race-track-5.mp3", "race-track-6.mp3")
STORY_TRACKS = ()
SETTINGS = {"observatory": ("observatory", "beacon"), "radio-station": ("radio station", "signal"), "greenhouse": ("greenhouse", "pump")}
CAREER = {"observatory": ("CREW LEAD", "BEACON OFFLINE"), "radio-station": ("RADIO LEAD", "SIGNAL LOST"), "greenhouse": ("GROWTH LEAD", "PUMP OFFLINE")}
MEDIA = {"water": "WATER KEEPS RISING", "sand": "SAND KEEPS RISING", "closing-walls": "WALLS KEEP CLOSING"}
MECHANISMS = ("valve", "hatch", "ladder")
STORY_PALETTES = ("ice", "mint", "sunset")
STORY_TITLES = {
    "underdog-comeback": ["{H} vs {A}: Who Leads by Day 365?", "Not Selected on Day 1. Who Leads by Day 365?"],
    "rising-flood-chamber": ["{M}: Who Keeps Calm?", "{P} vs {C}: Who Keeps Calm?"]}
STORY_TEXT = {  # every fixed line the scene can show (checked for fit + advertiser safety)
    "underdog-comeback": ["WHO WOULD YOU CHOOSE?", "NOT SELECTED", "STILL PRACTICING", "STILL SCROLLING", "STILL SITTING", "NO AUDIENCE",
                          "GET BACK UP", "THEY NEED HELP", "STILL SHOWED UP.", "WHO WOULD YOU BE?"],
    "rising-flood-chamber": ["WHO KEEPS CALM?", "PANIC LOSES TIME", "HANDLE SNAPS", "GRIP SLIPS", "DRAIN OPENS", "PRESS RELEASES",
                             "EVERYONE IS SAFE", "EXIT UNLOCKED", "CALM MAKES ROOM.", "WHO WOULD YOU BE?"]}
NAME_OK = re.compile(r"^[A-Z][A-Z ]{0,12}$")  # story.ts storyOptions actor-name rule


def _pool(*kinds):
    return sorted({n for k in kinds for n in TRAITS[k] if NAME_OK.match(n)})


def stories_due(races):
    """The stories that may take the next slot, least-recently-used first: none if a story is in the last STORY_GAP videos.
    A held story (STORIES_PAUSED) is never due."""
    if any(h.get("layout") in STORIES for h in races[-STORY_GAP:]):
        return []
    last = lambda s: max((i for i, h in enumerate(races) if h.get("layout") == s), default=-1)
    return sorted((s for s in STORIES if s not in STORIES_PAUSED), key=lambda s: (last(s), STORIES.index(s)))


def build_story(story, slot, races, tracks, rnd, used_keys, recent):
    """(video, history-entry fields) for a fresh story variant, or None. `used_keys` = keys to avoid (variety mode);
    `recent` = winner names in the cooldown window."""
    pool = [t for t in tracks if t in STORY_TRACKS and t not in RETIRED_TRACKS]
    if not pool:
        return None  # no eligible new-pool story track: fail closed, never the old STORY_TRACKS fallback
    music = pick_track(races, pool)
    last_var = [h["key"].split("|")[1] for h in races if h.get("layout") == story and "|" in h.get("key", "")][-2:]
    for _ in range(200):
        pal = rnd.choice(STORY_PALETTES)
        if story == "underdog-comeback":
            setting = rnd.choice(list(SETTINGS))
            hero = rnd.choice([n for n in _pool("winner") if n not in recent] or _pool("winner"))
            a, b = rnd.sample([n for n in _pool("loser", "surge") if n != hero], 2)
            cast = [("hero", hero), ("mockerA", a), ("mockerB", b)]
            opts, variant, winner = {"setting": setting, "palette": pal}, f"{setting}-{pal}", hero
            place, thing = SETTINGS[setting]
            fmt = {"H": title_case(hero), "A": title_case(a)}
            hook = f"Not picked for the {place} crew on day 1, {title_case(hero)} kept practising for 365 days, then fixed the {thing} when the crew needed help."
            lines = [*CAREER[setting], f"{hero} WINS"]
        else:
            medium, mech = rnd.choice(list(MEDIA)), rnd.choice(MECHANISMS)
            calm = rnd.choice([n for n in _pool("winner") if n not in recent] or _pool("winner"))
            panic, rage, doubt = rnd.sample([n for n in _pool("loser", "burnout", "surge") if n != calm], 3)
            cast = [("panic", panic), ("rage", rage), ("doubt", doubt), ("calm", calm)]
            opts, variant, winner = {"medium": medium, "mechanism": mech, "palette": pal}, f"{medium}-{mech}-{pal}", calm
            what = {"water": "a flooding room", "sand": "a room filling with sand", "closing-walls": "a room whose walls are closing in"}[medium]
            fmt = {"M": MEDIA[medium].title().replace("Keeps", "Keeps").replace("Walls", "The Walls"), "P": title_case(panic), "C": title_case(calm)}
            hook = f"{title_case(panic)}, {title_case(rage)}, {title_case(doubt)} and {title_case(calm)} are trapped in {what}. A handle snaps, and only the calm one finds the way out."
            lines = [MEDIA[medium]]
        names = [n for _, n in cast]
        key = cast_key(story, names, variant)
        if cast_used(key, used_keys) or variant in last_var:
            continue
        titles = [t.format(**fmt) for t in STORY_TITLES[story]]
        title = rnd.choice([t for t in titles if len(t) + len(" #shorts") < 65] or titles[-1:])
        vid = f"{STORY_SHORT[story]}-{slug('-'.join(names[:3]))}-{slot}"
        story_opts = {**opts, "cast": [{"role": r, "name": n} for r, n in cast], "music": music}
        video = {"id": vid, "template": story, "format": "race", "voice": "none", "slot": slot, "story": story_opts,
                 "title": STORY_TEXT[story][0], "seo_title": title, "hook": hook, "cta": rnd.choice(CTAS), "pinned_comment": rnd.choice(PINS),
                 "scenes": [], "caption": hook, "hashtags": RACE_HASHTAGS.split(), "seconds": STORY_SECONDS, "story_lines": lines}
        entry = {"key": key, "format": "race", "layout": story, "racers": names, "winner": winner, "music": music}
        return video, entry
    return None


def check_story(video, used, safety, mode="fresh"):
    """The race gate's rules for a story slot: structure, variety (same fresh / rotate / reuse windows as the races + the
    story gap), advertiser-friendly text and the HUD fit of every line the scene shows."""
    f = {k: [] for k in ("structure", "inauthentic_content", "advertiser_friendly", "safe_zone_text_fit", "honest_metadata")}
    story, o = video.get("template"), video.get("story", {})
    if story not in STORIES:
        return {**f, "structure": [f"unknown story {story}"]}
    if video.get("voice") != "none":
        f["structure"].append("stories have no voiceover (voice: none)")
    if not SECONDS[0] <= video.get("seconds", 0) <= SECONDS[1]:
        f["structure"].append(f"runtime {video.get('seconds')} s outside {SECONDS[0]:.0f}–{SECONDS[1]:.0f} s")
    if o.get("music") not in STORY_TRACKS:
        f["structure"].append(f"story music must be one of {STORY_TRACKS}")
    roles = [a["role"] for a in o.get("cast", [])]
    need = ["hero", "mockerA", "mockerB"] if story == "underdog-comeback" else ["panic", "rage", "doubt", "calm"]
    if roles != need or not all(NAME_OK.match(a["name"]) for a in o["cast"]) or len({a["name"] for a in o["cast"]}) != len(need):
        f["structure"].append(f"{story} cast must be {need} with distinct names matching story.ts")
    if (o.get("palette") not in STORY_PALETTES or (story == "underdog-comeback" and o.get("setting") not in SETTINGS)
            or (story == "rising-flood-chamber" and (o.get("medium") not in MEDIA or o.get("mechanism") not in MECHANISMS))):
        f["structure"].append("unsupported story variant (story.ts would throw)")
    races = [h for h in used if h.get("format") == "race"]
    names = [a["name"] for a in o.get("cast", [])]
    variant = "-".join(str(o.get(k)) for k in (("setting", "palette") if story == "underdog-comeback" else ("medium", "mechanism", "palette")))
    if mode not in VARIETY_MODES:
        f["inauthentic_content"].append(f"unknown variety mode {mode}")
    elif cast_used(cast_key(story, names, variant), variety_casts(races, mode)):
        f["inauthentic_content"].append(f"story cast {names} | {variant} already used")
    if any(h.get("layout") in STORIES for h in races[-STORY_GAP:]):
        f["inauthentic_content"].append(f"a story aired in the last {STORY_GAP} videos")
    win = (o.get("cast") or [{}])[0 if story == "underdog-comeback" else -1].get("name")
    if mode != "reuse" and win in [h.get("winner") for h in races[-WINNER_WINDOW:]]:
        f["inauthentic_content"].append(f"winner {win} headlined within the last {WINNER_WINDOW} videos")
    text = STORY_TEXT[story] + video.get("story_lines", [])
    f["advertiser_friendly"] += safety(" ".join([video["seo_title"], video["hook"], video["pinned_comment"], *names, *text]))
    for line in text:
        if not 2 <= len(line.split()) <= 4 or not card_lines(line, 36, lines=1):
            f["safe_zone_text_fit"].append(f"scene line “{line}” must be 2–4 words on one line")
    return f
