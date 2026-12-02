"""Upload-metadata sidecars: output/<video-id>.json must pair with output/<video-id>.mp4 for the Apps Script uploader.
Run: python3 -m unittest discover -s tests -v
"""
import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import upload_meta  # noqa: E402

spec = importlib.util.spec_from_file_location("gen", ROOT / "scripts" / "auto-generate-daily.py")
gen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen)
POOL = json.loads((ROOT / "config" / "viral-topics.json").read_text(encoding="utf-8"))["topics"]


class UploadMetaTests(unittest.TestCase):
    def test_every_daily_video_gets_valid_metadata(self):
        for t in POOL:
            v = gen.build_video(t, "2026-12-02", "warm-amber", "push-in")
            m = v["upload_meta"]
            self.assertEqual(upload_meta.validate(m), [], t["key"])
            self.assertTrue(m["title"].endswith(" #shorts"))
            self.assertLess(len(m["title"]), 70, m["title"])
            hook, takeaway = m["description"].split("\n\n")[0].split("\n")
            self.assertEqual(hook, t["caption"])
            self.assertTrue(takeaway.startswith("Try this: "))
            self.assertIn(len(m["description"].split("\n\n")[1].split()), (3, 4))
            self.assertEqual(m["tags"][:3], ["shorts", "psychology", "mindset"])
            self.assertEqual(len(m["tags"]), 4)

    def test_sidecar_name_matches_the_mp4_exactly(self):
        v = gen.build_video(POOL[0], "2026-12-02", "warm-amber", "push-in")
        with tempfile.TemporaryDirectory() as tmp:
            mp4 = Path(tmp) / f"{v['id']}.mp4"  # what render-all.mjs writes
            mp4.write_bytes(b"")
            path = upload_meta.write(v, tmp)
            self.assertEqual(path.stem, mp4.stem)
            self.assertEqual(path.suffix, ".json")
            data = json.loads(path.read_text(encoding="utf-8"))
            self.assertEqual(set(data), {"title", "description", "tags"})

    def test_cli_writes_one_sidecar_per_video_including_older_batches(self):
        videos = json.loads((ROOT / "scripts.json").read_text(encoding="utf-8"))["videos"]
        with tempfile.TemporaryDirectory() as tmp:
            r = subprocess.run([sys.executable, str(ROOT / "scripts" / "write-upload-meta.py"), "--out", tmp], capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            names = sorted(p.name for p in Path(tmp).glob("*.json"))
            self.assertEqual(names, sorted(f"{v['id']}.json" for v in videos))
            for p in Path(tmp).glob("*.json"):
                self.assertEqual(upload_meta.validate(json.loads(p.read_text(encoding="utf-8"))), [], p.name)

    def test_validation_catches_broken_metadata(self):
        bad = {"title": "A title that is far too long for a YouTube Short and has no hashtag at the end at all", "description": "one line only",
               "tags": ["psychology"]}
        problems = " | ".join(upload_meta.validate(bad))
        self.assertIn("#shorts", problems)
        self.assertIn("under 70", problems)
        self.assertIn("2 lines", problems)
        self.assertIn("tags", problems)


if __name__ == "__main__":
    unittest.main()
