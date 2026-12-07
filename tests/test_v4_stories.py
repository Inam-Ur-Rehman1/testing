"""Standalone v4 contracts; sample every rendered frame of the physical state ledger."""
import json
from pathlib import Path
import subprocess
import unittest

ROOT = Path(__file__).resolve().parent.parent
MODULE = (ROOT / "src/templates/stories/story.ts").as_uri()

def states():
    js = f"import * as s from '{MODULE}'; console.log(JSON.stringify({{frames:s.STORY_FRAMES, fps:s.STORY_FPS, flood:Array.from({{length:s.STORY_FRAMES+1}},(_,f)=>s.floodState(f/s.STORY_FPS)), comeback:[0,4.2,9,13.4,13.9,14.4,16.6,18.3].map(t=>s.comebackState(t))}}))"
    run = subprocess.run(["node", "--experimental-strip-types", "--input-type=module", "-e", js], capture_output=True, text=True, check=True)
    return json.loads(run.stdout)

class StandaloneStoryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = states()

    def test_native_60fps_runtime_is_19_point_3_seconds(self):
        self.assertEqual(self.data["fps"], 60)
        self.assertEqual(self.data["frames"], 1158)

    def test_water_mass_is_conserved_at_every_frame(self):
        for s in self.data["flood"]:
            self.assertAlmostEqual(720*42 + s["inlet"] - s["drained"], s["stored"], places=6)
            self.assertGreaterEqual(s["stored"], 0)
            self.assertGreaterEqual(s["surface"], 480)
            self.assertLessEqual(s["surface"], 1240)

    def test_water_rises_until_the_valve_works_then_drains(self):
        rows = self.data["flood"]
        before, after = rows[:997], rows[996:]
        self.assertTrue(all(a["stored"] <= b["stored"] for a,b in zip(before,before[1:])))
        self.assertTrue(all(a["stored"] >= b["stored"] for a,b in zip(after,after[1:])))
        self.assertEqual(rows[-1]["stored"], 0)
        self.assertFalse(rows[995]["inletClosed"])
        self.assertTrue(rows[996]["inletClosed"])

    def test_broken_grip_never_disappears_or_duplicates(self):
        for i,s in enumerate(self.data["flood"]):
            p=s["parts"]
            self.assertEqual(p["shaft"], 1)
            self.assertEqual(p["rightGrip"], 1)
            self.assertEqual(p["leftGripAttached"] + p["leftGripLoose"], 1)
            self.assertEqual(s["broken"], i >= 540)
            if i >= 582:
                self.assertEqual(s["fragment"], [642,1226])

    def test_setback_stalls_valve_and_exit_is_late(self):
        rows=self.data["flood"]
        self.assertAlmostEqual(rows[804]["valveAngle"],rows[863]["valveAngle"])
        self.assertGreater(rows[996]["valveAngle"], rows[864]["valveAngle"])
        self.assertEqual(rows[1049]["hatchOpen"],0)
        self.assertEqual(rows[1098]["hatchOpen"],1)
        self.assertFalse(rows[1097]["unlocked"])
        self.assertTrue(rows[1098]["unlocked"])

    def test_original_comeback_day_montage_and_recovery(self):
        rows=self.data["comeback"]
        self.assertEqual(rows[0]["stage"],"rejected")
        self.assertEqual(rows[1]["day"],1)
        self.assertEqual(rows[-2]["day"],365)
        self.assertGreater(rows[4]["slip"],0.9)
        self.assertEqual(rows[5]["slip"],0)
        self.assertFalse(rows[-2]["repaired"])
        self.assertTrue(rows[-1]["repaired"])

    def test_two_builder_boundary_matches_exactly(self):
        heading="## Two-Builder Boundary"
        agent=(ROOT/"AGENTS.md").read_text(encoding="utf-8").split(heading,1)[1].strip()
        claude=(ROOT/"CLAUDE.md").read_text(encoding="utf-8").split(heading,1)[1].strip()
        self.assertEqual(agent,claude)

    def test_standalone_fixtures_are_silent_and_never_race_specs(self):
        vids=json.loads((ROOT/"examples/v4-stories.json").read_text())["videos"]
        self.assertEqual({v["template"] for v in vids},{"underdog-comeback","rising-flood-chamber"})
        for v in vids:
            self.assertEqual(v["voice"],"none")
            self.assertNotIn("race",v)
            self.assertEqual(v["scenes"],[])
