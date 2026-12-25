"""Option 7 basement set for the two-figure dialogues (owner mandate, Dec 21 2026, 2:46–2:50 PM PKT): seated across a desk
under a green pendant with the brass CoachFlow plaque, a plain mug, and 1–5 sips by the figure beside it, only while the
other figure talks, each with a soft synced sip SFX."""
import copy
import re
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

OPTION7 = ["cg-always-sorry-first-claude", "cg-parents-fighting-claude", "cg-stopped-asking-help-claude"]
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


gspec = importlib.util.spec_from_file_location("gates", ROOT / "scripts" / "dialogue-gates.py")
gates = importlib.util.module_from_spec(gspec)
gspec.loader.exec_module(gates)
DIALOGUES = OPTION7 + ["cg-first-year-without-him-claude"]


class StageGateTests(unittest.TestCase):
    """Owner rule upgrade (Dec 21 2026, 3:38 PM PKT): Stage 2.5 locked JSON + Stage 3.5 3-way speech diff."""

    def test_locked_scripts_match_the_fixtures(self):
        for i in DIALOGUES:
            locked = json.loads((ROOT / "config" / "locked" / f"{i}.json").read_text(encoding="utf-8"))
            vo = fixture(i)["race"]["voiceover"]
            self.assertEqual(len(locked["scenes"]), len(vo), i)
            for s, l in zip(locked["scenes"], vo):
                self.assertEqual(set(s), {"scene_id", "speaker", "start", "duration_sec", "tts_text", "caption_text", "visual_cue",
                                          "buffer_sec"})
                self.assertEqual((s["tts_text"], s["start"], s["duration_sec"]), (l["text"], l["at"], l["dur"]), i)
                # a Stage 2.5 caption override may differ from the speech only by contractions ("don't" for "do not")
                self.assertEqual(gates.spoken(gates.norm(s["caption_text"])), gates.spoken(gates.norm(s["tts_text"])), i)
            self.assertEqual(locked["content_check"]["banned_hits"], [], i)
            self.assertLessEqual(abs(locked["pace"]["wpm"] - gates.WPM), gates.WPM * gates.WPM_TOL, i)

    def test_caption_override_is_what_the_subtitles_show(self):
        l = {"text": "So I do not have", "words": [["So", 0, .1], ["I", .1, .2], ["do", .2, .3], ["not", .3, .4], ["have", .4, .5]],
             "caption": "So I don't have", "caption_words": [["So", 0, .1], ["I", .1, .2], ["don't", .2, .4], ["have", .4, .5]]}
        self.assertEqual(gates.caption_of(l), "So I don't have")
        self.assertEqual(gates.spoken(gates.norm(gates.caption_of(l))), gates.spoken(gates.norm(l["text"])))
        self.assertNotEqual(gates.spoken(gates.norm("So I can have")), gates.norm(l["text"]))

    def test_stage35_reports_passed(self):
        for i in DIALOGUES:
            rep = (ROOT / "docs" / "qa" / f"{i}-stage35.md").read_text(encoding="utf-8")
            self.assertIn("## Result\n\nPASS", rep, i)
            self.assertNotIn("| FAIL |", rep, i)

    def test_normalizer_and_banned_words(self):
        self.assertEqual(gates.norm("I'm 24, in 1943."), ["i'm", "twenty", "four", "in", "nineteen", "forty", "three"])
        self.assertEqual(gates.norm("Twenty-four"), ["twenty", "four"])
        self.assertEqual(gates.spell(2000), "two thousand")
        self.assertEqual(gates.spell(105), "one hundred five")
        blob = "pour me a wine before church, then the bar"
        hits = sorted(b for b in gates.BANNED if re.search(rf"\b{b}\b", blob))
        self.assertEqual(hits, ["bar", "church", "wine"])


if __name__ == "__main__":
    unittest.main()


class VideoSixTests(unittest.TestCase):
    """Video #6 cg-stopped-asking-help-claude (Gemini, Dec 21 2026 4:19 PM PKT): an original script, so no reference video;
    3 listener-only sips by B in scenes 4, 8 and 12; Stage 2.5 caption_text may differ from the spoken tts_text."""
    ID = "cg-stopped-asking-help-claude"

    def test_original_runtime_is_only_for_approved_ids(self):
        v = fixture(self.ID)
        self.assertNotIn("reference", v)
        self.assertEqual(race_studio.runtime_failures(v), [])
        for sec in (89.0, 96.0):
            w = copy.deepcopy(v)
            w["race"]["seconds"] = sec
            self.assertTrue(race_studio.runtime_failures(w))
        w = copy.deepcopy(v)
        w["id"] = "some-other-dialogue"
        self.assertTrue(race_studio.runtime_failures(w))

    def test_three_sips_in_the_assigned_scenes(self):
        r = fixture(self.ID)["race"]
        self.assertEqual(r["cup"], "B")
        self.assertEqual(r["sip_lines"], [4, 8, 12])
        lines = r["voiceover"]
        self.assertEqual(len(r["sips"]), 3)
        for s, n in zip(r["sips"], r["sip_lines"]):
            l = lines[n - 1]
            self.assertEqual(l["speaker"], "A")
            self.assertTrue(l["at"] <= s and s + dlf.SIP_DUR <= l["at"] + max(l["dur"], dlf.SIP_MIN))

    def test_locked_script_matches_the_fixture(self):
        lk = json.loads((ROOT / "config" / "dark-lamp" / "locked" / f"{self.ID}.json").read_text(encoding="utf-8"))
        lines = fixture(self.ID)["race"]["voiceover"]
        self.assertEqual(len(lk["scenes"]), len(lines))
        for sc, l in zip(lk["scenes"], lines):
            self.assertEqual(sc["speaker"], l["speaker"])
            self.assertEqual(sc["tts_text"], l["text"])
            self.assertEqual(sc["caption_text"], l.get("caption", l["text"]))
            if "caption" in l:
                self.assertEqual([w[0] for w in l["caption_words"]], l["caption"].split())
        text = " ".join(s["tts_text"] + " " + s["caption_text"] for s in lk["scenes"]).lower()
        for b in BANNED:
            self.assertNotIn(b, text)

    def test_caption_words_follow_the_spoken_words(self):
        words = [["So", 0.0, 0.2], ["I", 0.2, 0.3], ["do", 0.3, 0.5], ["not", 0.5, 0.7], ["have", 0.7, 0.9]]
        out = dlf.caption_words("So I don't have", words)
        self.assertEqual([w[0] for w in out], ["So", "I", "don't", "have"])
        self.assertEqual(out[2][1:], [0.3, 0.7])
        self.assertEqual(out[3][1:], [0.7, 0.9])


class PronunciationBufferTests(unittest.TestCase):
    """Owner repo upgrade (Dec 21 2026, 5:17 PM PKT): config/pronunciation_map.json + a 0.3–0.5 s scene buffer."""

    def test_map_is_seeded_with_the_verified_catches(self):
        entries = {e["id"]: e for e in gates.pronunciation_map()}
        self.assertEqual(entries["a-loan"]["use"], "a debt")
        self.assertEqual(entries["want-a-fight"]["use"], "want to fight")
        self.assertEqual(entries["bare-why"]["use"], "Why not?")
        for e in entries.values():
            self.assertTrue({"id", "match", "scope", "use", "why", "found_in", "date"} <= set(e), e)

    def test_known_pitfalls_are_caught_before_voicing(self):
        hits = lambda t: [e["id"] for e, _ in gates.pronunciation_hits(t)]
        self.assertEqual(hits("When did help start feeling like a loan?"), ["a-loan"])
        self.assertEqual(hits("I just didn't want a fight."), ["want-a-fight"])
        self.assertEqual(hits("Why?"), ["bare-why"])
        self.assertEqual(hits("Why not?") + hits("Why? Because I was scared.") + hits("Alone again."), [])
        script = json.loads((ROOT / "config" / "dark-lamp" / "cg-parents-fighting-claude.json").read_text(encoding="utf-8"))
        script["lines"][3][1] = "Why?"
        self.assertTrue(any("bare-why" in f for f in gates.pretts(script)))

    def test_every_dialogue_passes_and_keeps_its_breathing_buffer(self):
        for i in DIALOGUES:
            v = fixture(i)
            self.assertEqual(gates.pretts(v), [], i)
            self.assertEqual(gates.buffer_failures(v["race"]["voiceover"], v["race"]["seconds"]), [], i)
            locked = json.loads((ROOT / "config" / "locked" / f"{i}.json").read_text(encoding="utf-8"))
            self.assertGreaterEqual(locked["buffer_check"]["shortest_sec"], gates.SCENE_BUFFER[0], i)
        tight = [{"at": 0.4, "dur": 2.0}, {"at": 2.6, "dur": 1.0}]
        self.assertTrue(gates.buffer_failures(tight, 6.0))


