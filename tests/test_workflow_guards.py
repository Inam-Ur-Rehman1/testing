"""No unneeded runs: batch renders never start by themselves, and the daily workflow makes ONE video a day.
Run: python3 -m unittest discover -s tests -v
"""
import json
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

    def test_daily_workflow_runs_the_one_per_slot_check_first(self):
        wf = read(".github/workflows/daily-forever-render.yml")
        self.assertIn("--made-slot-check", wf)  # one video per 6-hour slot (4 a day, owner Dec 11 2026)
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


class RemakeTests(unittest.TestCase):
    """'remake' re-renders today's video after a fix: same topic, palette, camera move and file name, no new history entry."""

    @classmethod
    def setUpClass(cls):
        import importlib.util
        import json
        spec = importlib.util.spec_from_file_location("gen", GEN)
        cls.gen = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.gen)
        cls.cfg = json.loads(read("config/viral-topics.json"))

    def remake(self, hist, date):
        import contextlib
        import io
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = self.gen.cmd_remake(self.cfg, hist, date, dry=True)
        return code, out.getvalue()

    def test_workflow_has_a_remake_switch(self):
        wf = read(".github/workflows/daily-forever-render.yml")
        self.assertRegex(wf, r"remake:\s*\n\s*description: .+\n\s*type: boolean\n\s*default: false")
        self.assertIn("FORCE: ${{ (inputs.force || inputs.remake) && 'true' || 'false' }}", wf)
        self.assertIn("python scripts/auto-generate-daily.py ${{ inputs.remake && '--remake-today' || '' }}", wf)

    def test_remake_keeps_the_topic_look_and_file_name(self):
        t = next(x for x in self.cfg["topics"] if x["key"] == "automaticity-seed")
        first = self.gen.build_video(t, "2030-05-05", "emerald", "rise")
        hist = {"used": [self.gen.history_entry(t, first, "2030-05-05")]}
        code, out = self.remake(hist, "2030-05-05")
        self.assertEqual(code, 0, out)
        self.assertIn(f"remake: {first['id']}  [timeline-evolution / seed-growth · emerald · rise]", out)
        self.assertIn("→ PASSED", out)
        self.assertEqual(len(hist["used"]), 1)  # no new history entry

    def test_remake_needs_a_video_made_that_day(self):
        code, out = self.remake({"used": []}, "2030-05-05")
        self.assertEqual(code, 1)
        self.assertIn("nothing to remake", out)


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
        self.assertIn("voice licence not verified", "\n".join(out["logs"]))
        out = self.run_harness("fresh-day", {"vid-1.mp4": "mp4", "voice-licence.txt": "vid-1 commercial:starter\n"}, [self.artifact(1)])
        self.assertEqual(out["created"], [])
        self.assertIn("no matching .json", "\n".join(out["logs"]))

    def test_setup_never_resends_what_already_exists(self):
        files = {"vid-1.mp4": "mp4", "vid-1.json": "{}", "voice-licence.txt": "vid-1 commercial:starter\n"}
        out = self.run_harness("setup", files, [self.artifact(1)])
        self.assertEqual(out["created"], [])
        self.assertEqual(out["triggers"], ["deliverDailyVideo every 15min"])

    def test_switch_to_15_minutes_keeps_pending_videos(self):
        """useFastDelivery only swaps the trigger: the render waiting right now is still delivered (setup would skip it)."""
        files = {"vid-1.mp4": "mp4", "vid-1.json": "{}", "voice-licence.txt": "vid-1 commercial:no-voice\n"}
        out = self.run_harness("fast", files, [self.artifact(1)])
        self.assertEqual(out["triggers"], ["deliverDailyVideo every 15min"])
        self.assertEqual(out["created"], [["vid-1.json", "application/json"], ["vid-1.mp4", "video/mp4"]])

    def test_a_slot_github_missed_is_started_once(self):
        """GitHub's cron never fired: the 15-minute check starts the slot's render itself — once, on main."""
        out = self.run_harness("missed-slot", {}, [])
        self.assertEqual(out["dispatched"], ["main"])
        self.assertIn("Started the render for slot 2026-12-03T10 UTC", "\n".join(out["logs"]))

    def test_render_clock_follows_the_4_a_day_slots(self):
        """Owner, Dec 11 2026: 4 videos a day at 03:00 / 09:00 / 15:00 / 21:00 PKT = slots from 22 / 04 / 10 / 16 UTC."""
        for at, slot in (("2026-12-11T04:06:00Z", "2026-12-11T04"), ("2026-12-11T09:59:00Z", "2026-12-11T04"),
                         ("2026-12-11T12:30:00Z", "2026-12-11T10"), ("2026-12-11T16:05:00Z", "2026-12-11T16"),
                         ("2026-12-11T22:10:00Z", "2026-12-11T22"), ("2026-12-12T01:30:00Z", "2026-12-11T22")):
            out = self.run_harness("at-" + at, {}, [])
            self.assertEqual(out["dispatched"], ["main"], at)
            self.assertIn(f"Started the render for slot {slot} UTC", "\n".join(out["logs"]), at)
        out = self.run_harness("at-2026-12-11T10:03:00Z", {}, [])  # under 5 minutes into the slot: GitHub's cron gets first go
        self.assertEqual(out["dispatched"], [])

    def test_a_slot_already_running_is_left_alone(self):
        for scenario in ("slot-started", "slot-running"):
            out = self.run_harness(scenario, {}, [])
            self.assertEqual(out["dispatched"], [], scenario)

    def test_a_failed_slot_is_retried_once(self):
        """2026-12-04: three failed runs left the 16:00 UTC slot empty. A failed slot now gets exactly one retry."""
        out = self.run_harness("slot-failed", {}, [])
        self.assertEqual(out["dispatched"], ["main"])  # three checks, one retry
        log = "\n".join(out["logs"])
        self.assertIn("the render failed (https://github.com/x/actions/runs/1), started one retry", log)
        self.assertIn("the retry failed too, no more retries", log)

    def test_a_cancelled_slot_is_never_retried(self):
        out = self.run_harness("slot-cancelled", {}, [])
        self.assertEqual(out["dispatched"], [])
        self.assertIn("cancelled by hand", "\n".join(out["logs"]))

    def test_read_only_token_still_delivers_and_says_how_to_fix(self):
        files = {"vid-1.mp4": "mp4", "vid-1.json": "{}", "voice-licence.txt": "vid-1 commercial:no-voice\n"}
        out = self.run_harness("read-only-token", files, [self.artifact(1, when="2026-12-03T10:10:00Z")])
        self.assertEqual(out["dispatched"], [])
        self.assertIn("Actions: Read and write", "\n".join(out["logs"]))
        self.assertEqual(out["created"], [["vid-1.json", "application/json"], ["vid-1.mp4", "video/mp4"]])


