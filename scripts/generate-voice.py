"""Voiceover generator → public/voiceovers/<id>-s<n>.mp3 + public/voiceovers/manifest.json (exact durations + word timings).

Narration is ElevenLabs only and should sound like a real person on a studio mic, not recognizable AI TTS. A missing
ELEVENLABS_API_KEY or any ElevenLabs error stops the run with a clear message: NO silent fallback to flat edge-tts voices.

  ELEVENLABS_API_KEY        required for every line that has to be (re)voiced
  ELEVENLABS_VOICE_ID       default George JBFqnCBsd6RMkjVDRZzb — premade "Warm, Captivating Storyteller" (works on every
                            ElevenLabs plan; Voice Library narrators need a paid plan for API use)
  ELEVENLABS_MODEL_ID       default eleven_v3; falls back to eleven_multilingual_v2 automatically when the account or
                            voice can't use v3 (stability is snapped to a v3 preset only if the API demands it)
  ALLOW_EDGE_TTS_FALLBACK   "true" = allow the free edge-tts voice on purpose (local tests, emergencies) — loud warning
Voice settings: stability 0.30, similarity_boost 0.75, style 0.45, use_speaker_boost — breath variation, inflection,
emotional weight. Studio-mic finish on every clip (scripts/voice_align.py): level-matched, 80 Hz high-pass, +2 dB warmth at
180 Hz, light 2:1 compression, −1 dBFS limiter. Only leading / trailing dead air longer than 150 ms is trimmed; every
breath and "..." beat pause inside a line is kept.
Per video "voice": "eleven" (all daily videos) · "ava" / "emma" / "christopher" / "andrew" (edge-tts, only with
ALLOW_EDGE_TTS_FALLBACK=true) · "none". Unchanged lines are reused (cached by text + voice + model + settings).
"""
import argparse, asyncio, base64, hashlib, json, os, re, shutil, subprocess, sys, tempfile, time, urllib.error, urllib.request

from mutagen.mp3 import MP3

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice_align import DEAD_AIR, STUDIO_VERSION, require_studio_filters, speech_gain, studio_chain, trim_and_time  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "voiceovers"); MANIFEST = os.path.join(OUT, "manifest.json")
API = "https://api.elevenlabs.io/v1"
ELEVEN_DEFAULT = "JBFqnCBsd6RMkjVDRZzb"  # George — warm, captivating storyteller (premade, not one of the overused faceless-channel voices)
ELEVEN_MODEL = "eleven_v3"
FALLBACK_MODEL = "eleven_multilingual_v2"  # used automatically when the account / voice can't run eleven_v3
ELEVEN_SETTINGS = {"stability": 0.30, "similarity_boost": 0.75, "style": 0.45, "use_speaker_boost": True}
KNOWN_VOICES = {ELEVEN_DEFAULT: "George - Warm, Captivating Storyteller", "pqHfZKP75CvOlQylNhV4": "Bill - Wise, Mature, Balanced",
                "nPczCjzI2devNBz1zQrb": "Brian", "pNInz6obpgDQGcFmaJgB": "Adam"}
EDGE = {"ava": ("en-US-AvaNeural", "-10%", "-2Hz"), "emma": ("en-US-EmmaNeural", "-10%", "-2Hz"),
        "christopher": ("en-US-ChristopherNeural", "-4%", "-3Hz"), "andrew": ("en-US-AndrewNeural", "-8%", "-2Hz")}
BREATH = 0.5; LEAD = {"unsent-note": 0.6}; TARGET = (11.0, 15.0)
CTA_TAIL = 1.0  # extra seconds after the last line for the cliffhanger end card (must match src/timing.ts via manifest)
VIRAL = ("day-1-to-100", "side-by-side-stack", "timeline-evolution", "dark-psych-breakdown")
norm = lambda w: re.sub(r"[^a-z0-9']", "", w.lower().replace("’", "'"))
ffmpeg = lambda: ["ffmpeg"] if shutil.which("ffmpeg") else ["npx", "remotion", "ffmpeg"]
GHA = bool(os.environ.get("GITHUB_ACTIONS"))