class DialogueGatesCiTests(unittest.TestCase):
    """PR #128 / run 51003690886 (Dec 22 2026): the validator must diff against today's base, and skip the two dialogues
    delivered before the gates existed."""

    def test_diff_base_is_the_merge_parent_not_the_frozen_base_sha(self):
        wf = (ROOT / ".github/workflows/dialogue-gates.yml").read_text(encoding="utf-8")
        self.assertNotIn("github.event.pull_request.base.sha", wf)
        self.assertIn("git rev-parse HEAD^1", wf)
        self.assertNotIn('"$BASE"...HEAD', wf)

    def test_legacy_list_holds_only_delivered_pre_gate_dialogues(self):
        legacy = json.loads((ROOT / "config/dialogue-gates-legacy.json").read_text(encoding="utf-8"))["delivered_before_gates"]
        self.assertEqual(set(legacy), {"cg-nobody-checks-claude", "cg-phone-only-rings-claude"})
        for i in legacy:
            self.assertFalse((ROOT / "config/locked" / f"{i}.json").exists(), i)
        self.assertIn("dialogue-gates-legacy.json", (ROOT / ".github/workflows/dialogue-gates.yml").read_text(encoding="utf-8"))


class SocialTxtTests(unittest.TestCase):
    """Owner rule Dec 21 4:44 PM PKT: <slug>.txt with TITLE / CAPTION / DESCRIPTION / HASHTAGS / PINNED COMMENT, zero #shorts,
    zero episode numbering, zero alcohol / religion; written next to <slug>.json by upload_meta.write."""

    def test_dialogue_txt_is_clean_and_complete(self):
        import sys, tempfile
        sys.path.insert(0, str(ROOT / "scripts"))
        import upload_meta
        for vid in ("cg-always-sorry-first-claude", "cg-first-year-without-him-claude", "cg-parents-fighting-claude",
                    "cg-stopped-asking-help-claude"):
            v = json.loads((ROOT / "config/fixtures" / f"{vid}.json").read_text(encoding="utf-8"))
            text = upload_meta.social_txt(v["upload_meta"])
            self.assertEqual(upload_meta.social_txt_failures(text), [], vid)
            self.assertTrue(text.startswith("TITLE\n" + v["upload_meta"]["title"]), vid)
            with tempfile.TemporaryDirectory() as d:
                v.setdefault("id", vid)
                path = upload_meta.write(v, d)
                self.assertEqual(path.with_suffix(".txt").read_text(encoding="utf-8"), text)

    def test_shorts_and_numbering_are_stripped_or_flagged(self):
        import sys
        sys.path.insert(0, str(ROOT / "scripts"))
        import upload_meta
        text = upload_meta.social_txt({"title": "Who Reaches the Top? #shorts", "description": "Hook line.\nWho did you pick? #shorts #motivation #grit",
                                       "pinned_comment": "Who did you pick?"})
        self.assertNotIn("shorts", text.lower())
        self.assertIn("HASHTAGS\n#motivation #grit", text)
        self.assertTrue(upload_meta.social_txt_failures("TITLE\nS01E09 Episode 3 at the bar"))
        # tags stored only in the JSON still reach HASHTAGS (Dot 4, Dec 21 5:32 PM PKT)
        text = upload_meta.social_txt({"title": "T", "description": "Line. #family", "tags": ["family", "self worth", "shorts"],
                                       "pinned_comment": "Why?"})
        self.assertIn("HASHTAGS\n#family #selfworth\n", text)



class VideoSevenPlayroomTests(unittest.TestCase):
    """Video #7 cg-talking-to-future-self-claude (Gemini dispatch Dec 22 2026, 12:30 PM PKT): reference DgQq8d2O4uS adapted
    1-to-1 with its three speakers (the wish voice C off-screen, the kid A, his grown-up self B), a tone-matched playroom set
    with a legible CoachFlow banner, and 2 listener-only sips by B whose sound lands after the kid's last word."""
    ID = "cg-talking-to-future-self-claude"

    def test_reference_matched_runtime_and_three_voices(self):
        v = fixture(self.ID)
        self.assertEqual(v["reference"]["id"], "DgQq8d2O4uS")
        self.assertLessEqual(abs(v["race"]["seconds"] - v["reference"]["seconds"]), 3.0)
        self.assertEqual(race_studio.runtime_failures(v), [])
        lines = v["race"]["voiceover"]
        self.assertEqual({l["speaker"] for l in lines}, {"A", "B", "C"})
        voices = {l["speaker"]: l["voice"] for l in lines}
        self.assertEqual(voices, {"A": "af_sky", "B": "am_michael", "C": "bm_fable"})
        self.assertTrue(all(l["licence"] == "commercial:apache-2.0" for l in lines))
        self.assertEqual(lines[0]["speaker"], "C")  # the wish voice opens, as in the reference

    def test_playroom_set_with_two_safe_sips(self):
        v = fixture(self.ID)
        r = v["race"]
        self.assertEqual((r["set"], r["cup"], r["sip_lines"]), ("playroom", "B", [20, 41]))
        self.assertEqual(race_studio.sip_failures(v), [])
        for s, n in zip(r["sips"], r["sip_lines"]):
            l = r["voiceover"][n - 1]
            self.assertEqual(l["speaker"], "A")
            self.assertGreater(s + 0.98, l["at"] + l["words"][-1][2])  # the sip sound never covers a spoken word
        w = copy.deepcopy(v)
        w["race"]["set"] = "garden"
        self.assertTrue(race_studio.sip_failures(w))

    def test_prop_beats_and_banner(self):
        acts = [a for l in fixture(self.ID)["race"]["voiceover"] for a in l.get("acts", [])]
        for a in ("wish", "photo", "photo2", "noise", "toss", "catch", "star", "relief"):
            self.assertEqual(acts.count(a), 1, a)
        tsx = (ROOT / "src" / "templates" / "race" / "DarkLamp.tsx").read_text(encoding="utf-8")
        self.assertIn(">CoachFlow</text>", tsx[tsx.index("const Banner"):])
        self.assertIn('r.set === "playroom"', tsx)

    def test_voice_scoped_pitfalls(self):
        g = importlib.util.spec_from_file_location("dg7", ROOT / "scripts" / "dialogue-gates.py")
        gates = importlib.util.module_from_spec(g)
        g.loader.exec_module(gates)
        self.assertEqual(gates.pronunciation_failures([("x", "Yeah.", "am_michael")]), [])
        self.assertEqual(len(gates.pronunciation_failures([("x", "Yeah.", "af_sky")])), 1)
        self.assertEqual(len(gates.pronunciation_failures([("x", "No. The big me.", "af_sky")])), 1)
        script = json.loads((ROOT / "config" / "dark-lamp" / f"{self.ID}.json").read_text(encoding="utf-8"))
        self.assertEqual(gates.pretts(script), [])
        self.assertEqual(gates.pretts(fixture(self.ID)), [])


