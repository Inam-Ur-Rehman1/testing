"""No unneeded runs: batch renders never start by themselves, and the daily workflow makes ONE video a day.
Run: python3 -m unittest discover -s tests -v
"""
import os
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GEN = ROOT / "scripts" / "auto-generate-daily.py"
read = lambda p: (ROOT / p).read_text(encoding="utf-8")


def gate(date, force=None):
    """Runs the workflow's check step and returns its go= output."""
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "out"
        env = {k: v for k, v in os.environ.items() if k not in ("FORCE", "GITHUB_STEP_SUMMARY")}
        env["GITHUB_OUTPUT"] = str(out)
        if force is not None:
            env["FORCE"] = force
        r = subprocess.run([sys.executable, str(GEN), "--made-today-check", "--date", date], env=env, capture_output=True, text=True)
        assert r.returncode == 0, r.stdout + r.stderr
        return out.read_text(encoding="utf-8").strip()


class WorkflowGuardTests(unittest.TestCase):
    def test_batch_render_is_manual_only(self):
        wf = read(".github/workflows/render-videos.yml")
        on = wf.split("\non:", 1)[1].split("\nconcurrency:", 1)[0]
        self.assertIn("workflow_dispatch", on)
        self.assertNotRegex(on, r"\bpush\b|\bschedule\b|\bpull_request\b")

    def test_daily_workflow_runs_the_one_a_day_check_first(self):
        wf = read(".github/workflows/daily-forever-render.yml")
        self.assertIn("--made-today-check", wf)
        self.assertIn("needs: check", wf)
        self.assertIn("if: needs.check.outputs.go == 'true'", wf)
        self.assertRegex(wf, r"force:\s*\n\s*description: .+\n\s*type: boolean\n\s*default: false")

    def test_gate_skips_a_day_that_already_has_its_video(self):
        import json
        dates = {h.get("date") for h in json.loads(read("history/used-topics.json"))["used"] if h.get("source", "daily") == "daily"}
        made = sorted(d for d in dates if d)[-1]
        self.assertEqual(gate(made), "go=false")
        self.assertEqual(gate(made, force="true"), "go=true")   # manual run with 'force' ticked
        self.assertEqual(gate(made, force="false"), "go=false")
        self.assertEqual(gate("2099-01-01"), "go=true")         # a new day always gets its video


if __name__ == "__main__":
    unittest.main()


class DriveDeliveryScriptTests(unittest.TestCase):
    """apps-script/coachflow-drive-delivery.gs: the Apps Script that delivers the daily video to Drive on its own."""
    GS = ROOT / "apps-script" / "coachflow-drive-delivery.gs"

    def run_harness(self, scenario, files, artifacts):
        import json
        import shutil
        node = shutil.which("node")
        if not node:
            self.skipTest("node not installed")
        with tempfile.TemporaryDirectory() as tmp:
            unz = Path(tmp) / "unz"
            unz.mkdir()
            for name, data in files.items():
                (unz / name).write_text(data, encoding="utf-8")
            listing = Path(tmp) / "artifacts.json"
            listing.write_text(json.dumps({"artifacts": artifacts}), encoding="utf-8")
            r = subprocess.run([node, str(ROOT / "tests" / "gas_delivery_harness.js"), str(self.GS), str(listing), str(unz), scenario],
                               capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stderr)
            return json.loads(r.stdout)

    def artifact(self, id, name="daily-video-9", when="2026-12-03T13:45:00Z"):
        return {"id": id, "name": name, "created_at": when, "expired": False,
                "archive_download_url": f"https://api.github.com/repos/Inam-Ur-Rehman1/testing/actions/artifacts/{id}/zip"}

    def test_settings_match_the_pipeline(self):
        gs = self.GS.read_text(encoding="utf-8")
        self.assertIn("const FOLDER_ID = '1iACF4NiKzG90tPS1Wwy7aJE0JYzt2tWH'", gs)
        self.assertIn("const REPO = 'Inam-Ur-Rehman1/testing'", gs)
        self.assertLess(gs.index("files[jsonName].setName(jsonName)"), gs.index("files[mp4Name].setName(mp4Name)"))  # .json first
        self.assertNotRegex(gs, r"gh[po]_[A-Za-z0-9]{20,}|github_pat_")  # never a token in the file

    def test_new_day_is_delivered_once_json_first(self):
        files = {"vid-1.mp4": "mp4", "vid-1.json": "{}", "voice-licence.txt": "# header\nvid-1 commercial:starter\n"}
        out = self.run_harness("fresh-day", files, [self.artifact(1), self.artifact(2, "rendered-videos")])
        self.assertEqual(out["created"], [["vid-1.json", "application/json"], ["vid-1.mp4", "video/mp4"]])
        self.assertEqual(out["logs"][-1], "No new daily video.")  # second hourly run: nothing twice

    def test_unlicensed_or_incomplete_videos_are_never_delivered(self):
        out = self.run_harness("fresh-day", {"vid-1.mp4": "mp4", "vid-1.json": "{}", "voice-licence.txt": "vid-1 UNLICENSED\n"}, [self.artifact(1)])
        self.assertEqual(out["created"], [])
        self.assertIn("voice licence not verified", out["logs"][0])
        out = self.run_harness("fresh-day", {"vid-1.mp4": "mp4", "voice-licence.txt": "vid-1 commercial:starter\n"}, [self.artifact(1)])
        self.assertEqual(out["created"], [])
        self.assertIn("no matching .json", out["logs"][0])

    def test_setup_never_resends_what_already_exists(self):
        files = {"vid-1.mp4": "mp4", "vid-1.json": "{}", "voice-licence.txt": "vid-1 commercial:starter\n"}
        out = self.run_harness("setup", files, [self.artifact(1)])
        self.assertEqual(out["created"], [])
        self.assertEqual(out["triggers"], ["deliverDailyVideo every 1h"])