class VoiceError(RuntimeError):
    pass


class ModelUnavailable(VoiceError):
    """The requested model can't be used with this account / voice — retry the whole video on FALLBACK_MODEL."""


def edge_allowed():
    return os.environ.get("ALLOW_EDGE_TTS_FALLBACK", "").strip().lower() in ("1", "true", "yes")


def fail(msg):
    if GHA:
        print(f"::error title=Voiceover::{msg}")
    sys.exit(f"✗ VOICEOVER STOPPED: {msg}")


def warn(msg):
    if GHA:
        print(f"::warning title=Voiceover::{msg}")
    print(f"⚠ {msg}")


def notice(msg):
    if GHA:
        print(f"::notice title=Voiceover::{msg}")
    print(msg)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as fh:
            fh.write(f"**Voiceover:** {msg}\n\n")


# ── ElevenLabs ────────────────────────────────────────────────────────────────────────────────────────────────────────
def eleven_settings(model):
    return dict(ELEVEN_SETTINGS)


def payload(text, model, settings):
    return {"text": text, "model_id": model, "voice_settings": settings}


def _request(path, key, body=None, method="GET", timeout=120, raw=False):
    """Returns (status, parsed json | bytes). Never prints or returns the key."""
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body is not None else None, method=method,
                                 headers={"xi-api-key": key, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            data = r.read()
            return r.status, (data if raw else json.loads(data or b"{}"))
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read() or b"{}")
        except ValueError:
            return e.code, {}
    except (urllib.error.URLError, TimeoutError) as e:
        return 0, {"detail": {"message": f"network error: {getattr(e, 'reason', e)}"}}


def api_message(d):
    det = d.get("detail") if isinstance(d, dict) else None
    if isinstance(det, dict):
        return str(det.get("message") or det.get("status") or det)[:240]
    if isinstance(det, list):
        return "; ".join(str(x.get("msg", x)) if isinstance(x, dict) else str(x) for x in det)[:240]
    return str(det or d or "no details")[:240]


def describe(voice_id, model, key):
    """Voice name + model name for the log. Fails on a bad key / unknown voice / unavailable model."""
    code, d = _request(f"/voices/{voice_id}", key, timeout=30)
    msg = api_message(d) if code != 200 else ""
    if code == 200:
        name = d.get("name") or voice_id
    elif code in (401, 403) and "permission" in msg.lower():
        name = KNOWN_VOICES.get(voice_id, voice_id)  # key without voices_read — the TTS call still validates the voice
    elif code == 401:
        raise VoiceError(f"ElevenLabs rejected ELEVENLABS_API_KEY (HTTP 401: {msg})")
    elif code in (400, 404):
        raise VoiceError(f"voice {voice_id} is not available to this ElevenLabs account (HTTP {code}: {msg}). "
                         "Use a voice from My Voices or a premade voice in ELEVENLABS_VOICE_ID.")
    else:
        raise VoiceError(f"could not reach ElevenLabs (HTTP {code}: {msg})")
    code, d = _request("/models", key, timeout=30)
    if code == 200 and isinstance(d, list):
        m = next((x for x in d if x.get("model_id") == model and x.get("can_do_text_to_speech", True)), None)
        if m is None and model != FALLBACK_MODEL:
            warn(f"{model} is not available to this ElevenLabs account — using {FALLBACK_MODEL}")
            model = FALLBACK_MODEL
            m = next((x for x in d if x.get("model_id") == model), None)
        if m is None:
            raise VoiceError(f"model {model} is not available to this ElevenLabs account")
        return name, model, m.get("name") or model
    return name, model, model


