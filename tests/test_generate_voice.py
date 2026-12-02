"""Voiceover rules: ElevenLabs is required (no silent edge-tts fallback), natural-narrator settings, 150 ms dead-air trim.
Run: python3 -m unittest discover -s tests -v
"""
import asyncio
import base64
import hashlib
import importlib.util
import os
import subprocess
import sys
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("voice", ROOT / "scripts" / "generate-voice.py")
voice = importlib.util.module_from_spec(spec)
spec.loader.exec_module(voice)
VIDEO = {"id": "unit-test-video", "voice": "eleven", "scenes": [{"text": "A brand new line that has never been voiced."}]}


class VoiceTests(unittest.TestCase):
    def test_humanized_defaults(self):
        self.assertEqual(voice.ELEVEN_SETTINGS, {"stability": 0.30, "similarity_boost": 0.75, "style": 0.45, "use_speaker_boost": True})
        self.assertEqual(voice.ELEVEN_MODEL, "eleven_v3")
        self.assertEqual(voice.FALLBACK_MODEL, "eleven_multilingual_v2")
        self.assertNotIn(voice.ELEVEN_DEFAULT, ("pNInz6obpgDQGcFmaJgB", "nPczCjzI2devNBz1zQrb"))  # not Adam / Brian

    def test_new_line_without_key_raises(self):
        ctx = {"key": "", "voice": voice.ELEVEN_DEFAULT, "model": voice.ELEVEN_MODEL, "voice_name": "George"}
        with self.assertRaises(voice.VoiceError) as e:
            asyncio.run(voice.voice_video(VIDEO, "eleven", ctx, {}))
        self.assertIn("ELEVENLABS_API_KEY", str(e.exception))

    def test_edge_voice_needs_explicit_permission(self):
        with mock.patch.dict(os.environ, {"ALLOW_EDGE_TTS_FALLBACK": "false"}):
            with self.assertRaises(voice.VoiceError) as e:
                asyncio.run(voice.voice_video({**VIDEO, "voice": "christopher"}, "christopher", {"key": ""}, {}))
        self.assertIn("ALLOW_EDGE_TTS_FALLBACK", str(e.exception))

    def test_script_stops_loudly_without_key(self):
        manifest = ROOT / "public" / "voiceovers" / "manifest.json"
        before = hashlib.sha1(manifest.read_bytes()).hexdigest()
        env = {k: v for k, v in os.environ.items() if k not in ("ELEVENLABS_API_KEY", "ALLOW_EDGE_TTS_FALLBACK")}
        r = subprocess.run([sys.executable, str(ROOT / "scripts" / "generate-voice.py")], env=env, capture_output=True, text=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("ELEVENLABS_API_KEY", r.stderr + r.stdout)
        self.assertEqual(before, hashlib.sha1(manifest.read_bytes()).hexdigest(), "nothing may be written when the run stops")

    def test_request_uses_tuned_settings_and_model(self):
        sent = []
        def fake(path, key, body=None, method="GET", timeout=120, raw=False):
            sent.append((path, body))
            return 200, {"audio_base64": base64.b64encode(b"mp3").decode(),
                         "alignment": {"characters": list("Hi you"), "character_start_times_seconds": [0.2, 0.3, 0.4, 0.5, 0.6, 0.7],
                                       "character_end_times_seconds": [0.3, 0.4, 0.5, 0.6, 0.7, 0.8]}}
        with mock.patch.object(voice, "_request", fake), mock.patch("builtins.open", mock.mock_open()):
            words, used = voice.eleven_synth("Hi you", voice.ELEVEN_DEFAULT, voice.ELEVEN_MODEL, "/dev/null", "k")
        path, body = sent[0]
        self.assertIn("/with-timestamps", path)
        self.assertEqual(body["model_id"], voice.ELEVEN_MODEL)
        self.assertEqual(body["voice_settings"], voice.ELEVEN_SETTINGS)
        self.assertEqual([w[0] for w in words], ["Hi", "you"])

    def test_api_error_is_raised_not_swallowed(self):
        with mock.patch.object(voice, "_request", lambda *a, **k: (401, {"detail": {"status": "quota_exceeded", "message": "quota exceeded"}})):
            with self.assertRaises(voice.VoiceError) as e:
                voice.eleven_synth("Hello there.", voice.ELEVEN_DEFAULT, voice.ELEVEN_MODEL, "/dev/null", "k")
        self.assertIn("quota", str(e.exception))

    def test_stability_preset_retry_for_v3(self):
        calls = []
        def fake(path, key, body=None, method="GET", timeout=120, raw=False):
            calls.append(dict(body["voice_settings"]))
            if len(calls) == 1:
                return 422, {"detail": {"message": "stability must be one of 0.0, 0.5, 1.0"}}
            return 200, {"audio_base64": base64.b64encode(b"mp3").decode(), "alignment": {}}
        with mock.patch.object(voice, "_request", fake), mock.patch("builtins.open", mock.mock_open()):
            _, used = voice.eleven_synth("Hello.", voice.ELEVEN_DEFAULT, "eleven_v3", "/dev/null", "k")
        self.assertEqual(calls[0]["stability"], 0.30)
        self.assertEqual(used["stability"], 0.5)

    def test_v3_unavailable_signals_fallback(self):
        with mock.patch.object(voice, "_request", lambda *a, **k: (403, {"detail": {"message": "eleven_v3 is not available for this voice"}})):
            with self.assertRaises(voice.ModelUnavailable):
                voice.eleven_synth("Hello there.", voice.ELEVEN_DEFAULT, "eleven_v3", "/dev/null", "k")

    def test_video_is_revoiced_on_fallback_model(self):
        models = []
        def fake_synth(text, voice_id, model, path, key):
            models.append(model)
            if model == "eleven_v3":
                raise voice.ModelUnavailable("eleven_v3 can't be used here")
            raise voice.VoiceError("stop after the fallback call")  # no real audio needed for this check
        ctx = {"key": "k", "voice": voice.ELEVEN_DEFAULT, "model": "eleven_v3", "voice_name": "George"}
        with mock.patch.object(voice, "eleven_synth", fake_synth):
            with self.assertRaises(voice.VoiceError):
                asyncio.run(voice.voice_video(VIDEO, "eleven", ctx, {}))
        self.assertEqual(models, ["eleven_v3", "eleven_multilingual_v2"])
        self.assertEqual(ctx["model"], "eleven_multilingual_v2")

    def test_studio_mic_finish_runs_and_keeps_inner_pauses(self):
        import tempfile
        sys.path.insert(0, str(ROOT / "scripts"))
        import numpy as np
        import voice_align as va
        self.assertIn("highpass=f=80", va.STUDIO)
        self.assertIn("equalizer=f=180:t=q:w=1:g=2", va.STUDIO)
        self.assertIn("acompressor=", va.STUDIO)
        with tempfile.TemporaryDirectory() as tmp:
            src, dst = os.path.join(tmp, "in.mp3"), os.path.join(tmp, "out.mp3")
            # 0.6 s silence · 0.8 s "speech" · 0.5 s mid-line pause · 0.8 s "speech" · 0.7 s silence
            expr = "if(between(t,0.6,1.4)+between(t,1.9,2.7),0.2*sin(2*PI*220*t)*(1+0.5*sin(2*PI*3*t)),0)"
            subprocess.run(va.ffmpeg() + ["-loglevel", "error", "-y", "-f", "lavfi", "-i", f"aevalsrc=exprs='{expr}':s=44100:d=3.4",
                                          "-c:a", "libmp3lame", "-b:a", "160k", src], check=True)
            cut = voice.trim(src, dst, 0.6, 2.7)
            self.assertAlmostEqual(cut, 0.45, places=2)  # 600 ms lead-in → 150 ms kept
            a = va.decode(dst)
            self.assertAlmostEqual(len(a) / va.SR, 2.4, delta=0.08)  # 0.15 + 2.1 + 0.15
            mid = a[int(1.05 * va.SR):int(1.35 * va.SR)]  # original 1.5–1.8 s: the pause inside the line is still there
            self.assertLess(np.abs(mid).max(), 0.02)

    def test_only_dead_air_beyond_150ms_is_trimmed(self):
        self.assertEqual(voice.cut_points(0.50, 3.00, 3.60), (0.35, 3.15))  # 500 ms lead / 600 ms tail → keep 150 ms each
        self.assertEqual(voice.cut_points(0.10, 3.50, 3.55), (0.0, 3.55))   # short silences are left untouched


if __name__ == "__main__":
    unittest.main()
