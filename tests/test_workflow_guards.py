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