def eleven_synth(text, voice_id, model, path, key):
    """Writes the raw mp3 to path; returns (words with timings | None, settings actually used)."""
    settings = eleven_settings(model)
    endpoint = f"/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128"
    timestamps = True
    for attempt in range(6):
        code, d = _request(endpoint, key, payload(text, model, settings), "POST", raw=not timestamps)
        if code == 200:
            break
        msg = api_message(d if isinstance(d, dict) else {})
        if code in (0, 429, 500, 502, 503, 504) and attempt < 3:
            time.sleep(4 * (attempt + 1))
            continue
        if code in (400, 422) and "stabil" in msg.lower() and settings["stability"] not in (0.0, 0.5, 1.0):
            snapped = min((0.0, 0.5, 1.0), key=lambda s: abs(s - settings["stability"]))
            warn(f"{model} only accepts stability presets ({msg}); using {snapped} instead of {settings['stability']}")
            settings["stability"] = snapped
            continue
        if timestamps and code in (400, 404, 422) and "timestamp" in msg.lower():
            warn(f"{model} has no word timestamps ({msg}); timing the line from the audio instead")
            endpoint, timestamps = f"/text-to-speech/{voice_id}?output_format=mp3_44100_128", False
            continue
        if model != FALLBACK_MODEL and code in (400, 402, 403, 404, 422) and re.search(r"model|v3|not (?:supported|available)|upgrade|plan", msg, re.I):
            raise ModelUnavailable(f"{model} can't be used here (HTTP {code}: {msg})")
        raise VoiceError(f"ElevenLabs text-to-speech failed (HTTP {code}: {msg})")
    else:
        raise VoiceError("ElevenLabs text-to-speech kept failing after retries")
    if not timestamps:
        open(path, "wb").write(d)
        return None, settings
    open(path, "wb").write(base64.b64decode(d["audio_base64"]))
    al = d.get("alignment") or d.get("normalized_alignment") or {}
    chars, st, en = al.get("characters", []), al.get("character_start_times_seconds", []), al.get("character_end_times_seconds", [])
    words, cur, ws, we = [], "", None, None
    for c, a, b in zip(chars, st, en):
        if c.isspace():
            if cur:
                words.append((cur, ws, we)); cur = ""
            continue
        if not cur:
            ws = a
        cur += c; we = b
    if cur:
        words.append((cur, ws, we))
    return words, settings


# ── edge-tts (only when ALLOW_EDGE_TTS_FALLBACK=true) ─────────────────────────────────────────────────────────────────
async def edge_synth(text, voice, rate, pitch, path):
    import edge_tts
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    for attempt in range(4):
        try:
            c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary", proxy=proxy)
            words = []
            with open(path, "wb") as f:
                async for ch in c.stream():
                    if ch["type"] == "audio":
                        f.write(ch["data"])
                    elif ch["type"] == "WordBoundary":
                        words.append((ch["text"], ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7))
            return words
        except Exception as e:  # noqa: BLE001 — network hiccups
            print(f"  retry {attempt + 1}: {e}"); await asyncio.sleep(2 + attempt * 3)
    raise VoiceError(f"edge-tts failed: {text}")


# ── audio helpers ─────────────────────────────────────────────────────────────────────────────────────────────────────
def align(display, spoken, total):
    starts, j = [], 0
    for w in display:
        n = norm(w)
        if not n:
            starts.append(starts[-1] if starts else 0.0); continue
        hit = None
        for k in range(j, min(j + 4, len(spoken))):
            b = norm(spoken[k][0])
            if b and (b == n or n.startswith(b) or b.startswith(n)):
                hit = k; break
        if hit is None and j < len(spoken):
            hit = j
        if hit is None:
            starts.append(min(total, (starts[-1] if starts else 0) + 0.25)); continue
        starts.append(round(spoken[hit][1], 3)); j = hit + 1
    return starts


def cut_points(first_word, last_word, total, keep=DEAD_AIR):
    """Trim window: only leading / trailing silence longer than `keep` seconds is removed."""
    return max(0.0, first_word - keep), min(total, last_word + keep)


