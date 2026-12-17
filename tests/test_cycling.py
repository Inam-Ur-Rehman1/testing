"""The one-off cycling fixture carries its own matched soundtrack and camera."""
import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
VIDEO = "cycling-who-was-he-racing-for"
FIXTURE = f"config/fixtures/{VIDEO}.json"


class Cycling(unittest.TestCase):
    def setUp(self):
        self.video = json.loads((ROOT / FIXTURE).read_text())
        self.race = self.video["race"]

    def test_shot_boundaries_and_delivery_assets(self):
        shots = json.loads((ROOT / "rnd/cycling/plan.json").read_text())["shots"]
        end = 0
        for start, stop, *_ in shots:
            self.assertEqual(start, end)
            self.assertGreater(stop, start)
            end = stop
        self.assertEqual((len(shots), end), (22, 2500))
        self.assertEqual(round(self.race["seconds"] * 60), end)
        self.assertEqual(self.video["id"], VIDEO)
        self.assertEqual(self.video["reference"]["id"], "PLfveHG66m8")
        self.assertNotIn("#shorts", json.dumps(self.video).lower())
        for name in ("cycling261-3d.mp4", "cycling261.flac"):
            self.assertGreater((ROOT / "public/race" / name).stat().st_size, 1_000_000)
            self.assertIn(name, (ROOT / "src/templates/Cycling.tsx").read_text())
        self.assertIn(f'"{VIDEO}": "cycling261-3d.mp4"', (ROOT / "scripts/render-all.mjs").read_text())

    def test_commercial_adam_timing_and_music(self):
        self.assertEqual(self.video["audio"], "phonk-heavy-7.mp3")
        cues = self.race["voiceover"]
        self.assertEqual(len(cues), 20)
        self.assertLessEqual(cues[0]["at"], 0.30)
        end = 0
        for cue in cues:
            self.assertEqual(cue["voice_name"], "Adam")
            self.assertTrue(cue["licence"].startswith("commercial:"))
            self.assertTrue((ROOT / "public/voiceovers" / cue["file"]).is_file())
            self.assertGreaterEqual(cue["at"], end)
            self.assertLessEqual(cue["at"] - end, 2.5)
            end = cue["at"] + cue["dur"]
        self.assertTrue(0 < self.race["seconds"] - end <= 2.5)
