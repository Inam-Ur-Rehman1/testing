"""Compliance-gate tests: every YouTube rule must reject a deliberately bad script.
Run: python3 -m unittest discover -s tests -v
"""
import copy
import importlib.util
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("gen", ROOT / "scripts" / "auto-generate-daily.py")
gen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen)
POOL = json.loads((ROOT / "config" / "viral-topics.json").read_text(encoding="utf-8"))["topics"]
EMPTY = {"used": []}


def base(key="planning-fallacy-tunnel"):
    return copy.deepcopy(next(t for t in POOL if t["key"] == key))


def failures(t, hist=EMPTY, plan=None):
    return {k: v for k, v in gen.validate(t, hist, plan=plan).items() if v}


class GateTests(unittest.TestCase):
    def test_every_pool_topic_passes(self):
        for t in POOL:
            self.assertEqual(failures(t), {}, t["key"])

    # 1 · inauthentic / repetitious content
    def test_rejects_repeated_topic_hook_and_payoff(self):
        t = base()
        hist = {"used": [{"key": t["key"], "video_id": "old", "hook": t["beats"][0][0], "punchline": " ".join(t["punchline"])}]}
        f = failures(t, hist)["inauthentic_content"]
        self.assertTrue(any("already used" in x for x in f))
        self.assertTrue(any("hook duplicates" in x for x in f))
        self.assertTrue(any("payoff phrasing" in x for x in f))

    def test_rejects_same_archetype_and_recent_metaphor(self):
        t = base()
        hist = {"used": [{"key": "x", "video_id": "x", "archetype": t["archetype"], "metaphor": t["metaphor"]}]}
        f = failures(t, hist, plan=True)["inauthentic_content"]
        self.assertTrue(any("repeats the previous video" in x for x in f))
        self.assertTrue(any("last 7 videos" in x for x in f))

    def test_rejects_old_template_hook(self):
        t = base()
        t["beats"][0][0] = "Same stone. One hundred days. Watch this."
        self.assertIn("inauthentic_content", failures(t))

    # 2 · original educational value
    def test_rejects_filler_unknown_principle_and_vague_insight(self):
        t = base()
        t["beats"][1][0] = "Never give up and believe in yourself, because the grind is what separates winners from everyone else today."
        t["principle"] = "winner mindset"
        t["insight"] = "Stay strong."
        f = " | ".join(failures(t)["educational_value"])
        self.assertIn("filler", f)
        self.assertIn("curated list", f)
        self.assertIn("concrete action", f)

    def test_rejects_shock_bait(self):
        t = base()
        t["beats"][0][0] = "You won't believe what your brain does to plans."
        self.assertIn("educational_value", failures(t))

    # 3 · advertiser-friendly & safety
    def test_rejects_unsafe_language(self):
        for bad in ("This plan is total shit.", "It cures anxiety in a week.", "Get rich with this habit.", "Some people want to die.",
                    "Only an idiot plans like this.", "Every narcissist does this."):
            t = base()
            t["beats"][0][0] = bad
            self.assertIn("advertiser_friendly", failures(t), bad)

    # 4 · honest metadata
    def test_rejects_clickbait_title_and_tag_stuffing(self):
        t = base()
        t["youtube_title"] = "YOU WON'T BELIEVE THIS!!!"
        t["hashtags"] = ["#psychology", "#mindset", "#viral", "#fyp", "#trending", "#foryou"]
        f = " | ".join(failures(t)["honest_metadata"])
        self.assertIn("name the principle", f)
        self.assertIn("ALL-CAPS", f)
        self.assertIn("hashtags", f)

    # 5 · safe-zone text fit
    def test_rejects_caption_that_needs_three_lines_and_mismatched_payoff(self):
        t = base()
        t["beats"][0][1] = "This caption is far too long to ever fit inside two lines of the safe text column on a phone"
        t["beats"][2][0] = "Something completely different."
        f = " | ".join(failures(t)["safe_zone_text_fit"])
        self.assertIn("> 2 lines", f)
        self.assertIn("exactly the words", f)


class SpeechTests(unittest.TestCase):
    def test_rejects_term_first_openings(self):
        for opener in ("Reciprocity. Most of us feel a strong urge to repay what we get.",
                       "Scarcity makes things look more valuable... so a countdown rushes you.",
                       "The scarcity principle says limited things look better... so you rush."):
            t = base("scarcity-tension")
            t["beats"][1][0] = opener + " The counter-move? Wait a day before you buy."
            self.assertIn("textbook opening", " | ".join(failures(t).get("natural_speech", [])), opener)

    def test_requires_contractions_and_beat_pause(self):
        t = base()
        t["beats"][0][0] = "Your brain almost always underestimates the road."
        t["beats"][1][0] = "People picture the best case. So the perfect map keeps failing. One swing a day still breaks through for you."
        f = " | ".join(failures(t)["natural_speech"])
        self.assertIn("contractions", f)
        self.assertIn("beat pause", f)

    # 6 · natural documentary narration
    def test_rejects_textbook_colon_definition(self):
        t = base("social-comparison-scale")
        t["beats"][1][0] = "Social comparison theory: we judge ourselves against others, and upward scrolling often leaves us feeling behind."
        f = " | ".join(failures(t)["natural_speech"])
        self.assertIn("colons", f)
        self.assertIn("theory", f)

    def test_rejects_breathless_sentences_and_no_viewer(self):
        t = base()
        t["beats"][0][0] = "Most people underestimate how long things take."
        t["beats"][1][0] = ("People picture the best case for every project and every plan they ever make, so the plan keeps failing "
                            "and the map keeps changing over and over again.")
        f = " | ".join(failures(t)["natural_speech"])
        self.assertIn("words", f)
        self.assertIn("talk to the viewer", f)


if __name__ == "__main__":
    unittest.main()