def trim(src, dst, t0, t1):
    """Cuts the clip to [t0 - 150 ms, t1 + 150 ms] and applies the studio-mic finish; returns the seconds removed."""
    require_studio_filters()
    total = MP3(src).info.length
    a, b = cut_points(t0, t1, total)
    subprocess.run(ffmpeg() + ["-loglevel", "error", "-y", "-i", src, "-ss", f"{a:.3f}", "-to", f"{b:.3f}",
                               "-af", studio_chain(speech_gain(src, t0, t1)), "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "160k", dst],
                   check=True, cwd=ROOT)
    return a


# ── main ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
async def voice_video(v, key_name, ctx, old):
    """Returns the manifest scenes for one video. key_name: 'eleven' or an edge voice key."""
    eleven = key_name == "eleven"
    settings_tag = (f"eleven|{ctx['voice']}|{ctx['model']}|{json.dumps(ELEVEN_SETTINGS, sort_keys=True)}|{STUDIO_VERSION}" if eleven
                    else "edge|" + "|".join(EDGE.get(key_name, EDGE["ava"])) + f"|{STUDIO_VERSION}")
    scenes = []
    for n, s in enumerate(v["scenes"], 1):
        text = s["text"]; h = hashlib.sha1(f"{settings_tag}|{text}".encode()).hexdigest()[:12]
        fname = f"{v['id']}-s{n}.mp3"; path = os.path.join(OUT, fname)
        prev = (old.get(v["id"], {}).get("scenes") or [])
        prev = prev[n - 1] if len(prev) >= n else None
        if prev and prev.get("hash") == h and os.path.exists(path):
            scenes.append(prev); continue
        # clips voiced with the ElevenLabs connector (scripts/import-voice.py) are kept while the text is unchanged
        if eleven and prev and str(prev.get("provider", "")).startswith("elevenlabs:connector") and prev.get("text") == text and os.path.exists(path):
            scenes.append(prev); continue
        with tempfile.TemporaryDirectory() as tmp:
            raw = os.path.join(tmp, "raw.mp3")
            if eleven:
                if not ctx["key"]:
                    raise VoiceError(f"{v['id']} line {n} needs a new voiceover but ELEVENLABS_API_KEY is not set")
                try:
                    words, used = eleven_synth(text, ctx["voice"], ctx["model"], raw, ctx["key"])
                except ModelUnavailable as e:  # re-voice the whole video on the fallback model so it never mixes models
                    warn(f"{e} — falling back to {FALLBACK_MODEL} for this run")
                    ctx["model"] = FALLBACK_MODEL
                    return await voice_video(v, key_name, ctx, old)
                provider = f"elevenlabs:{ctx['voice']}:{ctx['model']}"
            else:
                if not edge_allowed():
                    raise VoiceError(f"{v['id']} uses the edge-tts voice '{key_name}' — set ALLOW_EDGE_TTS_FALLBACK=true to allow it")
                voice, rate, pitch = EDGE.get(key_name, EDGE["ava"]); words = await edge_synth(text, voice, rate, pitch, raw)
                provider = f"edge:{key_name}"
            if words:
                cut = trim(raw, path, words[0][1], words[-1][2])
                dur = round(MP3(path).info.length, 3)
                starts = align(text.split(), [(w, max(0.0, a - cut)) for w, a, _ in words], dur)
            else:  # no timestamps (e.g. eleven_v3 without them): find speech in the audio, same 150 ms margins + studio finish
                dur, starts = trim_and_time(raw, path, text, pad_in=DEAD_AIR, pad_out=DEAD_AIR)
        scenes.append({"file": f"voiceovers/{fname}", "duration": dur, "words": starts, "hash": h, "text": text, "provider": provider,
                       **({"voice_name": ctx["voice_name"], "model": ctx["model"]} if eleven else {})})
        print(f"{v['id']} s{n}: {dur:.2f}s [{provider}] “{text}”")
    return scenes


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--voice", default=os.environ.get("VOICE"), help="override every video's voice")
    args = ap.parse_args(); os.makedirs(OUT, exist_ok=True)
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    ctx = {"key": key, "voice": os.environ.get("ELEVENLABS_VOICE_ID", "").strip() or ELEVEN_DEFAULT,
           "model": os.environ.get("ELEVENLABS_MODEL_ID", "").strip() or ELEVEN_MODEL}
    ctx["voice_name"] = KNOWN_VOICES.get(ctx["voice"], ctx["voice"])
    data = json.load(open(os.path.join(ROOT, "scripts.json"), encoding="utf-8"))
    old = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
    wants_eleven = any((args.voice or v.get("voice", "ava")) == "eleven" for v in data["videos"])
    if wants_eleven and key:
        try:
            ctx["voice_name"], ctx["model"], model_name = describe(ctx["voice"], ctx["model"], key)
        except VoiceError as e:
            if not edge_allowed():
                fail(str(e))
            warn(f"{e} — ALLOW_EDGE_TTS_FALLBACK=true, so the free edge-tts voice is used instead")
            ctx["key"] = ""; model_name = ctx["model"]
        if ctx["key"]:
            s = ELEVEN_SETTINGS
            notice(f"ElevenLabs narrator: {ctx['voice_name']} ({ctx['voice']}) · model: {ctx['model']} ({model_name}) · "
                   f"stability {s['stability']} · similarity {s['similarity_boost']} · style {s['style']} · speaker boost "
                   f"{'on' if s['use_speaker_boost'] else 'off'} · studio-mic finish (80 Hz HPF, +2 dB @ 180 Hz, 2:1 comp)")
    elif wants_eleven:
        print(f"ELEVENLABS_API_KEY not set — reusing existing ElevenLabs clips only (narrator {ctx['voice_name']}, {ctx['model']})")
    sfx = {k: os.path.exists(os.path.join(ROOT, "public", "sfx", f"{k}.mp3")) for k in ("soft-pop", "air-whoosh", "whoosh", "deep-hit", "sub-drop", "chime", "day100-drop", "tap", "scribble", "tick")}
    manifest = {"_meta": {"breath": BREATH, "lead": LEAD, "chime": sfx["chime"], "sfx": sfx, "ctaTail": CTA_TAIL}}
    for v in data["videos"]:
        key_name = args.voice or v.get("voice", "ava")
        if key_name == "none":
            continue
        try:
            scenes = await voice_video(v, key_name, ctx, old)
        except VoiceError as e:
            if key_name == "eleven" and edge_allowed():
                warn(f"{e} — ALLOW_EDGE_TTS_FALLBACK=true, so {v['id']} is voiced with the free edge-tts voice (christopher)")
                scenes = await voice_video(v, "christopher", ctx, old)
            elif key_name == "eleven" and not ctx["key"]:
                fail(f"{e}. Add the ELEVENLABS_API_KEY secret (GitHub → Settings → Secrets and variables → Actions), "
                     "or set ALLOW_EDGE_TTS_FALLBACK=true to render with the free edge-tts voice on purpose.")
            else:
                fail(str(e))
        lead = LEAD.get(v.get("template", "metaphor"), 0.0)
        holds = sum(float(sc.get("hold", 0)) for sc in v["scenes"])
        total = round(sum(lead + s["duration"] + BREATH for s in scenes) + holds + (CTA_TAIL if v.get("cliffhanger_cta") else 0), 2)
        manifest[v["id"]] = {"total": total, "scenes": scenes}
        viral = v.get("template") in VIRAL
        if viral:
            total = round(total + 1.5, 2)  # + blurred end card
        lo, hi = (15.0, 26.0) if viral else TARGET
        flag = "" if lo <= total <= hi else f"  ⚠ outside {lo:.0f}–{hi:.0f}s target"
        print(f"→ {v['id']}: {total}s total{flag}")
    keep = {s["file"].split("/")[-1] for k, m in manifest.items() if not k.startswith("_") for s in m["scenes"] if s}
    # paid ElevenLabs clips are never deleted: they move to the manifest's _archive so they can be reused later
    archive = old.get("_archive", {})
    for vid_old, m in old.items():
        if vid_old.startswith("_") or vid_old in manifest:
            continue
        paid = [s for s in (m.get("scenes") or []) if s and str(s.get("provider", "")).startswith("elevenlabs")]
        if paid:
            archive[vid_old] = m
    for m in archive.values():
        keep |= {s["file"].split("/")[-1] for s in m.get("scenes", []) if s}
    if archive:
        manifest["_archive"] = archive
    for f in os.listdir(OUT):
        if f.endswith(".mp3") and f not in keep:
            os.remove(os.path.join(OUT, f))
    json.dump(manifest, open(MANIFEST, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print("wrote public/voiceovers/manifest.json")


if __name__ == "__main__":
    asyncio.run(main())
