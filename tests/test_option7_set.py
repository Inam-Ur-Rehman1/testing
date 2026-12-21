"""Option 7 basement set for the two-figure dialogues (owner mandate, Dec 21 2026, 2:46–2:50 PM PKT): seated across a desk
under a green pendant with the brass CoachFlow plaque, a plain mug, and 1–5 sips by the figure beside it, only while the
other figure talks, each with a soft synced sip SFX."""
import copy
import importlib.util
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import race_studio  # noqa: E402

spec = importlib.util.spec_from_file_location("dlf", ROOT / "scripts" / "dark-lamp-fixture.py")
dlf = importlib.util.module_from_spec(spec)
spec.loader.exec_module(dlf)

OPTION7 = ["cg-always-sorry-first-claude", "cg-parents-fighting-claude"]
BANNED = ["christmas", "church", "pray", "god", "holiday", "santa", "beer", "wine", "whiskey", "vodka", "alcohol", "drunk", "bar ", "liquor", "cocktail"]


def fixture(i):
    return json.loads((ROOT / "config" / "fixtures" / f"{i}.json").read_text(encoding="utf-8"))


class OptionSevenTests(unittest.TestCase):
    def test_rebuilt_dialogues_use_option7_with_valid_sips(self):
        for i in OPTION7:
            r = fixture(i)["race"]
            self.assertEqual(r.get("set"), "option7", i)
            self.assertIn(r.get("cup"), ("A", "B"), i)
            self.assertTrue(1 <= len(r["sips"]) <= 5, i)
            self.assertEqual(race_studio.sip_failures(fixture(i)), [], i)

    def test_sips_only_while_the_other_figure_talks(self):
        v = copy.deepcopy(fixture(OPTION7[0]))
        cup = v["race"]["cup"]
        own = next(l for l in v["race"]["voiceover"] if l["speaker"] == cup)
        v["race"]["sips"] = [own["at"]]
        self.assertTrue(any("own line" in f for f in race_studio.sip_failures(v)))
        v["race"]["sips"] = [1, 20, 40, 60, 80, 100]
        self.assertTrue(any("1–5 sips" in f for f in race_studio.sip_failures(v)))
        v["race"]["sips"] = []
        self.assertTrue(race_studio.sip_failures(v))

    def test_placement_spreads_sips_and_avoids_heavy_beats(self):
        v = copy.deepcopy(fixture(OPTION7[1]))
        dlf.place_sips(v["race"])
        r = v["race"]
        tears = [l["at"] for l in r["voiceover"] if "tear" in l.get("acts", [])]
        for s in r["sips"]:
            line = next(l for l in r["voiceover"] if l["at"] <= s - dlf.SIP_LEAD + 1e-6 <= l["at"] + 0.01)
            self.assertNotEqual(line["speaker"], r["cup"])
            self.assertFalse(set(line.get("acts", [])) & dlf.NO_SIP)
            self.assertFalse(any(0 <= s - a < 7 for a in tears))
        self.assertEqual(sorted(r["sips"]), r["sips"])
        self.assertTrue(all(b - a >= 8 for a, b in zip(r["sips"], r["sips"][1:])))

    def test_sip_sfx_assets_and_generators_exist(self):
        for f in ("sip.mp3", "mug-down.mp3"):
            self.assertTrue((ROOT / "public" / "sfx" / f).is_file(), f)
        src = (ROOT / "scripts" / "generate-audio-assets.py").read_text(encoding="utf-8")
        self.assertIn('save(sip(), "public/sfx/sip.mp3"', src)
        self.assertIn('save(mug_down(), "public/sfx/mug-down.mp3"', src)
        tsx = (ROOT / "src" / "templates" / "race" / "DarkLamp.tsx").read_text(encoding="utf-8")
        self.assertIn('name: "sip"', tsx)

    def test_set_has_the_mandated_props(self):
        tsx = (ROOT / "src" / "templates" / "race" / "Basement.tsx").read_text(encoding="utf-8")
        for needle in (">CoachFlow<", "b7Shade", "b7Paint", "b7Tile", "Pipes", "Cabinet", "Folder", "Desk"):
            self.assertIn(needle, tsx)

    def test_cancelled_christmas_cut_is_gone_and_scripts_are_clean(self):
        self.assertFalse((ROOT / "config" / "fixtures" / "cg-first-christmas-claude.json").exists())
        for p in (ROOT / "config" / "dark-lamp").glob("*.json"):
            s = json.loads(p.read_text(encoding="utf-8"))
            text = " ".join([s["title"], s["seo_title"], s["description"], " ".join(s["tags"]), s["pinned_comment"]]
                            + [row[1] for row in s["lines"]]).lower() + " "
            for w in BANNED:
                self.assertNotIn(w, text, f"{p.name}: {w!r}")


if __name__ == "__main__":
    unittest.main()