class UploadScheduleTests(unittest.TestCase):
    """apps-script/coachflow-upload-schedule.gs (owner, Dec 11 2026): the uploader runs 4 times a day, ~1 h after each render."""

    def run_it(self, existing, override=""):
        import json
        import shutil
        node = shutil.which("node")
        if not node:
            self.skipTest("node not installed")
        r = subprocess.run([node, str(ROOT / "tests" / "gas_upload_schedule_harness.js"), str(ROOT / "apps-script" / "coachflow-upload-schedule.gs"),
                            json.dumps(existing), override], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        return json.loads(r.stdout)

    def test_the_uploader_timer_becomes_4_daily_runs_in_pkt(self):
        out = self.run_it(["uploadFromDrive"])
        self.assertIsNone(out["error"])
        self.assertEqual(out["deleted"], ["uploadFromDrive"])  # the old every-4-hours timer is gone
        self.assertEqual(out["triggers"], [f"uploadFromDrive day {h}:8 Asia/Karachi every 1" for h in (4, 10, 16, 22)])
        again = self.run_it(["uploadFromDrive"] * 4)  # running it again (4 daily timers already there) is safe
        self.assertEqual(len(again["deleted"]), 4)
        self.assertEqual(again["triggers"], out["triggers"])

    def test_it_never_guesses_which_function_uploads(self):
        for existing in ([], ["uploadFromDrive", "cleanup"]):
            out = self.run_it(existing)
            self.assertIn("UPLOAD_FUNCTION", out["error"])
            self.assertEqual(out["deleted"], [])  # nothing is touched when it cannot tell
        out = self.run_it(["uploadFromDrive", "cleanup"], "uploadFromDrive")
        self.assertEqual(out["deleted"], ["uploadFromDrive"])
        self.assertIn("cleanup every 4h", out["triggers"])  # other timers stay


class TrendScoutTests(unittest.TestCase):
    """apps-script/coachflow-trend-scout.gs: exact API numbers, only viral recent Shorts, free quota, no duplicates."""

    def test_scout_filters_and_keeps_exact_numbers(self):
        import shutil
        node = shutil.which("node")
        r = subprocess.run([node, str(ROOT / "tests" / "gas_trend_harness.js"), str(ROOT / "apps-script" / "coachflow-trend-scout.gs")],
                           capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stderr)
        out = json.loads(r.stdout)
        rows = out["rows"]
        self.assertEqual([x[8].rsplit("/", 1)[1] for x in rows], ["a", "e"])  # ≥ 500K, ≤ 30 days, ≤ 180 s, sorted by views/day
        self.assertEqual(rows[0][1:4], [3000000, 60000, 0.02])                 # exact views / likes / like rate
        self.assertEqual(rows[0][0], 1000000)                                  # 3M views in 3 days
        self.assertEqual(rows[1][2:4], ["", ""])                               # hidden likes stay blank
        self.assertEqual(out["calls"]["opts"]["videoDuration"], "short")
        gs = (ROOT / "apps-script" / "coachflow-trend-scout.gs").read_text()
        n = len(re.search(r"keywords: \[(.*?)\]", gs, re.S).group(1).split('",'))
        self.assertLess(n * 2 * 101, 10000)                                    # two runs a day would still be free quota
        self.assertNotRegex(gs, r"AIza|key=")                                  # no API key anywhere