class VideoEightAloneTests(unittest.TestCase):
    """Video #8 cg-losing-someone-claude (Gemini dispatch Dec 22 2026, 3:57 PM PKT): reference DKsW7Bgsnw2 is a silent,
    one-figure grief montage; adapted 1-to-1 with the reference's own text beats voiced on its timecodes (the hero's inner
    voice A, the loved one's old chat message B from the phone), the alone set (one fixed night room, a CoachFlow print, no
    mug), and the title only on screen."""
    ID = "cg-losing-someone-claude"
    # the reference's text-beat timecodes (s) each voiced line is pinned to (within 1 s, the last ones a little earlier for
    # the 2 s loop tail)
    REF_BEATS = [28.0, 30.0, 38.0, 39.5, 49.0, 56.0, 60.0]

    def test_reference_matched_runtime_and_pinned_lines(self):
        v = fixture(self.ID)
        self.assertEqual(v["reference"]["id"], "DKsW7Bgsnw2")
        self.assertLessEqual(abs(v["race"]["seconds"] - v["reference"]["seconds"]), 3.0)
        self.assertEqual(race_studio.runtime_failures(v), [])
        lines = v["race"]["voiceover"]
        self.assertEqual([l["speaker"] for l in lines], ["A", "A", "B", "A", "A", "A", "A"])
        self.assertEqual({l["speaker"]: l["voice"] for l in lines}, {"A": "am_michael", "B": "af_heart"})
        self.assertTrue(all(l["licence"] == "commercial:apache-2.0" for l in lines))
        for l, ref in zip(lines, self.REF_BEATS):
            self.assertEqual(l["at"], l["pin_at"])
            self.assertLessEqual(abs(l["at"] - ref), 2.1, l["text"])
        for a, b in zip(lines, lines[1:]):
            self.assertGreaterEqual(b["at"] - (a["at"] + a["dur"]), 0.3)
        self.assertGreaterEqual(v["race"]["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)

    def test_alone_set_has_no_mug(self):
        v = fixture(self.ID)
        self.assertEqual(v["race"]["set"], "alone")
        self.assertNotIn("cup", v["race"])
        self.assertEqual(race_studio.sip_failures(v), [])
        w = copy.deepcopy(v)
        w["race"]["sips"] = [20.0]
        self.assertTrue(race_studio.sip_failures(w))
        self.assertEqual(v["race"]["header"], "When you lose someone you love")

    def test_coachflow_print_and_chat_wording(self):
        tsx = (ROOT / "src" / "templates" / "race" / "Alone.tsx").read_text(encoding="utf-8")
        self.assertIn(">CoachFlow</text>", tsx)
        lines = fixture(self.ID)["race"]["voiceover"]
        flat = tsx.replace('", "', " ")
        for l in lines[2:4]:  # the chat bubbles show exactly the voiced words
            self.assertIn(l["text"], flat)
        self.assertIn('"cg-losing-someone-claude": darkLamp', (ROOT / "src" / "templates" / "race" / "RaceStudio.tsx").read_text(encoding="utf-8"))

    def test_gate_one_on_the_clip_transcript(self):
        g = importlib.util.spec_from_file_location("g1v8", ROOT / "scripts" / "gate1_dialogue_check.py")
        g1 = importlib.util.module_from_spec(g)
        g.loader.exec_module(g1)
        script = json.loads((ROOT / "config" / "dark-lamp" / f"{self.ID}.json").read_text(encoding="utf-8"))
        gd = importlib.util.spec_from_file_location("dg8", ROOT / "scripts" / "dialogue-gates.py")
        gates = importlib.util.module_from_spec(gd)
        gd.loader.exec_module(gates)
        self.assertEqual(gates.pretts(script), [])
        locked = json.loads((ROOT / "config" / "locked" / f"{self.ID}.json").read_text(encoding="utf-8"))
        heard = json.loads((ROOT / "docs" / "qa" / f"{self.ID}-whisper.json").read_text(encoding="utf-8"))
        self.assertEqual(g1.check(locked, heard)[0], [])


class VideoNinePrinterTests(unittest.TestCase):
    """Video #9 cg-one-page-by-eight-claude (Gemini Live Sync Dec 22 2026, 11:10 PM PKT): Claude Code's @davi87dp reference #1
    (Dgx39MjSlqE, a one-person printer monologue) built to the owner's Peak 120 s 6-act two-person standard (5:27 PM PKT)
    with the locked CoachFlow Official.mp3 bed (6:23 PM PKT), on the new midnight home-office "printer" set."""
    ID = "cg-one-page-by-eight-claude"

    def test_peak_120_six_act_shape(self):
        v = fixture(self.ID)
        self.assertEqual(v["original"]["adapted_from"]["id"], "Dgx39MjSlqE")
        self.assertEqual(v["race"]["seconds"], 120.0)
        self.assertEqual(race_studio.runtime_failures(v), [])
        lines = v["race"]["voiceover"]
        self.assertTrue(20 <= len(lines) <= 24)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        words = [len(l.get("caption", l["text"]).split()) for l in lines]
        self.assertTrue(260 <= sum(words) <= 310, sum(words))
        self.assertLessEqual(max(words), 28)
        self.assertTrue(all(l["licence"] == "commercial:apache-2.0" for l in lines))
        self.assertGreaterEqual(v["race"]["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        # the callback: the page and "two and a half years" from the opening acts come back in the last turn
        self.assertIn("page", lines[0]["text"].lower())
        self.assertIn("page", lines[-1]["text"].lower())
        self.assertIn("two and a half years", lines[-1]["text"].lower())

    def test_one_sip_right_before_turn_sixteen(self):
        v = fixture(self.ID)
        r = v["race"]
        self.assertEqual((r["set"], r["cup"]), ("printer", "B"))
        self.assertEqual(len(r["sips"]), 1)
        l15, l16 = r["voiceover"][14], r["voiceover"][15]
        self.assertTrue(l15["at"] <= r["sips"][0] and r["sips"][0] + 2.4 <= l16["at"] - 0.3)
        self.assertEqual(race_studio.sip_failures(v), [])

    def test_official_music_bed(self):
        v = fixture(self.ID)
        self.assertTrue(v["race"]["music"]["official"])
        self.assertEqual(v["audio"], f"score-{self.ID}.mp3")
        self.assertEqual(race_studio.music_pool_failures(v), [])
        rm = importlib.util.spec_from_file_location("rm9", ROOT / "scripts" / "reference_music.py")
        mod = importlib.util.module_from_spec(rm)
        rm.loader.exec_module(mod)
        row = next(t for t in json.loads((ROOT / "public" / "audio" / "race-tracks.json").read_text(encoding="utf-8"))["tracks"] if t["file"] == v["audio"])
        self.assertEqual(row["source"], "owner:coachflow-official")
        self.assertEqual(row["official_sha256"], mod.OFFICIAL_SHA256)
        bad = dict(row, official_sha256="0" * 64)
        self.assertTrue(mod.failures(bad, ROOT / "public" / "audio"))
        tsx = (ROOT / "src" / "templates" / "race" / "RaceStudio.tsx").read_text(encoding="utf-8")
        self.assertIn("export const OFFICIAL = { level: 0.54, duck: 0.45 };", tsx)

    def test_printer_set_and_coachflow_board(self):
        tsx = (ROOT / "src" / "templates" / "race" / "Office.tsx").read_text(encoding="utf-8")
        self.assertIn(">CoachFlow</text>", tsx)
        self.assertIn('"cg-one-page-by-eight-claude": darkLamp', (ROOT / "src" / "templates" / "race" / "RaceStudio.tsx").read_text(encoding="utf-8"))
        self.assertIn('r.set === "printer"', (ROOT / "src" / "templates" / "race" / "DarkLamp.tsx").read_text(encoding="utf-8"))

    def test_gate_one_on_the_clip_transcript(self):
        g = importlib.util.spec_from_file_location("g1v9", ROOT / "scripts" / "gate1_dialogue_check.py")
        g1 = importlib.util.module_from_spec(g)
        g.loader.exec_module(g1)
        gd = importlib.util.spec_from_file_location("dg9", ROOT / "scripts" / "dialogue-gates.py")
        gates = importlib.util.module_from_spec(gd)
        gd.loader.exec_module(gates)
        self.assertEqual(gates.norm("It's only $80."), ["it's", "only", "eighty", "dollars"])
        script = json.loads((ROOT / "config" / "dark-lamp" / f"{self.ID}.json").read_text(encoding="utf-8"))
        self.assertEqual(gates.pretts(script), [])
        locked = json.loads((ROOT / "config" / "locked" / f"{self.ID}.json").read_text(encoding="utf-8"))
        heard = json.loads((ROOT / "docs" / "qa" / f"{self.ID}-whisper.json").read_text(encoding="utf-8"))
        self.assertEqual(g1.check(locked, heard)[0], [])


class VideoTenGateTests(unittest.TestCase):
    """Video #10 cg-early-to-the-gate-claude (Gemini Live Sync Dec 22 2026, 11:10 PM PKT): Claude Code's @davi87dp reference #2
    (DexOB2dMZd3, a one-person airport monologue) built to the owner's Peak 120 s 6-act standard with CoachFlow Official.mp3,
    on the new airport "gate" set (a CoachFlow departures board that flips to BOARDING on the last line)."""
    ID = "cg-early-to-the-gate-claude"

    def test_peak_120_six_act_shape(self):
        v = fixture(self.ID)
        self.assertEqual(v["original"]["adapted_from"]["id"], "DexOB2dMZd3")
        self.assertEqual(race_studio.runtime_failures(v), [])
        lines = v["race"]["voiceover"]
        self.assertTrue(20 <= len(lines) <= 24)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        words = [len(l["text"].split()) for l in lines]
        self.assertTrue(260 <= sum(words) <= 310, sum(words))
        self.assertLessEqual(max(words), 28)
        self.assertGreaterEqual(v["race"]["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        # the callback: "boarding could start any minute" (act 3) is the last line, and the reference payoff closes act 6
        self.assertIn("boarding could start any minute", lines[11]["text"].lower())
        self.assertIn("boarding could start any minute", lines[-1]["text"].lower())
        self.assertIn("inside your head", lines[-1]["text"].lower())

    def test_one_listener_sip_by_a_in_turn_sixteen(self):
        v = fixture(self.ID)
        r = v["race"]
        self.assertEqual((r["set"], r["cup"]), ("gate", "A"))
        l16 = r["voiceover"][15]
        self.assertEqual(l16["speaker"], "B")
        self.assertEqual(len(r["sips"]), 1)
        self.assertTrue(l16["at"] <= r["sips"][0] <= l16["at"] + l16["dur"])
        self.assertEqual(race_studio.sip_failures(v), [])

    def test_gate_set_board_and_official_music(self):
        tsx = (ROOT / "src" / "templates" / "race" / "Airport.tsx").read_text(encoding="utf-8")
        self.assertIn(">CoachFlow</text>", tsx)
        self.assertIn("GATE 12 · BOARDING", tsx)
        self.assertIn('r.set === "gate"', (ROOT / "src" / "templates" / "race" / "DarkLamp.tsx").read_text(encoding="utf-8"))
        self.assertIn('"cg-early-to-the-gate-claude": darkLamp', (ROOT / "src" / "templates" / "race" / "RaceStudio.tsx").read_text(encoding="utf-8"))
        v = fixture(self.ID)
        self.assertTrue(v["race"]["music"]["official"])
        self.assertEqual(race_studio.music_pool_failures(v), [])
        text = " ".join(l["text"].lower() for l in v["race"]["voiceover"])
        self.assertNotIn("coffee", text)  # the reference's drink is a plain, unnamed cup here (content rule, Dec 21)

    def test_gate_one_on_the_clip_transcript(self):
        g = importlib.util.spec_from_file_location("g1v10", ROOT / "scripts" / "gate1_dialogue_check.py")
        g1 = importlib.util.module_from_spec(g)
        g.loader.exec_module(g1)
        gd = importlib.util.spec_from_file_location("dg10", ROOT / "scripts" / "dialogue-gates.py")
        gates = importlib.util.module_from_spec(gd)
        gd.loader.exec_module(gates)
        script = json.loads((ROOT / "config" / "dark-lamp" / f"{self.ID}.json").read_text(encoding="utf-8"))
        self.assertEqual(gates.pretts(script), [])
        locked = json.loads((ROOT / "config" / "locked" / f"{self.ID}.json").read_text(encoding="utf-8"))
        heard = json.loads((ROOT / "docs" / "qa" / f"{self.ID}-whisper.json").read_text(encoding="utf-8"))
        self.assertEqual(g1.check(locked, heard)[0], [])


class VideoElevenKitchenTests(unittest.TestCase):
    """Video #11 cg-choosing-carefully-claude (Gemini Live Sync Dec 22 2026, 11:10 PM PKT): Claude Code's @davi87dp reference
    #3 (Dg5ge15yYbm, a one-person monologue on being single) built to the owner's Peak 120 s 6-act standard with CoachFlow
    Official.mp3, on the new "kitchen" set (a CoachFlow chalkboard and a kitchen timer that rings as the last line ends)."""
    ID = "cg-choosing-carefully-claude"

    def test_peak_120_six_act_shape(self):
        v = fixture(self.ID)
        self.assertEqual(v["original"]["adapted_from"]["id"], "Dg5ge15yYbm")
        self.assertEqual(race_studio.runtime_failures(v), [])
        lines = v["race"]["voiceover"]
        self.assertTrue(20 <= len(lines) <= 24)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        words = [len(l["text"].split()) for l in lines]
        self.assertTrue(260 <= sum(words) <= 310, sum(words))
        self.assertLessEqual(max(words), 28)
        self.assertGreaterEqual(v["race"]["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        # the opening question comes back mid-video, and the hero closes on the reference payoff
        self.assertIn("seeing anybody", lines[0]["text"].lower())
        self.assertIn("seeing anybody", lines[12]["text"].lower())
        self.assertEqual(lines[-1]["speaker"], "A")
        self.assertIn("choose carefully", lines[-1]["text"].lower())

    def test_one_listener_sip_by_b_in_turn_sixteen(self):
        v = fixture(self.ID)
        r = v["race"]
        self.assertEqual((r["set"], r["cup"]), ("kitchen", "B"))
        l16 = r["voiceover"][15]
        self.assertEqual(l16["speaker"], "A")
        self.assertEqual(len(r["sips"]), 1)
        self.assertTrue(l16["at"] <= r["sips"][0] <= l16["at"] + l16["dur"])
        self.assertEqual(race_studio.sip_failures(v), [])

    def test_kitchen_set_and_content_rule(self):
        tsx = (ROOT / "src" / "templates" / "race" / "Kitchen.tsx").read_text(encoding="utf-8")
        self.assertIn(">CoachFlow</text>", tsx)
        self.assertIn('r.set === "kitchen"', (ROOT / "src" / "templates" / "race" / "DarkLamp.tsx").read_text(encoding="utf-8"))
        self.assertIn('"cg-choosing-carefully-claude": darkLamp', (ROOT / "src" / "templates" / "race" / "RaceStudio.tsx").read_text(encoding="utf-8"))
        v = fixture(self.ID)
        self.assertTrue(v["race"]["music"]["official"])
        self.assertEqual(race_studio.music_pool_failures(v), [])
        text = " ".join(l["text"].lower() for l in v["race"]["voiceover"])
        for word in ("coffee", "wine", "drink", "evil"):  # the reference's drink and its catchphrase are not used
            self.assertNotIn(word, text)

    def test_gate_one_on_the_clip_transcript(self):
        g = importlib.util.spec_from_file_location("g1v11", ROOT / "scripts" / "gate1_dialogue_check.py")
        g1 = importlib.util.module_from_spec(g)
        g.loader.exec_module(g1)
        gd = importlib.util.spec_from_file_location("dg11", ROOT / "scripts" / "dialogue-gates.py")
        gates = importlib.util.module_from_spec(gd)
        gd.loader.exec_module(gates)
        script = json.loads((ROOT / "config" / "dark-lamp" / f"{self.ID}.json").read_text(encoding="utf-8"))
        self.assertEqual(gates.pretts(script), [])
        locked = json.loads((ROOT / "config" / "locked" / f"{self.ID}.json").read_text(encoding="utf-8"))
        heard = json.loads((ROOT / "docs" / "qa" / f"{self.ID}-whisper.json").read_text(encoding="utf-8"))
        self.assertEqual(g1.check(locked, heard)[0], [])


class VideoTwelveRunnerTests(unittest.TestCase):
    """Video #12 cg-not-a-runner-claude (Gemini Live Sync Dec 22 2026, 11:10 PM PKT): Claude Code's @davi87dp reference #4
    (DbylFjNsVNs, a one-person monologue on never getting into running) built to the owner's Peak 120 s 6-act standard with
    CoachFlow Official.mp3, on the new "runner" set (a CoachFlow race bib and a doorbell that rings as the last line ends)."""
    ID = "cg-not-a-runner-claude"

    def test_peak_120_six_act_shape(self):
        v = fixture(self.ID)
        self.assertEqual(v["original"]["adapted_from"]["id"], "DbylFjNsVNs")
        self.assertEqual(race_studio.runtime_failures(v), [])
        lines = v["race"]["voiceover"]
        self.assertTrue(20 <= len(lines) <= 24)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        words = [len(l["text"].split()) for l in lines]
        self.assertTrue(260 <= sum(words) <= 310, sum(words))
        self.assertLessEqual(max(words), 28)
        self.assertGreaterEqual(v["race"]["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        # the hero's opening stance comes back as the closing line, on the reference payoff
        self.assertIn("running", lines[1]["text"].lower())
        self.assertEqual(lines[-1]["speaker"], "A")
        self.assertIn("see me running", lines[-1]["text"].lower())

    def test_one_listener_sip_by_b_in_turn_sixteen(self):
        v = fixture(self.ID)
        r = v["race"]
        self.assertEqual((r["set"], r["cup"]), ("runner", "B"))
        l16 = r["voiceover"][15]
        self.assertEqual(l16["speaker"], "A")
        self.assertEqual(len(r["sips"]), 1)
        self.assertTrue(l16["at"] <= r["sips"][0] <= l16["at"] + l16["dur"])
        self.assertEqual(race_studio.sip_failures(v), [])

    def test_runner_set_and_content_rule(self):
        tsx = (ROOT / "src" / "templates" / "race" / "Runner.tsx").read_text(encoding="utf-8")
        self.assertIn(">CoachFlow</text>", tsx)
        self.assertIn('r.set === "runner"', (ROOT / "src" / "templates" / "race" / "DarkLamp.tsx").read_text(encoding="utf-8"))
        self.assertIn('"cg-not-a-runner-claude": darkLamp', (ROOT / "src" / "templates" / "race" / "RaceStudio.tsx").read_text(encoding="utf-8"))
        v = fixture(self.ID)
        self.assertTrue(v["race"]["music"]["official"])
        self.assertEqual(race_studio.music_pool_failures(v), [])
        text = " ".join(l["text"].lower() for l in v["race"]["voiceover"])
        self.assertNotIn("runner's", text)  # Kokoro's possessive is heard as the plural (pronunciation map)

    def test_gate_one_on_the_clip_transcript(self):
        g = importlib.util.spec_from_file_location("g1v12", ROOT / "scripts" / "gate1_dialogue_check.py")
        g1 = importlib.util.module_from_spec(g)
        g.loader.exec_module(g1)
        gd = importlib.util.spec_from_file_location("dg12", ROOT / "scripts" / "dialogue-gates.py")
        gates = importlib.util.module_from_spec(gd)
        gd.loader.exec_module(gates)
        script = json.loads((ROOT / "config" / "dark-lamp" / f"{self.ID}.json").read_text(encoding="utf-8"))
        self.assertEqual(gates.pretts(script), [])
        locked = json.loads((ROOT / "config" / "locked" / f"{self.ID}.json").read_text(encoding="utf-8"))
        heard = json.loads((ROOT / "docs" / "qa" / f"{self.ID}-whisper.json").read_text(encoding="utf-8"))
        self.assertEqual(g1.check(locked, heard)[0], [])


class VideoThirteenHotelTests(unittest.TestCase):
    """Video #13 cg-simple-until-the-hotel-claude (Gemini Live Sync Dec 22 2026, 11:10 PM PKT): Claude Code's @davi87dp
    reference #5 (Dgu8bsLxCi1, a one-person monologue on being low maintenance until someone books an awful hotel) built to
    the owner's Peak 120 s 6-act standard with CoachFlow Official.mp3, on the new "hotel" set (a CoachFlow welcome screen and
    a buzzing tube light that dies as the last line ends)."""
    ID = "cg-simple-until-the-hotel-claude"

    def test_peak_120_six_act_shape(self):
        v = fixture(self.ID)
        self.assertEqual(v["original"]["adapted_from"]["id"], "Dgu8bsLxCi1")
        self.assertEqual(race_studio.runtime_failures(v), [])
        lines = v["race"]["voiceover"]
        self.assertTrue(20 <= len(lines) <= 24)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        words = [len(l["text"].split()) for l in lines]
        self.assertTrue(260 <= sum(words) <= 310, sum(words))
        self.assertLessEqual(max(words), 28)
        self.assertGreaterEqual(v["race"]["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        # the hook ("a simple person") comes back in the hero's last line, on the reference payoff
        self.assertIn("simple person", lines[1]["text"].lower())
        self.assertEqual(lines[-1]["speaker"], "A")
        self.assertIn("simple person", lines[-1]["text"].lower())
        self.assertIn("vacation", lines[-1]["text"].lower())

    def test_one_listener_sip_by_b_in_turn_sixteen(self):
        v = fixture(self.ID)
        r = v["race"]
        self.assertEqual((r["set"], r["cup"]), ("hotel", "B"))
        l16 = r["voiceover"][15]
        self.assertEqual(l16["speaker"], "A")
        self.assertEqual(len(r["sips"]), 1)
        self.assertTrue(l16["at"] <= r["sips"][0] <= l16["at"] + l16["dur"])
        self.assertEqual(race_studio.sip_failures(v), [])

    def test_hotel_set_and_content_rule(self):
        tsx = (ROOT / "src" / "templates" / "race" / "Hotel.tsx").read_text(encoding="utf-8")
        self.assertIn(">CoachFlow</text>", tsx)
        self.assertIn('r.set === "hotel"', (ROOT / "src" / "templates" / "race" / "DarkLamp.tsx").read_text(encoding="utf-8"))
        self.assertIn('"cg-simple-until-the-hotel-claude": darkLamp', (ROOT / "src" / "templates" / "race" / "RaceStudio.tsx").read_text(encoding="utf-8"))
        v = fixture(self.ID)
        self.assertTrue(v["race"]["music"]["official"])
        self.assertEqual(race_studio.music_pool_failures(v), [])
        blob = " ".join(l["text"].lower() for l in v["race"]["voiceover"]) + " " + json.dumps(v.get("upload_meta", {})).lower()
        for word in ("ugly", "crime", "$"):  # the harassment / violence / money gates
            self.assertNotIn(word, blob)

    def test_gate_one_on_the_clip_transcript(self):
        g = importlib.util.spec_from_file_location("g1v13", ROOT / "scripts" / "gate1_dialogue_check.py")
        g1 = importlib.util.module_from_spec(g)
        g.loader.exec_module(g1)
        gd = importlib.util.spec_from_file_location("dg13", ROOT / "scripts" / "dialogue-gates.py")
        gates = importlib.util.module_from_spec(gd)
        gd.loader.exec_module(gates)
        script = json.loads((ROOT / "config" / "dark-lamp" / f"{self.ID}.json").read_text(encoding="utf-8"))
        self.assertEqual(gates.pretts(script), [])
        locked = json.loads((ROOT / "config" / "locked" / f"{self.ID}.json").read_text(encoding="utf-8"))
        heard = json.loads((ROOT / "docs" / "qa" / f"{self.ID}-whisper.json").read_text(encoding="utf-8"))
        self.assertEqual(g1.check(locked, heard)[0], [])


class DavidQueueTwoMixin:
    """Videos #14–#17 (Meta Muse's FOR CLAUDE CODE queue, Daily Brief Dec 23 2026 6:30 AM PKT; Gemini Live Sync dispatch
    Dec 22, 11:10 PM PKT): four more @davi87dp one-person monologues built to the owner's Peak 120 s 6-act standard with
    CoachFlow Official.mp3, each on its own new set with a legible CoachFlow sign and an end beat on the last line."""
    ID = REF = SET = TSX = ""
    HOOK = PAYOFF = ()

    def test_peak_120_six_act_shape(self):
        v = fixture(self.ID)
        self.assertEqual(v["original"]["adapted_from"]["id"], self.REF)
        self.assertEqual(v["original"]["adapted_from"]["creator"], "@davi87dp")
        self.assertEqual(race_studio.runtime_failures(v), [])
        lines = v["race"]["voiceover"]
        self.assertTrue(20 <= len(lines) <= 24)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        words = [len(l["text"].split()) for l in lines]
        self.assertTrue(260 <= sum(words) <= 310, sum(words))
        self.assertLessEqual(max(words), 28)
        self.assertGreaterEqual(v["race"]["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        # the hero (A) opens on the reference's first beat and closes on its ending
        for w in self.HOOK:
            self.assertIn(w, lines[1]["text"].lower())
        self.assertEqual(lines[-1]["speaker"], "A")
        for w in self.PAYOFF:
            self.assertIn(w, lines[-1]["text"].lower())

    def test_one_listener_sip_by_b_in_turn_sixteen(self):
        v = fixture(self.ID)
        r = v["race"]
        self.assertEqual((r["set"], r["cup"]), (self.SET, "B"))
        l16 = r["voiceover"][15]
        self.assertEqual(l16["speaker"], "A")
        self.assertEqual(len(r["sips"]), 1)
        self.assertTrue(l16["at"] <= r["sips"][0] <= l16["at"] + l16["dur"])
        self.assertEqual(race_studio.sip_failures(v), [])

    def test_set_and_content_rule(self):
        tsx = (ROOT / "src" / "templates" / "race" / self.TSX).read_text(encoding="utf-8")
        self.assertIn("CoachFlow", tsx)
        self.assertIn(f'r.set === "{self.SET}"', (ROOT / "src" / "templates" / "race" / "DarkLamp.tsx").read_text(encoding="utf-8"))
        self.assertIn(f'"{self.ID}": darkLamp', (ROOT / "src" / "templates" / "race" / "RaceStudio.tsx").read_text(encoding="utf-8"))
        v = fixture(self.ID)
        self.assertTrue(v["race"]["music"]["official"])
        self.assertEqual(race_studio.music_pool_failures(v), [])
        social = (ROOT / "config" / "social" / f"{self.ID}.txt").read_text(encoding="utf-8")
        for head in ("TITLE", "CAPTION", "DESCRIPTION", "HASHTAGS", "PINNED COMMENT"):
            self.assertIn(head, social)
        self.assertNotIn("#shorts", social.lower())
        blob = " ".join(l["text"].lower() for l in v["race"]["voiceover"]) + " " + social.lower()
        for word in ("coffee", "blood", "$", "episode", "part 1"):  # no drink named, the violence / money gates, no numbering
            self.assertNotIn(word, blob)

    def test_gate_one_on_the_clip_transcript(self):
        g = importlib.util.spec_from_file_location(f"g1{self.SET}", ROOT / "scripts" / "gate1_dialogue_check.py")
        g1 = importlib.util.module_from_spec(g)
        g.loader.exec_module(g1)
        gd = importlib.util.spec_from_file_location(f"dg{self.SET}", ROOT / "scripts" / "dialogue-gates.py")
        gates = importlib.util.module_from_spec(gd)
        gd.loader.exec_module(gates)
        script = json.loads((ROOT / "config" / "dark-lamp" / f"{self.ID}.json").read_text(encoding="utf-8"))
        self.assertEqual(gates.pretts(script), [])
        locked = json.loads((ROOT / "config" / "locked" / f"{self.ID}.json").read_text(encoding="utf-8"))
        heard = json.loads((ROOT / "docs" / "qa" / f"{self.ID}-whisper.json").read_text(encoding="utf-8"))
        self.assertEqual(g1.check(locked, heard)[0], [])


class VideoFourteenArcadeTests(DavidQueueTwoMixin, unittest.TestCase):
    """#14 cg-none-of-my-business-claude (DhOc5DQy2Zq): the hero's den, a neon CoachFlow sign, the arcade cabinet that
    asks for player 2 and flashes READY! as the last line ends."""
    ID, REF, SET, TSX = "cg-none-of-my-business-claude", "DhOc5DQy2Zq", "arcade", "Arcade.tsx"
    HOOK, PAYOFF = ("interest in other people's lives",), ("player two",)


class VideoFifteenDinerTests(DavidQueueTwoMixin, unittest.TestCase):
    """#15 cg-one-clear-sentence-claude (DhQ-WNQSlN6): a late-night diner, a CoachFlow menu board, the window neon flips
    from OPEN to CLOSED as the last line ends."""
    ID, REF, SET, TSX = "cg-one-clear-sentence-claude", "DhQ-WNQSlN6", "diner", "Diner.tsx"
    HOOK, PAYOFF = ("direct communication", "one clear sentence"), ("delete your number", "groceries")


class VideoSixteenDeadlineTests(DavidQueueTwoMixin, unittest.TestCase):
    """#16 cg-four-hours-left-claude (DhQuVQTSunz): the spotless study before a deadline, a CoachFlow plan board, the
    blank page fills with "Chapter 1" as the hero finally starts."""
    ID, REF, SET, TSX = "cg-four-hours-left-claude", "DhQuVQTSunz", "deadline", "Deadline.tsx"
    HOOK, PAYOFF = ("perfectionist", "procrastinator"), ("four hours", "now")


class VideoSeventeenFamilyTests(DavidQueueTwoMixin, unittest.TestCase):
    """#17 cg-six-times-claude (DhIpzMesSkl): the family dining room after a birthday dinner, THE CoachFlow FAMILY house
    sign, the red balloon pops as the last line ends."""
    ID, REF, SET, TSX = "cg-six-times-claude", "DhIpzMesSkl", "family", "Family.tsx"
    HOOK, PAYOFF = ("fascinating",), ("why are we even having this conversation",)


class ConvoQueueMixin(DavidQueueTwoMixin):
    """#18+ (Meta Muse's FOR CLAUDE CODE queue, Daily Brief Dec 24 2026 6:25 AM PKT): @davi87dp monologues built to the same
    Peak 120 s standard on the owner's VISUAL SPLIT convo set, each on one of the 8 backgrounds (Outdoor.tsx)."""
    SET, TSX, SCENE = "convo", "Outdoor.tsx", ""

    def test_convo_scene(self):
        v = fixture(self.ID)
        self.assertEqual(v["race"]["scene"], self.SCENE)
        self.assertIn(f'"{self.SCENE}"', (ROOT / "src" / "templates" / "race" / "Outdoor.tsx").read_text(encoding="utf-8"))


class VideoEighteenDeadBusTests(ConvoQueueMixin, unittest.TestCase):
    """#18 cg-long-story-short-claude (DhT7rWDMA7y): the fourteen-minute voice note on the roof of the dead bus; the hero's
    minute twelve said dinner was already paid for."""
    ID, REF, SCENE = "cg-long-story-short-claude", "DhT7rWDMA7y", "dead-bus"
    HOOK, PAYOFF = ("sorry", "another ten"), ("minute twelve", "dinner")


class VideoNineteenRailwayTests(ConvoQueueMixin, unittest.TestCase):
    """#19 cg-hour-away-claude (DhTIjQlyjLc): the hour-long commute at the end of the railway; the calm commuter leaves the
    day's problems on the highway."""
    ID, REF, SCENE = "cg-hour-away-claude", "DhTIjQlyjLc", "railway-end"
    HOOK, PAYOFF = ("i like it here",), ("highway",)


class VideoTwentyEmptyPageTests(unittest.TestCase):
    """#20 cg-empty-page-claude (owner NON-STOP delivery, Dec 24 2026 3:33 PM PKT): the next clean general reference,
    @heart41369 DhQtxTtT5ne, already a two-person talk, adapted 1-to-1 at a reference-matched runtime on the convo set
    (water-tower), with the reference's praying beat reworded (zero religion)."""
    ID = "cg-empty-page-claude"

    def test_reference_matched_one_to_one(self):
        v = fixture(self.ID)
        self.assertEqual(v["reference"]["id"], "DhQtxTtT5ne")
        self.assertEqual(race_studio.runtime_failures(v), [])
        r = v["race"]
        self.assertEqual((r["set"], r["scene"], r["cup"]), ("convo", "water-tower", "B"))
        lines = r["voiceover"]
        self.assertEqual(len(lines), 24)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        self.assertLessEqual(max(len(l["text"].split()) for l in lines), 28)
        self.assertIn("plans", lines[0]["text"].lower())
        self.assertIn("pick up", lines[-1]["text"].lower())
        self.assertGreaterEqual(r["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        self.assertTrue(r["music"]["official"])
        self.assertEqual(race_studio.sip_failures(v), [])

    def test_zero_religion_and_clean_social(self):
        v = fixture(self.ID)
        social = (ROOT / "config" / "social" / f"{self.ID}.txt").read_text(encoding="utf-8")
        blob = " ".join(l["text"].lower() for l in v["race"]["voiceover"]) + " " + social.lower()
        for word in ("pray", "god", "church", "christmas", "#shorts", "episode"):
            self.assertNotIn(word, blob)
        for head in ("TITLE", "CAPTION", "DESCRIPTION", "HASHTAGS", "PINNED COMMENT"):
            self.assertIn(head, social)


class VideoTwentyOneMoonLightTests(unittest.TestCase):
    """#21 cg-moon-light-claude (owner NON-STOP delivery, Dec 24 2026 3:33 PM PKT): the next clean general reference,
    @heart41369 DhN_kzSRz0C, already a two-person talk, adapted 1-to-1 at a reference-matched runtime on the convo set
    (snow-lamp, which now carries the moon of the reference's "look up" beat)."""
    ID = "cg-moon-light-claude"

    def test_reference_matched_one_to_one(self):
        v = fixture(self.ID)
        self.assertEqual(v["reference"]["id"], "DhN_kzSRz0C")
        self.assertEqual(race_studio.runtime_failures(v), [])
        r = v["race"]
        self.assertEqual((r["set"], r["scene"], r["cup"]), ("convo", "snow-lamp", "B"))
        lines = r["voiceover"]
        self.assertEqual(len(lines), 22)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        self.assertLessEqual(max(len(l["text"].split()) for l in lines), 28)
        self.assertIn("sun", lines[0]["text"].lower())
        self.assertEqual(lines[14]["text"], "The moon.")
        self.assertIn("your house or mine", lines[-1]["text"].lower())
        self.assertGreaterEqual(r["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        self.assertTrue(r["music"]["official"])
        self.assertEqual(race_studio.sip_failures(v), [])

    def test_moon_in_the_snow_lamp_scene_and_clean_social(self):
        tsx = (ROOT / "src" / "templates" / "race" / "Outdoor.tsx").read_text(encoding="utf-8")
        snow = tsx[tsx.index("const SnowBack"):tsx.index("const SnowFront")]
        self.assertIn("the moon over the wood", snow)
        v = fixture(self.ID)
        social = (ROOT / "config" / "social" / f"{self.ID}.txt").read_text(encoding="utf-8")
        blob = " ".join(l["text"].lower() for l in v["race"]["voiceover"]) + " " + social.lower()
        for word in ("pray", "god", "church", "christmas", "#shorts", "episode"):
            self.assertNotIn(word, blob)
        for head in ("TITLE", "CAPTION", "DESCRIPTION", "HASHTAGS", "PINNED COMMENT"):
            self.assertIn(head, social)


class VideoTwentyTwoNeverLeftTests(unittest.TestCase):
    """#22 cg-never-left-claude (owner NON-STOP delivery, Dec 24 2026 3:33 PM PKT): @heart41369 DhTicOczd3E, already a
    two-person talk, adapted 1-to-1 at a reference-matched runtime on the convo set (lighthouse), zero drinks."""
    ID = "cg-never-left-claude"

    def test_reference_matched_one_to_one(self):
        v = fixture(self.ID)
        self.assertEqual(v["reference"]["id"], "DhTicOczd3E")
        self.assertEqual(race_studio.runtime_failures(v), [])
        r = v["race"]
        self.assertEqual((r["set"], r["scene"], r["cup"]), ("convo", "lighthouse", "B"))
        lines = r["voiceover"]
        self.assertEqual(len(lines), 24)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        self.assertLessEqual(max(len(l["text"].split()) for l in lines), 28)
        self.assertIn("who shows up", lines[0]["text"].lower())
        self.assertEqual(lines[-1]["text"], "Put it in pen.")
        self.assertGreaterEqual(r["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        self.assertTrue(r["music"]["official"])
        self.assertEqual(race_studio.sip_failures(v), [])

    def test_zero_drinks_and_clean_social(self):
        v = fixture(self.ID)
        social = (ROOT / "config" / "social" / f"{self.ID}.txt").read_text(encoding="utf-8")
        blob = " ".join(l["text"].lower() for l in v["race"]["voiceover"]) + " " + social.lower()
        for word in ("coffee", "tea", "pray", "god", "church", "christmas", "#shorts", "episode"):
            self.assertNotIn(f" {word} ", f" {blob} ")
        for head in ("TITLE", "CAPTION", "DESCRIPTION", "HASHTAGS", "PINNED COMMENT"):
            self.assertIn(head, social)


class VideoTwentyThreePretendTests(unittest.TestCase):
    """#23 cg-pretend-you-hate-me-claude (Meta Muse FOR CLAUDE CODE upload Dec 25 2026, 6:13 AM PKT): the one-person
    @davi87dp reference DhVxOjaSwr5 on the owner's Peak 120 s two-person standard, convo set (unfinished-bridge)."""
    ID = "cg-pretend-you-hate-me-claude"

    def test_peak_standard_from_the_reference(self):
        v = fixture(self.ID)
        self.assertEqual(race_studio.runtime_failures(v), [])
        r = v["race"]
        self.assertEqual((r["set"], r["scene"], r["cup"]), ("convo", "unfinished-bridge", "A"))
        lines = r["voiceover"]
        self.assertTrue(20 <= len(lines) <= 24)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        words = sum(len(l["text"].split()) for l in lines)
        self.assertTrue(260 <= words <= 310, words)
        self.assertLessEqual(max(len(l["text"].split()) for l in lines), 28)
        self.assertIn("pretend you hate me", lines[0]["text"].lower())
        self.assertIn("pasta", lines[-1]["text"].lower())
        self.assertGreaterEqual(r["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        self.assertTrue(r["music"]["official"])
        self.assertEqual(race_studio.sip_failures(v), [])
        sip_line = next(i for i, l in enumerate(lines, 1) if l["at"] <= r["sips"][0] <= l["at"] + l["dur"])
        self.assertEqual(sip_line, 16)

    def test_clean_social(self):
        v = fixture(self.ID)
        social = (ROOT / "config" / "social" / f"{self.ID}.txt").read_text(encoding="utf-8")
        blob = " ".join(l["text"].lower() for l in v["race"]["voiceover"]) + " " + social.lower()
        for word in ("coffee", "beer", "wine", "pray", "god", "church", "christmas", "#shorts", "episode"):
            self.assertNotIn(f" {word} ", f" {blob} ")
        for head in ("TITLE", "CAPTION", "DESCRIPTION", "HASHTAGS", "PINNED COMMENT"):
            self.assertIn(head, social)


class VideoTwentyFourSameRiverTests(unittest.TestCase):
    """#24 cg-same-river-claude (Meta Muse general reference upload Dec 25 2026): the two-person @heart41369 reference
    DhIoX08zDbq adapted 1-to-1 at a reference-matched 78 s, convo set (fog-boat, on the water of the river beat)."""
    ID = "cg-same-river-claude"

    def test_reference_matched_one_to_one(self):
        v = fixture(self.ID)
        self.assertEqual(race_studio.runtime_failures(v), [])
        r = v["race"]
        self.assertEqual((r["set"], r["scene"], r["cup"]), ("convo", "fog-boat", "B"))
        self.assertLessEqual(abs(r["seconds"] - v["reference"]["seconds"]), 3.0)
        lines = r["voiceover"]
        self.assertEqual(len(lines), 22)
        self.assertTrue(all(a["speaker"] != b["speaker"] for a, b in zip(lines, lines[1:])))
        self.assertLessEqual(max(len(l["text"].split()) for l in lines), 28)
        self.assertIn("used to be", lines[0]["text"])
        self.assertTrue(any("same river twice" in l["text"] for l in lines))
        self.assertIn("proud of who you became", lines[-1]["text"])
        self.assertGreaterEqual(r["seconds"] - (lines[-1]["at"] + lines[-1]["dur"]), 2.0)
        self.assertTrue(r["music"]["official"])
        self.assertEqual(race_studio.sip_failures(v), [])

    def test_clean_social(self):
        v = fixture(self.ID)
        social = (ROOT / "config" / "social" / f"{self.ID}.txt").read_text(encoding="utf-8")
        blob = " ".join(l["text"].lower() for l in v["race"]["voiceover"]) + " " + social.lower()
        for word in ("coffee", "beer", "wine", "pray", "god", "church", "christmas", "healing", "#shorts", "episode"):
            self.assertNotIn(f" {word} ", f" {blob} ")
        for head in ("TITLE", "CAPTION", "DESCRIPTION", "HASHTAGS", "PINNED COMMENT"):
            self.assertIn(head, social)


class ConvoSceneSetTests(unittest.TestCase):
    """The "convo" set (#18+, owner VISUAL SPLIT, Dec 23 2026, 12:35 PM PKT): the 8 "Two Person Convo Scenes" backgrounds
    redrawn without silhouettes (Outdoor.tsx), the same seated stickman rig, CoachFlow in every scene, sips kept."""

    SCENES = ["fog-boat", "unfinished-bridge", "dead-bus", "stepwell", "snow-lamp", "water-tower", "lighthouse", "railway-end"]

    def setUp(self):
        self.tsx = (ROOT / "src" / "templates" / "race" / "Outdoor.tsx").read_text(encoding="utf-8")
        self.dl = (ROOT / "src" / "templates" / "race" / "DarkLamp.tsx").read_text(encoding="utf-8")

    def test_all_eight_scenes_with_geometry(self):
        listed = re.search(r"CONVO_SCENES = \[(.*?)\] as const", self.tsx, re.S).group(1)
        self.assertEqual(re.findall(r'"([a-z-]+)"', listed), self.SCENES)
        for sc in self.SCENES:
            m = re.search(r'"?%s"?: \{ ledge: (\d+), k: ([\d.]+),' % re.escape(sc), self.tsx)
            self.assertIsNotNone(m, sc)
            ledge, k = int(m.group(1)), float(m.group(2))
            self.assertLessEqual(ledge, 1300, f"{sc}: the figures must sit clear of the caption band (y 1440)")
            self.assertGreaterEqual(ledge - (1180 - 720) * k, 430, f"{sc}: heads below the HUD band")

    def test_coachflow_in_every_scene_and_no_silhouette_pack(self):
        backs = [b for b in re.findall(r"const (\w+Back): React\.FC", self.tsx) if b != "ConvoBack"]
        self.assertEqual(len(backs), 8)
        for name in backs:
            body = re.search(r"const %s: React\.FC.*?\n\};\n" % name, self.tsx, re.S).group(0)
            self.assertIn("<Sign", body, f"{name} has no CoachFlow signage")
        self.assertNotIn(".jpg", self.tsx)  # redrawn, never the reference images with the two silhouetted men

    def test_same_rig_and_sips(self):
        self.assertIn('r.set === "convo"', self.dl)
        self.assertIn("ConvoBack", self.dl)
        self.assertIn('r.set !== "convo") return [];', self.dl)  # sip + mug-down SFX still play
        self.assertIn("convo", race_studio.sip_failures.__code__.co_consts + tuple(
            c for k in race_studio.sip_failures.__code__.co_consts if isinstance(k, tuple) for c in k))
        fx = importlib.util.spec_from_file_location("dlf", ROOT / "scripts" / "dark-lamp-fixture.py")
        dlf = importlib.util.module_from_spec(fx)
        fx.loader.exec_module(dlf)
        self.assertIn("convo", dlf.SIP_SETS)


class GateOneDialogueCheckTests(unittest.TestCase):
    """scripts/gate1_dialogue_check.py (owner directive, Dec 22 2026, 1:25 PM PKT)."""

    def setUp(self):
        g = importlib.util.spec_from_file_location("g1", ROOT / "scripts" / "gate1_dialogue_check.py")
        self.g1 = importlib.util.module_from_spec(g)
        g.loader.exec_module(self.g1)

    def test_video_seven_passes_on_its_whisper_transcript(self):
        locked = json.loads((ROOT / "config" / "locked" / "cg-talking-to-future-self-claude.json").read_text(encoding="utf-8"))
        heard = json.loads((ROOT / "docs" / "qa" / "cg-talking-to-future-self-claude-whisper.json").read_text(encoding="utf-8"))
        fails, _ = self.g1.check(locked, heard)
        self.assertEqual(fails, [])

    def test_each_rule_fails(self):
        sc = lambda i, who, text: {"scene_id": f"{i:02d}", "speaker": who, "tts_text": text}
        ok = [sc(1, "A", "Where were you last night?"), sc(2, "B", "Out walking. Just walking.")]
        heard = {"text": "Where were you last night? Out walking. Just walking."}
        self.assertEqual(self.g1.check({"scenes": ok}, heard)[0], [])
        cases = [
            [sc(1, "A", "Hello there friend.")],                                            # one turn
            [ok[0], sc(2, "Z", "Out walking. Just walking.")],                               # unknown speaker
            [ok[0], sc(2, "B", " ".join(["word"] * 29))],                                   # turn over 28 words
            [ok[0], ok[1], sc(3, "A", "Where were you last night?")],                        # duplicate line
            [ok[0], sc(2, "B", "I was at church.")],                                         # banned word
        ]
        for scenes in cases:
            text = " ".join(s["tts_text"] for s in scenes)
            self.assertTrue(self.g1.check({"scenes": scenes}, {"text": text})[0], scenes)
        self.assertTrue(self.g1.check({"scenes": ok}, {"text": "Where were you? Out."})[0])  # Whisper match < 0.96

    def test_pre_rule_deliveries_are_listed_and_ci_runs_the_check(self):
        legacy = json.loads((ROOT / "config" / "dialogue-gates-legacy.json").read_text(encoding="utf-8"))
        self.assertEqual(set(legacy["delivered_before_gate1_check"]),
                         {"cg-parents-fighting-claude", "cg-first-year-without-him-claude", "cg-always-sorry-first-claude"})
        wf = (ROOT / ".github" / "workflows" / "dialogue-gates.yml").read_text(encoding="utf-8")
        self.assertIn("scripts/gate1_dialogue_check.py", wf)
        self.assertIn("delivered_before_gate1_check", wf)
