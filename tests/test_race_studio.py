"""Race & elimination studio (user, 2026-12-03): zero-voice multi-competitor race videos, one per 6-hour slot.
Run: python3 -m unittest discover -s tests -v
"""
import contextlib
import io
import datetime as dt
import importlib.util
import json
import random
from unittest import mock
import math
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest import mock
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import race_studio as rs  # noqa: E402
import upload_meta  # noqa: E402

spec = importlib.util.spec_from_file_location("gen", ROOT / "scripts" / "auto-generate-daily.py")
gen = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gen)
read = lambda p: (ROOT / p).read_text(encoding="utf-8")
RACE_DIR = "src/templates/race"


def sample(layout, k=0, used=None):
    got = gen.race_video(used or [], f"20990101-{k % 6 * 4:02d}", [layout], extra=k)
    assert got, f"{layout} sample {k} failed"
    return got


def camera(race, times, pos, wide=(540, 905)):
    """Evaluates the real TypeScript camera (src/templates/race/spec.ts) with Node's type stripping."""
    js = (f"import('{(ROOT / RACE_DIR / 'spec.ts').as_uri()}').then((m) => {{ const r = {json.dumps(race)}; const P = {json.dumps(pos)};"
          f" const out = {json.dumps(times)}.map((t) => m.cameraAt(r, Math.round(t * 30), (i) => ({{ x: P[i][0], y: P[i][1] }}),"
          f" () => ({{ x: {wide[0]}, y: {wide[1]} }}))); console.log(JSON.stringify(out)); }});")
    r = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "-e", js], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return json.loads(r.stdout.strip().splitlines()[-1])


class RaceVideoTests(unittest.TestCase):
    def test_every_layout_builds_checked_videos(self):
        counts = {"barbell-elimination": (4, 4), "pullup-bar-endurance": (3, 3), "rope-climb-race": (4, 5), "mountain-climb-race": (3, 4), "escape-chase": (4, 4), "smart-vs-hard": (2, 2),
                  "the-mine": (4, 4), "build-with-haters": (4, 4)}
        for layout in rs.LAYOUTS:
            for k in range(12):
                video, res, entry = sample(layout, k)
                r = video["race"]
                self.assertTrue(gen.passed(res), (layout, k, res))
                self.assertTrue(18 <= r["seconds"] <= 22, r["seconds"])  # v3 (user, 2026-12-07): 18–22 s
                self.assertLessEqual(r["seconds"] - r["prompt_at"], 1.0 + 1e-9)  # the prompt holds ≤ 1.0 s
                lo, hi = counts[layout]
                self.assertTrue(lo <= len(r["racers"]) <= hi)
                self.assertEqual(sum(1 for x in r["racers"] if x.get("winner")), 1)
                outs = sorted(x["out"] for x in r["racers"] if "out" in x)
                self.assertTrue(all(b - a >= 4.0 for a, b in zip(outs, outs[1:])), outs)  # each close-up lands cleanly
                self.assertEqual(video["voice"], "none")  # zero voiceover
                self.assertTrue(all(len(x.get("callout", "a b").split()) <= 3 for x in r["racers"]))
                self.assertTrue(all(len(b["text"].split()) <= 3 for x in r["racers"] for b in x.get("bubbles", [])))

    def test_pullup_has_the_time_jumps_and_the_burnout_story(self):
        video, _, _ = sample("pullup-bar-endurance")
        r = video["race"]
        self.assertEqual([e["card"] for e in r["events"]], ["30 DAYS LATER", "100 DAYS LATER", "365 DAYS LATER"])
        self.assertEqual({x["role"] for x in r["racers"]}, {"quitter", "burnout", "steady"})
        self.assertTrue({e["weather"] for e in r["events"]} & {"rain", "snow"})
        self.assertEqual(next(x for x in r["racers"] if x.get("winner"))["role"], "steady")

    def test_barbell_ends_on_the_mystery_holder(self):
        video, _, _ = sample("barbell-elimination")
        r = video["race"]
        w = next(x for x in r["racers"] if x.get("winner"))
        self.assertEqual((w["name"], w.get("mystery")), ("???", True))
        self.assertEqual(sum(1 for x in r["racers"] if "out" in x), 3)
        self.assertIn("???", r["end_prompt"])

    def test_rope_and_mountain_stories(self):
        rope, _, _ = sample("rope-climb-race")
        roles = [x["role"] for x in rope["race"]["racers"]]
        self.assertEqual(sorted(roles), ["burnout", "comeback", "rival", "surge"])  # v3: the rival slips and is passed late by ???
        self.assertTrue(next(x for x in rope["race"]["racers"] if x.get("winner")).get("mystery"))  # vs ??? (user, 2026-12-07)
        mtn, _, _ = sample("mountain-climb-race")
        self.assertIn("false_peak", mtn["race"])
        self.assertEqual(mtn["race"]["racers"][-1]["role"], "falsepeak")  # right-hand route crosses the false peak
        self.assertEqual(next(x for x in mtn["race"]["racers"] if x.get("winner"))["role"], "comeback")


class RetentionStudyRuleTests(unittest.TestCase):
    """CLAUDE.md "Retention & creative study rules" (user, 2026-12-03)."""

    def test_a_plot_twist_at_least_every_6_seconds(self):
        for layout in rs.LAYOUTS:
            for k in range(12):
                r = sample(layout, k)[0]["race"]
                twists = sorted([x[k] for x in r["racers"] for k in ("out", "slip") if k in x] + [e["at"] for e in r.get("events", [])]
                                + [r["finish"], r["prompt_at"]] + ([r["false_peak"]] if r.get("false_peak") else [])
                                + [r[k] for k in ("tool_at", "overtake") if r.get(k)])  # smart-vs-hard: the tool snap + the overtake
                gaps = [b - a for a, b in zip([0.0] + twists, twists)]
                self.assertLessEqual(max(gaps), 6.0 + 1e-9, (layout, k, twists))

    def test_every_race_has_a_fake_out(self):
        for layout in rs.LAYOUTS:
            r = sample(layout)[0]["race"]
            fake = any(x.get("role") in ("surge", "burnout", "falsepeak", "rival", "hater") for x in r["racers"]) or any(x.get("mystery") and x.get("winner") for x in r["racers"])
            self.assertTrue(fake, layout)

    def test_the_gate_rejects_a_slow_or_smooth_race(self):
        video = sample("rope-climb-race")[0]
        slow = json.loads(json.dumps(video))
        for x in slow["race"]["racers"]:
            if "out" in x:
                x["out"] += 2.5  # first crash at ~8 s: too long a quiet stretch
        res = rs.check(slow, [], gen.safety_failures)
        self.assertTrue(any("without a twist" in m for m in res["structure"]), res["structure"])
        smooth = json.loads(json.dumps(video))
        for x in smooth["race"]["racers"]:
            if not x.get("winner"):
                x["role"] = "loser"
            x.pop("mystery", None)
        self.assertTrue(any("fake-out" in m for m in rs.check(smooth, [], gen.safety_failures)["structure"]))

    def test_the_debate_prompt_is_one_clean_line(self):
        for prompts in rs.PROMPTS.values():
            for p in prompts:
                self.assertTrue(rs.fits_lines(p, 60, lines=1), p)
        fx = read(f"{RACE_DIR}/fx.tsx")
        self.assertIn('whiteSpace: "nowrap"', fx[fx.index("export const EndPrompt"):fx.index("export const shakeAt")])


class CameraTests(unittest.TestCase):
    def test_every_layout_is_one_fixed_wide_shot(self):
        """Owner live bug report via Gemini (Dec 10, 1:55 PM PKT: a rope auto-rotation Short still zoomed): every layout —
        auto-rotation included — is one fixed 1× wide shot. It never zooms, at the fails, the resets or the finale."""
        style = node("spec.ts", "return m.CAM_STYLE;")
        self.assertEqual(set(style), set(node("spec.ts", "return m.RACE_LAYOUTS;")))
        for layout, st in style.items():
            self.assertEqual((st["close"], st["win"], st["wideZ"], st.get("maxZ"), st.get("tease"), st.get("fixed")), (1, 1, 1, 1, 1, True), layout)
        for layout in rs.LAYOUTS:
            r = sample(layout)[0]["race"]
            pos = [[250 + 180 * i, 1170] for i in range(len(r["racers"]))]
            times = [k / 4 for k in range(int(r["seconds"] * 4) + 1)]
            self.assertEqual({round(c["z"], 6) for c in camera(r, times, pos)}, {1.0}, layout)


class ZeroZoomGuardTests(unittest.TestCase):
    def test_every_template_renders_at_scale_1_on_every_frame(self):
        """Owner escalation via Gemini (Dec 10, 1:56 PM PKT): zoom must never slip back in. Every layout's real camera is
        sampled on every 60 fps frame of 3 videos each; the scale is exactly 1.0 (no zoom, no push-in) throughout."""
        style = node("spec.ts", "return m.CAM_STYLE;")
        self.assertLessEqual(set(rs.LAYOUTS), set(style))
        for layout, st in style.items():
            self.assertTrue(st.get("fixed"), layout)
            for key in ("close", "win", "wideZ", "maxZ", "tease"):
                self.assertEqual(st.get(key, 1), 1, (layout, key))
        for layout in rs.LAYOUTS:
            for k in range(3):
                r = sample(layout, k)[0]["race"]
                n = len(r["racers"])
                times = [f / 60 for f in range(int(r["seconds"] * 60) + 1)]
                zs = {round(c["z"], 9) for c in camera(r, times, [[200 + 680 * i / max(1, n - 1), 900] for i in range(n)], wide=(540, 850))}
                self.assertEqual(zs, {1}, (layout, k))


class FixedCameraContinuityTests(unittest.TestCase):
    """Codex QA FAIL of PR #55 (Dec 10, 2:12 PM PKT): under the fixed 1× shot the mountain camera jumped ~45 px in one frame at
    the first fail, and the HUD / Zone C scrim vanished ((1−1)/(1−1) = NaN in rgba)."""

    def test_the_real_camera_moves_at_most_12_px_between_60_fps_frames(self):
        races = [T_race for layout in rs.LAYOUTS for T_race in (sample(layout, k)[0]["race"] for k in range(3))]
        res = run_bundled(f"""
import {{ KITS }} from "{(ROOT / RACE_DIR / 'RaceStudio.tsx').as_posix()}";
import {{ cameraAt }} from "{(ROOT / RACE_DIR / 'spec.ts').as_posix()}";
const R: any[] = {json.dumps(races)}; const out: any[] = [];
for (const r of R) {{ const kit: any = (KITS as any)[r.layout]; let prev: any = null, mx = 0, at = 0;
  for (let k = 0; k <= Math.round(r.seconds * 60); k++) {{
    const c = cameraAt(r, k / 2, (i: number, t: number) => kit.pos(r, i, t), (t: number) => kit.wide(r, t), kit.world?.(r));
    if (prev) {{ const d = Math.max(Math.abs(c.x - prev.x), Math.abs(c.y - prev.y)); if (d > mx) {{ mx = d; at = k / 60; }} }}
    prev = c; }}
  out.push([r.layout, mx, at]); }}
console.log(JSON.stringify(out));
""")
        for layout, mx, at in res:
            self.assertLessEqual(mx, 12, (layout, mx, at))

    def test_a_dropped_racer_fades_out_of_the_follow_target(self):
        spec = read(f"{RACE_DIR}/spec.ts")
        self.assertIn("export const followFade = ", spec)
        for f in ("Rope.tsx", "Mountain.tsx", "Mine.tsx", "Haters.tsx"):
            self.assertIn("followFade(r, ", read(f"{RACE_DIR}/{f}"), f)

    def test_the_scrim_is_finite_on_fixed_layouts_and_kept_off_only_where_it_was(self):
        studio = read(f"{RACE_DIR}/RaceStudio.tsx")
        self.assertIn("const busy = span > 1e-6 ? clamp((cam.z - camStyle(r).wideZ) / span) : 0;", studio)
        self.assertIn('new Set(["escape-chase", "timing-gates", "puck-target", "stone-roll", "stair-climb", "street-montage", "shredder-lanes"])', studio)
        self.assertIn("{scrim && <AbsoluteFill", studio)


class NoPlaceholderTitleTests(unittest.TestCase):
    def test_no_question_mark_placeholder_in_any_title(self):
        """Owner live bug report via Gemini (Dec 10, 1:55 PM PKT): auto-rotation titles carry concrete stakes, never "???"."""
        for layout, titles in rs.TITLES.items():
            for title in titles:
                self.assertNotIn("???", title, layout)
        used = []
        for k in range(36):
            v, res, e = gen.race_video(used, f"20990301-{(k % 6) * 4:02d}" if k < 6 else f"209903{k // 6 + 1:02d}-{(k % 6) * 4:02d}")
            self.assertNotIn("???", v["upload_meta"]["title"], v["id"])
            used.append(e)
        self.assertTrue(upload_meta.validate_race({"title": "Ego vs ???: Who Wins? #shorts", "description": "a\nWho did you pick? #shorts #motivation #discipline #mindset #stickman",
                                                   "tags": ["shorts", "motivation", "discipline", "mindset", "stickman"], "pinned_comment": "Who did you pick before the end?"}))


class RotationAndSlotTests(unittest.TestCase):
    def test_slot_keys_are_6_hour_blocks_at_03_09_15_21_pkt(self):
        """Owner, Dec 11 2026: 4 videos a day at 03:00 / 09:00 / 15:00 / 21:00 PKT = slots starting 22 / 04 / 10 / 16 UTC."""
        at = lambda d, h, m: dt.datetime(2026, 12, d, h, m, tzinfo=dt.timezone.utc)
        self.assertEqual(rs.slot_key(at(3, 4, 0)), "20261203-04")     # 09:00 PKT
        self.assertEqual(rs.slot_key(at(3, 9, 59)), "20261203-04")
        self.assertEqual(rs.slot_key(at(3, 10, 0)), "20261203-10")    # 15:00 PKT
        self.assertEqual(rs.slot_key(at(3, 16, 41)), "20261203-16")   # 21:00 PKT (the :41 backup run lands in the same slot)
        self.assertEqual(rs.slot_key(at(3, 22, 0)), "20261203-22")    # 03:00 PKT on the 4th
        self.assertEqual(rs.slot_key(at(4, 3, 59)), "20261203-22")    # still the previous day's 22 slot
        self.assertEqual(rs.slot_key(dt.datetime(2027, 1, 1, 1, 0, tzinfo=dt.timezone.utc)), "20261231-22")
        day = {rs.slot_key(at(4, h, 7)) for h in range(24)}
        self.assertEqual(day, {"20261203-22", "20261204-04", "20261204-10", "20261204-16", "20261204-22"})
        self.assertEqual(len({rs.slot_key(at(4, 0, 0) + dt.timedelta(minutes=15 * k)) for k in range(96)}), 5)  # 4 a day + the edge

    def test_slot_gate_lets_each_slot_render_once(self):
        hist = {"used": [{"format": "race", "slot": "20261203-12", "video_id": "barbell-x-20261203-12", "source": "daily"}]}
        def go(slot, force=None):
            with tempfile.TemporaryDirectory() as tmp:
                out = Path(tmp) / "o"
                env_old = {k: os.environ.get(k) for k in ("GITHUB_OUTPUT", "FORCE", "GITHUB_STEP_SUMMARY")}
                os.environ["GITHUB_OUTPUT"] = str(out)
                os.environ.pop("GITHUB_STEP_SUMMARY", None)
                os.environ.pop("FORCE", None) if force is None else os.environ.__setitem__("FORCE", force)
                try:
                    import contextlib, io
                    with contextlib.redirect_stdout(io.StringIO()):
                        gen.cmd_made_slot(hist, slot)
                finally:
                    for k, v in env_old.items():
                        os.environ.pop(k, None) if v is None else os.environ.__setitem__(k, v)
                return out.read_text().strip()
        self.assertEqual(go("20261203-12"), "go=false")          # this slot is done (an old 4-hour key still counts)
        self.assertEqual(go("20261203-16"), "go=true")           # the next slot renders
        self.assertEqual(go("20261203-12", "true"), "go=true")   # manual run with 'force'

    def test_30_slots_rotate_layouts_without_repeats(self):
        sim, last = [], None
        t0 = dt.datetime(2099, 1, 1, tzinfo=dt.timezone.utc)
        for k in range(30):
            slot = rs.slot_key(t0 + dt.timedelta(hours=rs.SLOT_HOURS * k))
            video, res, entry = gen.race_video(sim, slot)
            self.assertNotEqual(entry["layout"], last)  # never the same layout twice in a row
            self.assertNotIn(entry["key"], [h["key"] for h in sim])  # a cast never repeats
            if entry["winner"] not in ("???", ""):  # stories have no winner
                self.assertNotIn(entry["winner"], [h["winner"] for h in sim[-rs.WINNER_WINDOW:]])  # 7-video cooldown
            self.assertTrue(video["id"].endswith(slot))  # one file name per slot
            sim.append(entry)
            last = entry["layout"]
        self.assertEqual({h["layout"] for h in sim} - set(rs.STORIES), set(rs.ACTIVE))  # v3: barbell / pull-up paused (user, 2026-12-07)


class RaceMetadataTests(unittest.TestCase):
    def test_bet_titles_two_line_description_five_tags_and_pick_question(self):
        for layout in rs.LAYOUTS:
            for k in range(8):
                video, _, _ = sample(layout, k)
                m = video["upload_meta"]
                self.assertEqual(upload_meta.validate_race(m), [], m)
                self.assertTrue(m["title"].endswith(" #shorts") and len(m["title"]) < 65, m["title"])
                self.assertNotRegex(m["title"], r"!|\b(?:explained|problem|bias|theory)\b")
                lines = m["description"].split("\n")
                self.assertEqual(len(lines), 2)
                self.assertTrue(lines[1].endswith("#shorts #motivation #discipline #mindset #stickman"))
                self.assertEqual(m["tags"], ["shorts", "motivation", "discipline", "mindset", "stickman"])
                self.assertTrue(m["pinned_comment"].endswith("?"))
                if not video["race"].get("script"):  # Experiment A's approved pins are reflection questions (ExperimentAPackTests)
                    self.assertRegex(m["pinned_comment"].lower(), r"pick|bet|win|which one|guess")

    def test_licence_line_passes_the_drive_delivery(self):
        video, res, entry = sample("barbell-elimination")
        with tempfile.TemporaryDirectory() as tmp:
            old = (gen.REPORT, gen.LICENCE, gen.ROOT)
            env = {k: os.environ.pop(k, None) for k in ("GITHUB_OUTPUT", "GITHUB_STEP_SUMMARY")}  # never touch a real run page
            gen.REPORT, gen.LICENCE = Path(tmp) / "compliance.json", Path(tmp) / "voice-licence.txt"
            try:
                import contextlib, io
                gen.ROOT = Path(tmp)
                (Path(tmp) / "output").mkdir()
                with contextlib.redirect_stdout(io.StringIO()):
                    gen.write_race(video, gen.race_report(video, res, entry))
                lic = gen.LICENCE.read_text()
                sidecar = json.loads((Path(tmp) / "output" / f"{video['id']}.json").read_text())
            finally:
                gen.REPORT, gen.LICENCE, gen.ROOT = old
                for k, v in env.items():
                    if v is not None:
                        os.environ[k] = v
        # same check as apps-script/coachflow-drive-delivery.gs: ^<id> commercial:
        self.assertRegex(lic, rf"(?m)^{re.escape(video['id'])} commercial:no-voice$")
        self.assertIn("' commercial:'", read("apps-script/coachflow-drive-delivery.gs"))
        self.assertEqual(set(sidecar), {"title", "description", "tags", "pinned_comment"})


class RaceAudioTests(unittest.TestCase):
    def test_synth_track_is_exactly_the_video_length_and_loops_tight(self):
        aspec = importlib.util.spec_from_file_location("assets", ROOT / "scripts" / "generate-audio-assets.py")
        assets = importlib.util.module_from_spec(aspec)
        aspec.loader.exec_module(assets)
        import numpy as np
        x = assets.synthwave(12.3, seed=7, events=[4.0, 8.0])
        self.assertEqual(len(x), round(12.3 * assets.SR))
        win = assets.SR // 10
        rms = [float(np.sqrt(np.mean(x[i:i + win] ** 2))) for i in range(0, len(x) - win, win)]
        self.assertGreater(min(rms), 0.02)  # no dropout, no fade-in, no 0.5 s fade-out
        head, tail, mid = (float(np.sqrt(np.mean(a ** 2))) for a in (x[: assets.SR // 20], x[-assets.SR // 20 - 700:-700], x[5 * assets.SR:6 * assets.SR]))
        self.assertGreater(head, 0.5 * mid)  # the 0.00 s hit
        self.assertGreater(tail, 0.5 * mid)  # full level into the loop cut (only a 15 ms de-click at the very end)
        self.assertLess(float(np.abs(x[-5:]).max()), 0.05)
        for name in ("rep", "crash", "clank", "thunder"):
            self.assertTrue(hasattr(assets, {"rep": "rep_tick", "crash": "crash_thud", "clank": "clank", "thunder": "thunder"}[name]))


class MicroDramaTests(unittest.TestCase):
    """Micro-drama upgrade (user, 2026-12-03): strain, fail effects, payoffs, atmosphere, camera punch, energy."""

    def test_strain_builds_before_each_fail_and_stops_after(self):
        r = sample("barbell-elimination")[0]["race"]
        i = next(k for k, x in enumerate(r["racers"]) if "out" in x)
        out = round(r["racers"][i]["out"] * 30)
        js = (f"import('{(ROOT / RACE_DIR / 'spec.ts').as_uri()}').then((m) => {{ const r = {json.dumps(r)};"
              f" console.log(JSON.stringify([{out - 90}, {out - 30}, {out - 1}, {out + 5}].map((f) => m.strainOf(r, {i}, f)))); }});")
        res = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "-e", js], capture_output=True, text=True)
        self.assertEqual(res.returncode, 0, res.stderr)
        before, mid, last, after = json.loads(res.stdout.strip().splitlines()[-1])
        self.assertEqual(before, 0)
        self.assertTrue(0 < mid < last <= 1)
        self.assertEqual(after, 0)

    def test_every_layout_shows_strain_impacts_and_a_golden_winner(self):
        fx = read(f"{RACE_DIR}/fx.tsx")
        for name in ("export const Impact", "export const GoldenSpot", "strain = 0"):
            self.assertIn(name, fx)
        for f in ("Barbell", "Pullup", "Rope", "Mountain", "Escape"):
            src = read(f"{RACE_DIR}/{f}.tsx")
            self.assertIn("strain={strainOf(r, i, f)}", src, f)
            self.assertIn("<Impact", src, f)
            self.assertIn("<GoldenSpot", src, f)
            self.assertIn("impacts:", src, f)

    def test_camera_shake_is_subtle(self):
        fx = read(f"{RACE_DIR}/fx.tsx")
        shake = fx[fx.index("export const SHAKE"):]
        x, y, decay = map(float, re.search(r"SHAKE = \{ x: ([0-9.]+), y: ([0-9.]+), decay: ([0-9.]+) \}", shake).groups())
        self.assertTrue(3 <= max(x, y) and (x * x + y * y) ** 0.5 <= 5 + 1e-9, (x, y))  # a 3–5 px impact shake (user, 2026-12-04)
        self.assertEqual(decay, 12)
        self.assertIn("* SHAKE.x * k", shake)
        self.assertIn("* SHAKE.y * k", shake)

    def test_payoff_reactions_and_the_atmosphere_progression(self):
        r = sample("barbell-elimination")[0]["race"]
        reacts = [b for x in r["racers"] if not x.get("winner") for b in x.get("bubbles", [])]
        self.assertTrue(any(b["text"] == "HOW?!" and b["at"] >= r["finish"] for b in reacts), reacts)
        r = sample("pullup-bar-endurance")[0]["race"]
        self.assertIn(tuple(e["weather"] for e in r["events"]), rs.WEATHER)  # one of the escalating arcs (2026-12-04)
        burn = next(x for x in r["racers"] if x["role"] == "burnout")
        self.assertIn("HOW?!", [b["text"] for b in burn["bubbles"]])
        r = sample("mountain-climb-race")[0]["race"]
        self.assertTrue(any(b["text"] == "HOW?!" for x in r["racers"] for b in x.get("bubbles", [])))
        r = sample("rope-climb-race")[0]["race"]  # v3: the passed rival asks "HOW?!" once ??? tops out
        self.assertTrue(any(b["text"] == "HOW?!" and b["at"] >= r["finish"] for x in r["racers"] for b in x.get("bubbles", [])))

    def test_music_drives_harder_after_each_event(self):
        aspec = importlib.util.spec_from_file_location("assets", ROOT / "scripts" / "generate-audio-assets.py")
        assets = importlib.util.module_from_spec(aspec)
        aspec.loader.exec_module(assets)
        import numpy as np
        self.assertIn("g.integers(122, 132)", read("scripts/generate-audio-assets.py"))
        x = assets.synthwave(24.0, seed=11, events=[5.0, 10.0, 15.0, 20.0])
        rms = lambda a, b: float(np.sqrt(np.mean(x[int(a * assets.SR):int(b * assets.SR)] ** 2)))
        self.assertGreater(rms(16, 20), rms(1, 5))  # the last stretch is louder / denser than the opening


def node(module, body):
    """Runs `body` (JS, with the TS module bound to m and an Inter-metrics text measure bound to measure) and returns its JSON."""
    metrics = (ROOT / "src" / "templates" / "viral" / "inter-metrics.json").as_posix()
    js = (f"import('{(ROOT / RACE_DIR / module).as_uri()}').then(async (m) => {{ const fs = await import('node:fs');"
          f" const M = JSON.parse(fs.readFileSync('{metrics}', 'utf8'));"
          f" const measure = (s, size, tr = 1) => {{ const c = Array.from(s); return c.reduce((a, ch) => a + (M.widths[ch] ?? M.fallback), 0) * size + tr * Math.max(0, c.length - 1); }};"
          f" const out = (() => {{ {body} }})(); console.log(JSON.stringify(out)); }});")
    r = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "-e", js], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return json.loads(r.stdout.strip().splitlines()[-1])


# the racers' x positions per layout, as each layout file sets them (checked against the sources below)
LANES = {"barbell-elimination": "lanes(4, 190)", "pullup-bar-endurance": "lanes(3, 250)",
         "rope-climb-race": "lanes(n, n >= 5 ? 170 : 200)", "mountain-climb-race": "[210, 410, 620, 820] / [210, 410, 820]"}


def tag_xs(layout, n):
    if layout == "mountain-climb-race":
        return [210, 410, 620, 820] if n == 4 else [210, 410, 820]
    gap = {"barbell-elimination": 190, "pullup-bar-endurance": 250}.get(layout, 170 if n >= 5 else 200)
    return [520 + (k - (n - 1) / 2) * gap for k in range(n)]


class NineSixteenZoneTests(unittest.TestCase):
    """CLAUDE.md "9:16 eye-tracking layout" (user, 2026-12-03): Zone A y 200–380, Zone B 420–1280, Zone C 1300–1520,
    everything inside x 120–920, ≥ 20 px between labels / pills / HUD boxes, 2–4 word cards with a 0.28 em word gap."""

    def inside(self, b, top, bottom, what, left=100, right=880):  # v3 (user, 2026-12-07): the column is x 100–880
        self.assertGreaterEqual(b["y"], top - 0.01, what)
        self.assertLessEqual(b["y"] + b["h"], bottom + 0.01, what)
        self.assertGreaterEqual(b["x"], left - 0.01, what)
        self.assertLessEqual(b["x"] + b["w"], right + 0.01, what)

    def test_layout_sources_match_the_tested_lanes(self):
        self.assertIn("XS = lanes(4, 190)", read(f"{RACE_DIR}/Barbell.tsx"))
        self.assertIn("XS = lanes(3, 250)", read(f"{RACE_DIR}/Pullup.tsx"))
        rope = read(f"{RACE_DIR}/Rope.tsx")  # v3: max 4 lanes inside x 100–880; 188 px apart, 12 px left of centre (strict column)
        self.assertIn("const LANE_GAP = 188, LANE_SHIFT = -12;", rope)
        self.assertIn("XS = lanes(4, LANE_GAP).map((x) => x + LANE_SHIFT)", rope)
        self.assertIn("XS = lanes(4, 195)", read(f"{RACE_DIR}/Mine.tsx"))
        mtn = read(f"{RACE_DIR}/Mountain.tsx")
        self.assertIn("const X = (x: number) => x - 50", mtn)  # v3: routes shifted left, clear of the right-hand Shorts UI
        self.assertTrue(all(f"[[{x}, 14" in mtn for x in (230, 430, 640, 840)))  # route starts 230 / 430 / 640 / 840 → −50

    def test_hud_cards_sit_in_their_zones_with_a_20_px_gap(self):
        for layout in rs.LAYOUTS:
            for k in range(6):
                r = sample(layout, k)[0]["race"]
                c = r.get("counter") or {"from": 60, "to": 240, "unit": "KG"}
                lives = {"barbell-elimination": [f"{kg} {c.get('unit', 'KG')}" for kg in range(c["from"], c["to"] + 1, 10)],
                         "pullup-bar-endurance": ["DAY 1", "DAY 365"]}.get(layout)
                if lives is None:
                    done = "ESCAPES" if layout == "escape-chase" else "WINS"
                    lives = [f"{x['name']} LEADS" for x in r["racers"] if x.get("role") != "rookie"] + [f"{x['name']} {done}" for x in r["racers"] if x.get("winner")]
                cards = [x["callout"] for x in r["racers"] if x.get("callout")]
                got = node("zones.ts", f"const lives = {json.dumps(lives)}; return {{ headers: lives.map((l) => m.headerLayout(l, {json.dumps(r['header'])}, measure)),"
                                       f" prompt: m.promptLayout({json.dumps(r['end_prompt'])}, measure), callouts: {json.dumps(cards)}.map((c) => m.calloutLayout(c, measure)),"
                                       f" jumps: {json.dumps([e['card'] for e in r.get('events', [])])}.map((c) => m.jumpLayout(c, measure)), band: m.JUMP_BAND }};")
                for h in got["headers"]:
                    self.assertTrue(h["live"]["fits"] and h["bet"]["fits"], (layout, h))
                    self.assertEqual((len(h["live"]["lines"]), len(h["bet"]["lines"])), (1, 1))
                    for b in h["boxes"]:
                        self.inside(b, 200, 380, (layout, "header", b))
                    live, bet = h["boxes"]
                    self.assertGreaterEqual(bet["y"] - (live["y"] + live["h"]), 12 - 0.01)  # v3: the 2-line hook (live + bet) inside y 220–360
                p = got["prompt"]
                self.assertTrue(p["fits"] and len(p["lines"]) == 1 and p["size"] >= 56, p)
                self.inside(p["box"], 200, 380, (layout, "prompt"))
                for c in got["callouts"]:
                    self.assertTrue(c["fits"] and len(c["lines"]) <= 2 and c["size"] >= 60, c)
                    self.inside(c["box"], 1300, 1520, (layout, "callout", c))
                for j in got["jumps"]:
                    self.assertTrue(j["fits"] and len(j["lines"]) == 1, j)
                    self.inside(j["box"], 1300, 1520, (layout, "jump card"))
                b = got["band"]
                self.assertTrue(1300 <= b["top"] and b["top"] + b["height"] <= 1520, b)

    def test_stationary_scoreboard_fits_zone_a(self):
        for layout in ("barbell-elimination", "pullup-bar-endurance"):
            for k in range(12):
                r = sample(layout, k)[0]["race"]
                names = [x["name"] for x in r["racers"]]
                b = node("zones.ts", f"return m.boardLayout({json.dumps(r['header'])}, {json.dumps(names)}, measure);")
                self.assertTrue(b["title"]["fits"] and len(b["title"]["lines"]) == 1 and b["title"]["size"] >= 30, (layout, b["title"]))
                self.inside(b["box"], 200, 380, (layout, "scoreboard"))
                self.inside(b["titleBox"], 200, 262, (layout, "title"))
                for c in [b["hub"]] + b["cells"]:
                    self.inside(c, 240, 360, (layout, "cell", c))  # the scoreboard band (user: y 240–360)
                for c in b["cells"]:
                    self.assertTrue(c["fits"] and c["size"] >= 16, (layout, names, c))
                xs = [b["hub"]] + b["cells"]
                self.assertTrue(all(q["x"] - (p["x"] + p["w"]) >= 12 - 0.01 for p, q in zip(xs, xs[1:])))
                self.assertLessEqual(b["cells"][-1]["x"] + b["cells"][-1]["w"], 920 - 8 + 0.01)

    def test_head_pills_never_touch(self):
        import random
        rnd = random.Random(5)
        names = [n for v in rs.TRAITS.values() for n in v]
        for _ in range(60):
            pills = [{"name": rnd.choice(names), "x": rnd.uniform(160, 880), "headTop": rnd.uniform(500, 1100), "prio": rnd.randint(0, 3)} for _ in range(rnd.randint(2, 5))]
            got = node("zones.ts", f"const P = {json.dumps(pills)}.map((p) => ({{ ...p, w: m.pillWidth(p.name, '100%', measure) }}));"
                                   " const lift = m.stackPills(P); return P.map((p, i) => ({ x: p.x - p.w / 2, y: p.headTop - m.PILL.above - m.PILL_H - lift[i], w: p.w, h: m.PILL_H, lift: lift[i], prio: p.prio }));")
            for a in range(len(got)):
                self.assertGreaterEqual(got[a]["lift"], 0)
                for c in range(a + 1, len(got)):
                    A, C = got[a], got[c]
                    apart = max(C["x"] - (A["x"] + A["w"]), A["x"] - (C["x"] + C["w"]), C["y"] - (A["y"] + A["h"]), A["y"] - (C["y"] + C["h"]))
                    self.assertGreaterEqual(apart, 20 - 0.01, (pills, got))
            top = max(range(len(got)), key=lambda i: (got[i]["prio"], -i))
            self.assertEqual(got[top]["lift"], 0)  # the focal racer's pill keeps its spot right above the head

    def test_cards_are_2_to_4_words_with_the_word_gap(self):
        for layout, heads in rs.HEADERS.items():
            for h in heads:
                self.assertTrue(2 <= len(h.split()) <= 4 and rs.card_lines(h, 36, lines=1), h)
        for prompts in rs.PROMPTS.values():
            for p in prompts:
                self.assertTrue(2 <= len(p.split()) <= 4 and rs.card_lines(p, 60, lines=1), p)
        zones = read(f"{RACE_DIR}/zones.ts")
        self.assertIn("export const WORD_GAP = 0.28", zones)
        self.assertIn("export const PAD = 20", zones)
        fx = read(f"{RACE_DIR}/fx.tsx")
        self.assertIn('gap: `${WORD_GAP}em`', fx)  # explicit word spacing on every HUD card
        self.assertIn('WebkitTextStroke: "1.5px rgba(0,0,0,0.55)"', fx)  # subtle dark stroke + drop shadow
        for name in ("Header", "Callout", "JumpCard", "EndPrompt"):
            part = fx.split(f"export const {name}", 1)[1].split("\n};", 1)[0]
            self.assertIn("<Words", part, name)

    def test_scene_is_framed_on_zone_b(self):
        spec_ts = read(f"{RACE_DIR}/spec.ts")
        self.assertIn("STAGE_MID = 850", spec_ts)  # the camera centres its subject on Zone B
        for f in ("Barbell", "Pullup"):  # stationary challenges: the wide shot is scene = screen
            self.assertIn("wide: () => ({ x: 540, y: STAGE_MID })", read(f"{RACE_DIR}/{f}.tsx"), f)
        for f in ("Rope", "Mountain", "Escape"):  # moving races: the wide shot follows the race (eased)
            self.assertIn("wide: (r, f) => glide(", read(f"{RACE_DIR}/{f}.tsx"), f)
        self.assertIn("export const GROUND = 1176", read(f"{RACE_DIR}/zones.ts"))


class AttentionResetTests(unittest.TestCase):
    """Zero-gap pacing (user, 2026-12-03): frame 0 mid-motion, a pattern reset every 2–4 s and around 40 % / 80 %."""

    def test_a_reset_at_least_every_4_seconds_and_at_40_and_80_percent(self):
        for layout in rs.LAYOUTS:
            for k in range(12):
                r = sample(layout, k)[0]["race"]
                self.assertLessEqual(rs.attention_gap(r), rs.RESET_GAP + 1e-9, (layout, k, rs.attention_moments(r)))
                for mark in rs.MARKS:
                    self.assertTrue(any(abs(a - mark * r["seconds"]) <= rs.MARK_TOL for a in rs.attention_moments(r)), (layout, k, mark))
                self.assertLessEqual(r["resets"][0]["at"], 2.0)  # the opening tease push-in
                lead = r["racers"][r["resets"][0]["focus"]]
                self.assertTrue(lead.get("mystery") or lead.get("role") in ("surge", "burnout", "falsepeak", "rival", "hater"), (layout, lead))

    def test_the_gate_rejects_a_flat_stretch(self):
        video = sample("pullup-bar-endurance")[0]
        flat = json.loads(json.dumps(video))
        flat["race"]["resets"] = flat["race"]["resets"][:1]
        flat["race"]["events"] = []  # no time jumps …
        late = max((x for x in flat["race"]["racers"] if "out" in x), key=lambda x: x["out"])
        late["out"] = round(late["out"] + 2.0, 1)  # … and a late second fail: a stretch of > 4 s without a reset
        res = rs.check(flat, [], gen.safety_failures)
        self.assertTrue(any("attention reset" in m for m in res["structure"]), res["structure"])

    def test_the_camera_never_pushes_in_on_a_reset(self):
        # owner, Dec 10: every layout is one fixed 1× wide shot — a reset no longer pushes in
        for layout in rs.LAYOUTS:
            r = sample(layout, 1)[0]["race"]
            pos = [[tag_xs(layout, len(r["racers"]))[i], 900] for i in range(len(r["racers"]))]
            for st in r["resets"]:
                c = camera(r, [st["at"] + 0.9], pos, wide=(540, 850))[0]
                self.assertEqual(c["z"], 1, (layout, st))

    def test_one_neon_focus_per_beat(self):
        for layout in rs.LAYOUTS:
            r = sample(layout, 2)[0]["race"]
            outs = sorted((x["out"], i) for i, x in enumerate(r["racers"]) if "out" in x)
            w = next(i for i, x in enumerate(r["racers"]) if x.get("winner"))
            got = node("spec.ts", f"const r = {json.dumps(r)}; return [30, ...{json.dumps([round(t * 30) - 20 for t, _ in outs])}, {round(r['finish'] * 30) + 10}].map((f) => m.focusAt(r, f));")
            self.assertEqual(got[0], {"i": r["resets"][0]["focus"], "accent": "cyan"})  # the opening tease
            for (t, i), g in zip(outs, got[1:-1]):
                self.assertEqual(g, {"i": i, "accent": "crimson"}, (layout, t))  # the racer about to fail
            self.assertEqual(got[-1], {"i": w, "accent": "gold"})  # the winner


class VisualMasteryTests(unittest.TestCase):
    """60 fps, single-focus colour, film grain, spring pops (user, 2026-12-03 — new videos only)."""

    def test_60_fps_h264_bt709_yuv420p(self):
        spec_ts = read(f"{RACE_DIR}/spec.ts")
        self.assertIn("export const FPS = 60;", spec_ts)
        self.assertIn("export const TICK = 30;", spec_ts)  # beats authored in 1/30 s ticks, sampled at 60 fps
        self.assertIn("export const videoFps", read("src/timing.ts"))
        root = read("src/Root.tsx")
        self.assertIn("fps={videoFps(v)}", root)
        self.assertIn("fps: videoFps(props.video)", root)
        render = read("scripts/render-all.mjs")
        for opt in ('codec: "h264"', 'colorSpace: "bt709"', 'pixelFormat: "yuv420p"'):
            self.assertIn(opt, render)
        self.assertIn("const f = (frame * TICK) / fps", read(f"{RACE_DIR}/RaceStudio.tsx"))

    def test_off_white_text_and_three_neon_accents(self):
        self.assertIn('export const OFF_WHITE = "#F4F4F6"', read(f"{RACE_DIR}/zones.ts"))
        spec_ts = read(f"{RACE_DIR}/spec.ts")
        for rgb in ('gold: "250, 204, 21"', 'cyan: "56, 189, 248"', 'crimson: "239, 68, 68"'):  # #FACC15 #38BDF8 #EF4444
            self.assertIn(rgb, spec_ts)
        fx = read(f"{RACE_DIR}/fx.tsx")
        # no faded grey labels: every text is crisp off-white (or dark on the white speech bubble); the only faint
        # white text left is the huge wall numeral (≥ 80 px at ≤ 10 % — background texture, not a label)
        for f in ("fx", "Barbell", "Pullup", "Rope", "Mountain", "Escape"):
            for tag in re.findall(r"<text\b[^>]*>", read(f"{RACE_DIR}/{f}.tsx"), re.S):
                fill = re.search(r"fill=(\{[^}]+\}|\"[^\"]+\")", tag).group(1)
                op = re.search(r"opacity=\{([0-9.]+)\}", tag)
                size = re.search(r"fontSize=\{([0-9.]+)\}", tag)
                faint_numeral = fill == '"#fff"' and op and float(op.group(1)) <= 0.1 and size and float(size.group(1)) >= 80
                self.assertTrue(fill in ("{OFF_WHITE}", '"#111"') or faint_numeral, (f, tag[:120]))
        for name in ("Tag", "Count", "Bubble"):
            part = fx.split(f"export const {name}", 1)[1].split("\n};", 1)[0]
            self.assertIn("OFF_WHITE", part, name)
        for f in ("Barbell", "Pullup", "Rope", "Mountain", "Escape"):
            self.assertIn("focusAt(r, f)", read(f"{RACE_DIR}/{f}.tsx"), f)

    def test_grain_rim_glow_and_spring_pops(self):
        fx = read(f"{RACE_DIR}/fx.tsx")
        grain = float(re.search(r"export const GRAIN = ([0-9.]+)", fx).group(1))
        self.assertTrue(0.03 <= grain <= 0.04, grain)  # subtle 3–4 % film grain
        self.assertIn("<Grain />", read(f"{RACE_DIR}/RaceStudio.tsx"))
        self.assertIn("drop-shadow(0 0 ${P(9 * j.s * glow)}px", fx)  # soft outer rim glow on every racer
        self.assertIn("spring({ frame: t, fps: TICK, config })", fx)  # snappy spring pops
        self.assertIn("livePop", fx.split("export const Header", 1)[1].split("\n};", 1)[0])
        self.assertIn("popAge", fx.split("export const Count", 1)[1].split("\n};", 1)[0])
        for f in ("Barbell", "Pullup", "Rope", "Mountain"):
            self.assertIn("milestone:", read(f"{RACE_DIR}/{f}.tsx"), f)


class RaceCompositionTests(unittest.TestCase):
    def test_no_brand_end_card_and_a_debate_prompt_to_the_last_frame(self):
        for f in Path(ROOT / RACE_DIR).glob("*.ts*"):
            txt = f.read_text(encoding="utf-8")
            self.assertNotIn("COACHFLOW", txt, f.name)
            self.assertNotRegex(txt.upper(), r"FOLLOW\s+FOR\s+MORE", f.name)
            self.assertNotIn("EndCard", txt, f.name)
        studio = read(f"{RACE_DIR}/RaceStudio.tsx")
        self.assertIn("<EndPrompt text={r.end_prompt} at={promptAt} />", studio)
        self.assertNotRegex(read(f"{RACE_DIR}/fx.tsx").split("export const EndPrompt", 1)[1].split("};", 1)[0], r"until|f >")

    def test_frame_0_shows_the_bet_competitors_and_live_counters(self):
        fx = read(f"{RACE_DIR}/fx.tsx")
        header = fx.split("export const Header", 1)[1].split("};", 1)[0]
        self.assertNotIn("spring", header)  # the bet header is fully on screen at frame 0 (hidden only by the end prompt)
        self.assertIn("opacity: 1 - hide", header)
        for name in ("Rope", "Mountain", "Escape"):  # moving: a live counter in every racer's head pill
            self.assertRegex(read(f"{RACE_DIR}/{name}.tsx"), r"<HeadPill [^>]*value=", name)
        for name in ("Barbell", "Pullup"):  # stationary: the live hub + a live counter per racer in the scoreboard
            self.assertIn("board: (r, f) =>", read(f"{RACE_DIR}/{name}.tsx"), name)
        self.assertIn("r.racers.map((x, i)", read(f"{RACE_DIR}/Barbell.tsx"))  # every lifter drawn from frame 0
        studio = read(f"{RACE_DIR}/RaceStudio.tsx")
        self.assertIn("MUSIC_FADE_IN = 0", studio)  # no fade-in: the synth hits at 0.00 s
        self.assertIn('OPEN_HIT = { name: "deep-hit", at: 0', studio)

    def test_workflow_4_a_day_without_a_voice_key(self):
        wf = read(".github/workflows/daily-forever-render.yml")
        self.assertIn('cron: "0 4,10,16,22 * * *"', wf)  # 09 / 15 / 21 / 03 PKT (owner, Dec 11 2026)
        self.assertIn('cron: "41 4,10,16,22 * * *"', wf)  # backup inside the same slot (late / dropped :00 runs)
        self.assertNotIn("*/4", wf)
        self.assertIn("SLOT_HOURS = 6, SLOT_START_UTC = 4", read("apps-script/coachflow-drive-delivery.gs"))
        self.assertIn("everyMinutes(CHECK_EVERY_MINUTES)", read("apps-script/coachflow-drive-delivery.gs"))
        self.assertIn("--made-slot-check", wf)
        self.assertIn("if: steps.pick.outputs.voiced == 'true'", wf)  # no ElevenLabs for race videos
        self.assertIn("python scripts/generate-audio-assets.py --race", wf)
        self.assertEqual(wf.count("ref: ${{ github.ref_name }}"), 2)
        self.assertIn('git pull --rebase --autostash -q origin "$GITHUB_REF_NAME"', wf)


class CreativeDirectorTests(unittest.TestCase):
    """Creative Director upgrades (user, 2026-12-04 — new videos only): scoreboard / head labels, camera follow + 1.30–1.35×
    fail push-ins, signature props, the underdog twist, the escape-chase layout, a 0.00 s hit, 0.3 s music drops on time
    jumps, an ≤ 1.0 s end prompt and an 18–26 s tight loop."""

    def test_labels_ride_above_heads_or_sit_in_the_scoreboard_never_on_the_floor(self):
        for f in ("Barbell", "Pullup", "Rope", "Mountain", "Escape"):
            src = read(f"{RACE_DIR}/{f}.tsx")
            self.assertNotIn("<Tag ", src, f)  # no bottom-floor labels anywhere
            self.assertNotIn("tagPlan(", src, f)
            if f in ("Barbell", "Pullup"):
                self.assertIn("board: (r, f) =>", src, f)
            else:
                self.assertIn("<HeadPill", src, f)
                self.assertIn("pillLifts(", src, f)
        studio = read(f"{RACE_DIR}/RaceStudio.tsx")
        self.assertIn("{board ? <Scoreboard", studio)
        self.assertIn("rowTop: 262, rowBottom: 358", read(f"{RACE_DIR}/zones.ts"))

    def test_moving_races_follow_with_one_fixed_1x_shot(self):
        # owner, Dec 10 (PR #44's escape rule now on every layout): one fixed 1× shot, no push-in on a fail or the win
        style = node("spec.ts", "return m.CAM_STYLE;")
        for layout in rs.LAYOUTS:
            self.assertTrue(style[layout]["fixed"], layout)
            self.assertEqual((style[layout]["close"], style[layout]["win"], style[layout]["wideZ"]), (1, 1, 1), layout)
        for layout in rs.MOVING:
            r = sample(layout, 3)[0]["race"]
            pos = [[300 + 100 * i, 900] for i in range(len(r["racers"]))]
            outs = sorted((x["out"], i) for i, x in enumerate(r["racers"]) if "out" in x)
            cams = camera(r, [t for t, _ in outs] + [r["finish"] + 0.4, r["seconds"] - 0.05], pos, wide=(540, 850))
            for (t, i), c in zip(outs, cams):
                self.assertEqual(c["z"], 1, (layout, t, c))
            self.assertEqual((cams[-2]["z"], cams[-1]["z"]), (1, 1))
        # the follow shot: the camera tracks a moving wide target (here a target that climbs 300 px)
        r = sample("rope-climb-race", 3)[0]["race"]
        js = (f"import('{(ROOT / RACE_DIR / 'spec.ts').as_uri()}').then((m) => {{ const r = {json.dumps(r)};"
              " const out = [15, 75].map((f) => m.cameraAt(r, f, () => ({ x: 540, y: 900 }), (t) => ({ x: 540, y: 1000 - t * 2 }), { w: 1080, h: 2500 }).y);"  # v3 full bleed: a tall world (the climbs)
              " const g = [90, 100, 110].map((f) => m.glide((t) => ({ x: 0, y: t > 100 ? 500 : 0 }), f).y); console.log(JSON.stringify([out, g])); });")
        res = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "-e", js], capture_output=True, text=True)
        (y0, y1), g = json.loads(res.stdout.strip().splitlines()[-1])
        self.assertGreater(y0 - y1, 50)  # follows the target up (120 px of target travel, eased)
        self.assertTrue(0 < g[0] < g[1] < g[2] < 500, g)  # a target that jumps 500 px glides over ~1.6 s instead of cutting

    def test_a_falling_racers_animated_limbs_stay_in_the_column_4_35_to_4_80_s(self):
        # Codex QA 2026-12-08 (fd055d7): SPEED's flung arm was cut at the left edge at 4.60–4.65 s. The camera now guards the
        # live pose (l / r = the spin-rotated joints) on every blended frame, and the speed tumble tucks its arms inward.
        r = next(v["race"] for v in sample("rope-climb-race", 6) if any(x.get("out") for x in v["race"]["racers"]))
        i, t0 = min(((k, x["out"]) for k, x in enumerate(r["racers"]) if "out" in x), key=lambda p: p[1])
        js = (f"import('{(ROOT / RACE_DIR / 'spec.ts').as_uri()}').then((m) => {{ const r = {json.dumps(r)}; const out = [];"
              f" const pos = (k, f) => {{ const x = 300 + 160 * k, u = Math.max(0, Math.min(1, (f - {t0 * 30}) / 14));"
              f" return k === {i} ? {{ x, y: 900, l: x - 100 - 160 * Math.sin(Math.PI * u), r: x + 100 }} : {{ x, y: 900 }}; }};"
              f" for (let s = {t0 - 0.25}; s <= {t0 + 0.21}; s += 1 / 60) {{ const f = s * 30, c = m.cameraAt(r, f, pos, () => ({{ x: 540, y: 850 }}), {{ w: 1600, h: 2500 }});"
              f" const p = pos({i}, f); out.push([s, (p.l - c.x) * c.z + 540, (p.r - c.x) * c.z + 540]); }} console.log(JSON.stringify(out)); }});")
        res = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "-e", js], capture_output=True, text=True)
        for s, a, b in json.loads(res.stdout.strip().splitlines()[-1]):
            self.assertTrue(a >= 99 and b <= 881, (s, a, b))
        rope = read(f"{RACE_DIR}/Rope.tsx")
        self.assertIn("const tuck = chaosKind(r, x) === \"speed\"", rope)  # the tumble tucks inward
        self.assertIn("jointXs(j)", rope)  # pos reports the animated limb bounds

    def test_signature_props(self):
        props = node("spec.ts", "return m.PROPS;")
        self.assertEqual(props, {"EGO": "crown", "PRIDE": "crown", "DISCIPLINE": "headband", "GRIT": "headband", "CONSISTENCY": "headband",
                                 "OBSESSION": "aura", "ANGER": "aura", "OVERDRIVE": "aura"})
        race = {"racers": [{"name": "OBSESSION", "out": 10}, {"name": "EGO", "out": 5}]}
        rage = node("spec.ts", f"const r = {json.dumps(race)}; return [0, 150, 240, 299, 301].map((f) => m.rageOf(r, 0, f)).concat([m.rageOf(r, 1, 100)]);")
        self.assertAlmostEqual(rage[0], 0.3)  # a faint signature aura from frame 0
        self.assertTrue(rage[1] < rage[2] < rage[3] <= 1, rage)  # building before the burnout
        self.assertEqual(rage[4], 0)  # gone after it
        self.assertEqual(rage[5], 0)  # only on the aura traits
        fx = read(f"{RACE_DIR}/fx.tsx")
        for part in ("export const Crown", "export const Headband", "const Sparks", 'prop === "crown"', 'prop === "headband"', "auraK > 0.02 && <Sparks"):
            self.assertIn(part, fx)
        self.assertIn('rage * rage * 0.8', fx)  # the aura also makes the limbs tremble
        for f in ("Barbell", "Pullup"):
            self.assertIn("prop={propOf(x.name)} rage={rageOf(r, i, f)}", read(f"{RACE_DIR}/{f}.tsx"), f)
        for f in ("Rope", "Mountain", "Escape", "Mine"):  # chaos contrast (2026-12-07): the rage role always wears the aura
            self.assertIn("prop={propFor(r, x)} rage={rageOf(r, i, f)}", read(f"{RACE_DIR}/{f}.tsx"), f)

    def test_underdog_twist(self):
        for layout in rs.UNDERDOG:
            for k in range(6):
                r = sample(layout, k)[0]["race"]
                self.assertEqual(r.get("twist"), "underdog")
                taunts = [b for x in r["racers"] if not x.get("winner") for b in x.get("bubbles", []) if b["text"] == "TOO SLOW"]
                self.assertTrue(taunts and min(b["at"] for b in taunts) <= 1.0, (layout, taunts))
        video = sample("rope-climb-race")[0]
        bad = json.loads(json.dumps(video))
        for x in bad["race"]["racers"]:
            x["bubbles"] = [b for b in x.get("bubbles", []) if b["text"] != "TOO SLOW"]
        self.assertTrue(any("underdog" in m for m in rs.check(bad, [], gen.safety_failures)["structure"]))
        self.assertIn("comeback(t, 0.03,", read(f"{RACE_DIR}/Rope.tsx"))  # last on the ropes at frame 0
        self.assertIn("steady: 1.2", read(f"{RACE_DIR}/Pullup.tsx"))  # fewest reps at frame 0

    def test_escape_chase_layout(self):
        self.assertIn("escape-chase", rs.LAYOUTS)
        self.assertIn('"escape-chase"', read(f"{RACE_DIR}/spec.ts").split("RACE_LAYOUTS", 1)[1].split(";", 1)[0])
        self.assertIn('"escape-chase": escape', read(f"{RACE_DIR}/RaceStudio.tsx"))
        for k in range(8):
            video, res, _ = sample("escape-chase", k)
            r = video["race"]
            self.assertEqual(sorted(x["role"] for x in r["racers"]), ["burnout", "caught", "comeback", "rival"])  # v3: the leader trips (slip)
            self.assertIn(r["header"], ("WHO SURVIVES?", "WHO ESCAPES?", "WHO MAKES IT OUT?",
                                    *(h.replace("{H}", rs.HAZARDS[r["hazard"]]) for h in rs.HAZARD_HEADERS)))
            self.assertTrue(video["id"].startswith("escape-"))
        src = read(f"{RACE_DIR}/Escape.tsx")
        for part in ("const Wave", "EXIT", "engulfAt", "world: exitWorld", "ESCAPES"):
            self.assertIn(part, src)

    def test_music_drops_out_before_each_time_jump_and_slams_back(self):
        aspec = importlib.util.spec_from_file_location("assets", ROOT / "scripts" / "generate-audio-assets.py")
        assets = importlib.util.module_from_spec(aspec)
        aspec.loader.exec_module(assets)
        import numpy as np
        self.assertEqual(assets.JUMP_GAP, 0.3)
        jumps = [3.6, 9.0, 14.2]
        x = assets.synthwave(19.6, seed=3, events=[3.6, 6.0, 9.0, 11.6, 14.2, 16.8], jumps=jumps)
        rms = lambda a, b: float(np.sqrt(np.mean(x[int(a * assets.SR):int(b * assets.SR)] ** 2)))
        for j in jumps:
            self.assertLess(rms(j - 0.27, j - 0.02), 0.01, j)  # 0.3 s of silence …
            self.assertGreater(rms(j, j + 0.3), rms(j - 0.9, j - 0.35), j)  # … then it slams back in, harder
        self.assertGreater(rms(15, 17), rms(1, 3))  # the higher-energy layer after the jumps
        races = {"events": [{"at": 3.6}, {"at": 9.0}], "racers": [], "finish": 16}
        self.assertEqual(assets.race_jumps(races), [3.6, 9.0])
        self.assertIn('{ name: "sub-drop", at: fr(e.at)', read(f"{RACE_DIR}/Pullup.tsx"))

    def test_tight_loop_prompt_under_a_second(self):
        studio = read(f"{RACE_DIR}/RaceStudio.tsx")
        self.assertIn("END_FADE_S = 0.05", studio)
        self.assertEqual((rs.SECONDS, rs.PROMPT_HOLD, rs.CELEBRATE), ((18.0, 22.0), 0.6, 0.4))  # v3 (user, 2026-12-07)
        video = sample("barbell-elimination")[0]
        slow = json.loads(json.dumps(video))
        slow["race"]["seconds"] = round(slow["race"]["prompt_at"] + 1.5, 1)
        self.assertTrue(any("end prompt holds" in m for m in rs.check(slow, [], gen.safety_failures)["structure"]))


class ElevenLabsMusicRotationTests(unittest.TestCase):
    """On-demand ElevenLabs music (user, 2026-12-04): public/audio/race-track-1..4.mp3 are generated only by hand
    (scripts/generate-elevenlabs-music.py / the manual "ElevenLabs music tracks" workflow); the 4-hour runs rotate across
    them with 0 credits, a 0.5 s fade and the 0.3 s time-jump gaps, and fall back to the procedural synth when missing."""

    def cache(self, root, tracks, licence="commercial:starter", sfx=()):
        (root / "public" / "audio").mkdir(parents=True); (root / "public" / "sfx").mkdir(parents=True)
        for t in tracks:
            (root / "public" / "audio" / t).write_bytes(b"x")
        for n in sfx:
            (root / "public" / "sfx" / f"{n}.mp3").write_bytes(b"x")
        (root / "public" / "audio" / "race-tracks.json").write_text(json.dumps(
            {"tracks": [{"file": t, "licence": licence} for t in tracks], "sfx": [{"file": f"{n}.mp3", "licence": licence} for n in sfx]}))

    def test_only_licensed_files_that_exist_are_rotated(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            self.assertEqual(rs.cached_tracks(root), [])  # nothing cached → procedural
            self.cache(root, ["phonk-heavy-1.mp3", "phonk-heavy-3.mp3", "race-track-1.mp3"], sfx=["eleven-impact"])
            self.assertEqual(rs.cached_tracks(root), ["phonk-heavy-1.mp3", "phonk-heavy-3.mp3"])  # a retired race-track is never rotated
            self.assertEqual(rs.cached_sfx(root), {"impact": "eleven-impact"})
            (root / "public" / "sfx" / "eleven-crash.mp3").write_bytes(b"x")
            m = json.loads((root / "public" / "audio" / "race-tracks.json").read_text())
            m["sfx"].append({"file": "eleven-crash.mp3", "licence": "commercial:starter"})
            (root / "public" / "audio" / "race-tracks.json").write_text(json.dumps(m))
            self.assertEqual(rs.cached_sfx(root), {"impact": "eleven-impact", "swap": ["crash"]})  # ElevenLabs twin of a synth SFX
        with tempfile.TemporaryDirectory() as d:
            self.cache(Path(d), ["phonk-heavy-1.mp3"], licence="free")
            self.assertEqual(rs.cached_tracks(Path(d)), [])  # a track without a commercial licence is never used

    def test_rotation_is_least_recently_used_and_never_back_to_back(self):
        tracks = rs.MUSIC_TRACKS
        self.assertEqual(tracks, [f"phonk-heavy-{n}.mp3" for n in range(1, 13)])  # owner Dec 11: only the heavy phonk pool on new builds
        self.assertFalse(set(tracks) & set(rs.RETIRED_TRACKS))
        races, picked = [], []
        for _ in range(16):
            t = rs.pick_track(races, tracks)
            picked.append(t); races.append({"music": t})
        self.assertEqual(picked[:12], tracks)  # every track before any repeats
        self.assertTrue(all(a != b for a, b in zip(picked, picked[1:])))
        self.assertEqual(rs.pick_track([{"music": "race-track-1.mp3"}], ["race-track-1.mp3"]), "race-track-1.mp3")  # only one left
        self.assertIsNone(rs.pick_track(races, []))

    def test_the_daily_pick_uses_the_cache_or_the_synth(self):
        v, res, e = gen.race_video([], "20990102-00", ["pullup-bar-endurance"], tracks=["phonk-heavy-2.mp3"], sfx_pack={"impact": "eleven-impact"})
        self.assertEqual((v["audio"], v["race"]["music"]["track"], e["music"]), ("phonk-heavy-2.mp3",) * 3)
        self.assertEqual(v["race"]["sfx_pack"], {"impact": "eleven-impact"})
        # Codex QA on PR #69: no eligible heavy track = no video (fail closed), never the synth or a retired race-track
        self.assertIsNone(gen.race_video([], "20990102-00", ["pullup-bar-endurance"], tracks=[], sfx_pack={}))
        self.assertIsNone(gen.race_video([], "20990102-00", ["pullup-bar-endurance"], tracks=["race-track-2.mp3"], sfx_pack={}))
        self.assertIsNone(gen.race_video([], "20990102-00", ["pullup-bar-endurance"], tracks=["phonk-heavy-99.mp3"], sfx_pack={}))

    def test_a_missing_track_falls_back_to_the_synth_at_render_time(self):
        aspec = importlib.util.spec_from_file_location("assets_fb", ROOT / "scripts" / "generate-audio-assets.py")
        assets = importlib.util.module_from_spec(aspec)
        aspec.loader.exec_module(assets)
        v = gen.race_video([], "20990102-04", ["rope-climb-race"], tracks=["phonk-heavy-4.mp3"], sfx_pack={"impact": "no-such-sfx"})[0]
        with tempfile.TemporaryDirectory() as d:  # a new build whose heavy track is missing at render time: fail closed
            root = Path(d)
            (root / "s.json").write_text(json.dumps({"videos": [v]}))
            assets.ROOT = str(root)
            assets.save = lambda *a: None
            with self.assertRaises(SystemExit):
                assets.race_music("s.json")
        v["audio"] = v["race"]["music"]["track"] = "race-track-4.mp3"  # a legacy (already-cleared) video keeps the old fallback
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            (root / "s.json").write_text(json.dumps({"videos": [v]}))
            saved = []
            assets.ROOT = str(root)
            assets.save = lambda x, path, *a: saved.append(path)
            assets.race_music("s.json")
            out = json.loads((root / "s.json").read_text())["videos"][0]
        self.assertEqual(out["audio"], f"race/{v['id']}.mp3")
        self.assertNotIn("track", out["race"]["music"])
        self.assertNotIn("sfx_pack", out["race"])
        self.assertEqual(saved, [f"public/audio/race/{v['id']}.mp3"])

    def test_a_missing_sfx_twin_drops_only_itself_on_both_music_paths(self):
        """QA finding on PR #33: a missing eleven-tick.mp3 must not disable the valid ElevenLabs SFX, and the cached-music
        path must validate too (it used to return before the check)."""
        aspec = importlib.util.spec_from_file_location("assets_sfx", ROOT / "scripts" / "generate-audio-assets.py")
        assets = importlib.util.module_from_spec(aspec)
        aspec.loader.exec_module(assets)
        pack = {"impact": "eleven-impact", "swap": ["crash", "tick"]}
        for track_exists in (True, False):
            v = gen.race_video([], "20990102-04", ["rope-climb-race"], tracks=["phonk-heavy-4.mp3"], sfx_pack=pack)[0]
            v["audio"] = v["race"]["music"]["track"] = "race-track-4.mp3"  # the legacy render path (a missing file falls back)
            with tempfile.TemporaryDirectory() as d:
                root = Path(d)
                (root / "public" / "sfx").mkdir(parents=True); (root / "public" / "audio").mkdir(parents=True)
                for n in ("eleven-impact", "eleven-crash"):  # eleven-tick.mp3 is missing
                    (root / "public" / "sfx" / f"{n}.mp3").write_bytes(b"x")
                if track_exists:
                    (root / "public" / "audio" / "race-track-4.mp3").write_bytes(b"x")
                (root / "s.json").write_text(json.dumps({"videos": [v]}))
                assets.ROOT = str(root)
                assets.save = lambda *a: None
                assets.race_music("s.json")
                out = json.loads((root / "s.json").read_text())["videos"][0]
            self.assertEqual(out["race"]["sfx_pack"], {"impact": "eleven-impact", "swap": ["crash"]}, track_exists)
            self.assertEqual("track" in out["race"]["music"], track_exists)

    def test_scheduled_runs_never_call_elevenlabs(self):
        daily = read(".github/workflows/daily-forever-render.yml")
        self.assertNotIn("generate-elevenlabs-music", daily)
        steps = daily.split("      - name: ")
        with_key = [st for st in steps if "ELEVENLABS_API_KEY" in st]
        self.assertEqual(len(with_key), 1)  # only the voiced-format narrator step, skipped for race videos
        self.assertIn("if: steps.pick.outputs.voiced == 'true'", with_key[0])
        music = read(".github/workflows/elevenlabs-music.yml")
        on = music.split("\non:", 1)[1].split("\npermissions:", 1)[0]
        self.assertIn("workflow_dispatch:", on)
        for trigger in ("schedule", "push:", "pull_request", "workflow_run"):
            self.assertNotIn(trigger, on)  # on demand only
        self.assertIn("generate-elevenlabs-music.py", music)
        # without a key the script makes no request and exits cleanly
        env = {k: v for k, v in os.environ.items() if k != "ELEVENLABS_API_KEY"}
        res = subprocess.run([sys.executable, str(ROOT / "scripts" / "generate-elevenlabs-music.py")], capture_output=True, text=True, env=env)
        self.assertEqual(res.returncode, 0, res.stderr)
        self.assertIn("not set", res.stdout)

    def test_the_mix_fades_and_gaps_the_cached_track(self):
        studio = read(f"{RACE_DIR}/RaceStudio.tsx")
        self.assertIn("MUSIC_FADE_S = 0.5, JUMP_GAP_S = 0.3", studio)
        self.assertIn("musicVolume(r, sg.from + t, durationInFrames, fps)", studio)
        self.assertIn("packSfx(r,", studio)
        self.assertIn("alimiter=limit=0.63", read("scripts/render-all.mjs"))  # AAC peaks stay ≤ -1 dBFS
        script = read("scripts/generate-elevenlabs-music.py")
        for part in ('"force_instrumental": True', "music_length_ms", "check_licence", "TARGET_LUFS = -10.0", "race-track-4.mp3"):
            self.assertIn(part, script)


class MotionPriorityTests(unittest.TestCase):
    """48 h YouTube Studio data (user, 2026-12-04): motion races held 56–58 % vs the barbell's 44 % → ~75 % motion races,
    the barbell at most 1 in 6, a moving frame 0 on the barbell, 18–23 s runtime."""

    def run_slots(self, n, history=()):
        races = [dict(h) for h in history]
        for _ in range(n):
            races.append({"layout": rs.layout_order(races)[0]})
        return [h["layout"] for h in races[len(history):]]

    def test_three_in_four_slots_are_motion_races(self):
        for start in ([], [{"layout": "barbell-elimination"}], [{"layout": "rope-climb-race"}] * 3, [{"layout": l} for l in rs.LAYOUTS]):
            seq = self.run_slots(48, start)
            moving = sum(l in rs.MOVING for l in seq) / len(seq)
            self.assertGreaterEqual(moving, 0.74, (start, seq))
            self.assertTrue(all(a != b for a, b in zip(seq, seq[1:])))  # never the same layout twice in a row
            full = [h["layout"] for h in start] + seq
            for k in range(len(full) - 5):
                self.assertLessEqual(full[k:k + 6].count("barbell-elimination"), 1 if k >= len(start) else 2, full[k:k + 6])
            for k in range(len(seq) - 3):
                self.assertLessEqual(sum(l not in rs.MOVING for l in seq[k:k + 4]), 1)  # one stationary challenge per 4 at most
            self.assertTrue({l for l in ("rope-climb-race", "mountain-climb-race", "escape-chase") if l in rs.ACTIVE} <= set(seq[:4]) | set(seq[4:8]))

    def test_quota_breakers_are_only_a_fallback(self):
        order = rs.layout_order([{"layout": "barbell-elimination"}])
        self.assertNotEqual(order[0], "barbell-elimination")
        self.assertNotIn("barbell-elimination", order)  # never back-to-back, not even as a fallback
        self.assertEqual(set(order[:len(rs.ACTIVE)]), set(rs.ACTIVE))  # v3: the active layouts first, the paused ones only as a fallback
        self.assertIn(order[-1], rs.PAUSED)  # a paused layout is the last resort

    def test_daily_pick_uses_the_priority_order(self):
        src = read("scripts/auto-generate-daily.py")
        self.assertIn("race_studio.layout_order(races, slot)", src)
        self.assertEqual((rs.STATIONARY_GAP, rs.BARBELL_GAP), (3, 5))

    def test_barbell_frame_0_is_a_moving_bar_drop(self):
        src = read(f"{RACE_DIR}/Barbell.tsx")
        for part in ("export const openDip", "const dip = openDip(i, f)", "- 34 * dip", "+ 0.75 * dip", "openCatchTick(1)", 'name: "clank", at: openCatchTick(i)'):
            self.assertIn(part, src)
        # evaluate the dip curve (pure maths) with Node
        body = src[src.index("export const OPEN_REP"):src.index("export const openCatchTick")]
        js = ("const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)); const easeOut=(t)=>1-Math.pow(1-clamp(t),3); const TICK=30;"
              + body.replace("export const", "const").replace(" as const", "")
              + "; console.log(JSON.stringify([0,1,2,3].map((i)=>[0,3,6,9,15,24,45].map((f)=>openDip(i,f)))));")
        js = re.sub(r"\(i: number, f: number\)", "(i, f)", js)
        res = subprocess.run(["node", "-e", js], capture_output=True, text=True)
        dips = json.loads(res.stdout)
        for i, d in enumerate(dips):
            self.assertGreater(d[0], 0.02, (i, d))  # mid-drop on frame 0 — every lifter
            self.assertGreater(abs(d[1] - d[0]) + abs(d[2] - d[1]), 0.05, (i, d))  # visibly moving in the first 0.2 s
            self.assertLess(d[-1], 0.05, (i, d))  # back at lockout by 1.5 s
        self.assertNotEqual(dips[0][2], dips[3][2])  # staggered: the drop ripples across the lifters


class EndlessVarietyTests(unittest.TestCase):
    """User, 2026-12-04: the generator must never stop with "out of topics" at 6 videos a day. Race videos never read the
    static topic pool; they cast from trait libraries × a visible variant (weight ladder / weather arc / hazard), and when
    every fresh cast is used they fall back to casts not seen for REPEAT_WINDOW videos, then to any cast that passes."""

    def setUp(self):
        self.saved = {k: getattr(rs, k) for k in ("TRAITS", "COUNTERS", "WEATHER", "HAZARDS", "REPEAT_WINDOW")}

    def tearDown(self):
        for k, v in self.saved.items():
            setattr(rs, k, v)

    def _simulate(self, n, start="20990101-00"):
        sim, t = [], dt.datetime.strptime(start, "%Y%m%d-%H").replace(tzinfo=dt.timezone.utc)
        for k in range(n):
            got = gen.race_video(sim, rs.slot_key(t + dt.timedelta(hours=rs.SLOT_HOURS * k)), tracks=rs.cached_tracks(), sfx_pack={})
            self.assertIsNotNone(got, f"the generator stopped at slot {k}")
            video, res, entry = got
            self.assertTrue(gen.passed(res), res)
            sim.append(entry)
        return sim

    def test_never_stops_when_every_cast_is_used(self):
        # a tiny library: 1 cast per layout (barbell 1, pull-up 1, rope 1, mountain 1, escape 1), one variant each
        rs.TRAITS = {"loser": ["FEAR", "DOUBT", "PANIC"], "surge": ["EGO", "HYPE"], "burnout": ["OBSESSION"], "quitter": ["MOOD"],
                     "winner": ["GRIT"], "rookie": ["DAY 1"]}
        rs.COUNTERS, rs.WEATHER, rs.HAZARDS, rs.REPEAT_WINDOW = [(60, 240)], [("clear", "rain", "snow")], {"fire": "FIRE"}, 6
        sim = self._simulate(40)
        modes = [h["variety"] for h in sim]
        self.assertEqual(modes[0], "fresh")
        self.assertIn("rotate", modes)  # an old cast comes back once it is out of the last REPEAT_WINDOW videos
        self.assertTrue(all(a["layout"] != b["layout"] for a, b in zip(sim, sim[1:])))  # the layout still never repeats

    def test_fresh_casts_first_and_fresh_seeds_unchanged(self):
        sim = self._simulate(30)
        self.assertTrue(all(h["variety"] == "fresh" for h in sim))
        keys = [h["key"] for h in sim]
        self.assertEqual(len(keys), len(set(keys)))
        mode, layout, seed = next(gen._race_attempts("20990101-00", ["rope-climb-race"], 0))
        self.assertEqual((mode, seed), ("fresh", gen.zlib.crc32(b"20990101-00:rope-climb-race:0")))  # same video as before

    def test_variant_is_part_of_the_cast_key(self):
        esc = sample("escape-chase")[2]["key"]
        self.assertRegex(esc, r"^escape-chase:.+\|(fire|flood|toxic|sand)$")
        self.assertRegex(sample("barbell-elimination")[2]["key"], r"\|\d+-\d+kg$")
        self.assertRegex(sample("pullup-bar-endurance")[2]["key"], r"\|\w+-\w+-\w+$")
        self.assertNotIn("|", sample("rope-climb-race")[2]["key"])
        base = esc.split("|")[0]
        self.assertTrue(rs.cast_used(esc, {base}))  # history from before variants blocks every variant of that cast
        self.assertFalse(rs.cast_used(base + "|flood", {base + "|fire"}))

    def test_check_modes(self):
        video, _, entry = sample("escape-chase")
        old = dict(entry, layout="rope-climb-race", winner="?")  # same cast + hazard; winner cooldown not in play
        hist = [old] + [{"format": "race", "layout": "rope-climb-race", "key": f"x{i}", "winner": "?"} for i in range(3)]
        hist[-1]["layout"] = "mountain-climb-race"
        for h in hist:
            h["format"] = "race"
        bad = lambda mode: rs.check(video, hist, gen.safety_failures, mode)["inauthentic_content"]
        self.assertTrue(bad("fresh"))
        rs.REPEAT_WINDOW = 2
        self.assertFalse(bad("rotate"))  # used 4 videos ago, outside a window of 2
        rs.REPEAT_WINDOW = 10
        self.assertTrue(bad("rotate"))
        self.assertFalse(bad("reuse"))
        self.assertTrue(bad("nonsense"))

    def test_every_hazard_and_weather_arc_renders(self):
        esc = read(f"{RACE_DIR}/Escape.tsx")
        for hz, word in rs.HAZARDS.items():
            self.assertRegex(esc, rf"\b{hz}: \{{ stops")
            for h in rs.HAZARD_HEADERS:
                text = h.replace("{H}", word)
                self.assertTrue(2 <= len(text.split()) <= 4 and rs.card_lines(text, 36, lines=1), text)
            self.assertFalse(gen.safety_failures(f"Who Outruns the {word.title()}? the {word.lower()} swallows the slow ones"))
        kinds = set(re.search(r'export type Weather = ([^;]+);', read(f"{RACE_DIR}/spec.ts")).group(1).replace('"', "").split(" | "))
        for arc in rs.WEATHER:
            self.assertEqual(len(arc), 3)
            self.assertLessEqual(set(arc), kinds)
        self.assertEqual(len(set(rs.WEATHER)), len(rs.WEATHER))

    def test_capacity_lasts_years(self):
        from itertools import combinations
        T = rs.TRAITS
        barbell = sum(1 for c in combinations(T["loser"], 3) if all(rs.board_fits(n, 4) for n in c)) * len(rs.COUNTERS)
        pullup = len({(q, b, w) for q in T["quitter"] for b in T["burnout"] for w in T["winner"] if len({q, b, w}) == 3}) * len(rs.WEATHER)
        escape = len({frozenset(x) for x in ((c, b, s, w) for c in T["loser"] for b in T["burnout"] for s in T["surge"] for w in T["winner"])
                      if len(x) == 4}) * len(rs.HAZARDS)
        per_year = 6 * 365
        self.assertGreater(pullup / (per_year / 8), 10)  # pull-up ≈ 1 in 8 videos → > 10 years of fresh casts
        self.assertGreater(barbell / (per_year / 8), 50)
        self.assertGreater(escape / (per_year / 4), 50)

    def test_head_pills_stack_after_the_column_clamp(self):
        # a pill pushed in from the frame edge (HeadPill's column clamp) is stacked where it is drawn, so it never covers a neighbour
        fx = read(f"{RACE_DIR}/fx.tsx")
        self.assertIn("const dx = pillShift(cam, x, w) + shift;", fx)
        self.assertIn("p.x + pillShift(cam, p.x, p.w)", fx)
        for f in ("Rope.tsx", "Mountain.tsx"):
            self.assertRegex(read(f"{RACE_DIR}/{f}"), r"pillLifts\(.+, f, (useCam\(\)|cam)\)", f)
        # escape (two decks, Codex QA Dec 9): a name never slides in from the edge (the clamp is cancelled), so it is stacked
        # where it is drawn — over its runner — and fades as its runner leaves the column (EscapeDeckTests)
        esc = read(f"{RACE_DIR}/Escape.tsx")
        self.assertIn("shift={-pillShift(cam, pills[i].x, pills[i].w)}", esc)
        self.assertRegex(esc, r"pillLifts\(.+stackIn\(r, i, tt / TICK, cam\)\), f\)")

    def test_variants_do_not_repeat_back_to_back(self):
        sim = self._simulate(60)
        for lay in ("escape-chase", "pullup-bar-endurance", "barbell-elimination"):
            vs = [h["key"].split("|")[1] for h in sim if h["layout"] == lay]
            self.assertTrue(all(a != b for a, b in zip(vs, vs[1:])), (lay, vs))


class ChaosContrastTests(unittest.TestCase):
    """Chaotic personality contrast (user, 2026-12-07; the mechanic of a 2.09M-view chaotic-fail Short): on rope, mountain,
    escape and the-mine one role goes hyper-speed and wipes out, one rages and smashes its equipment, and the calm winner keeps
    one even tempo from frame 0 to the finish. Rotation option (a): rope / mountain / smart-vs-hard keep running, no new
    wheel / box / hiking variations."""
    CHAOS = {"rope-climb-race": {"speed": "surge", "rage": "burnout", "tool": "rope"},
             "mountain-climb-race": {"speed": "falsepeak", "rage": "storm", "tool": "axe"},
             "escape-chase": {"speed": "rival", "rage": "burnout", "tool": "torch"},
             "the-mine": {"speed": "surge", "rage": "breaker", "tool": "pick"}}

    def test_chaos_roles_per_layout(self):
        self.assertEqual(node("spec.ts", "return m.CHAOS;"), self.CHAOS)
        self.assertEqual(node("spec.ts", "return m.SPEED_CYCLE;"), 1.8)

    def test_every_cast_has_a_speed_a_rage_and_a_calm_winner(self):
        for layout, c in self.CHAOS.items():
            for k in range(8):
                r = sample(layout, k)[0]["race"]
                roles = [x.get("role") for x in r["racers"] if not x.get("winner")]
                self.assertEqual(roles.count(c["speed"]), 1, (layout, k, roles))
                self.assertEqual(roles.count(c["rage"]), 1, (layout, k, roles))
                body = (f"const r = {json.dumps(r)}; const f = (s) => Math.round(s * 30);"
                        " const at = (i, s) => m.chaosOf(r, i, f(s));"
                        " return r.racers.map((x, i) => ({ k: m.chaosKind(r, x), f0: at(i, 0), mid: at(i, 1.5),"
                        " after: at(i, ((x.out ?? x.slip ?? r.finish) + 0.2)), end: at(i, r.finish + 0.1) }));")
                for x, got in zip(r["racers"], node("spec.ts", body)):
                    if got["k"] == "speed":  # hyper-speed from frame 0, gone once it wipes out
                        self.assertEqual((got["f0"]["speed"], got["after"]["speed"]), (1, 0), (layout, x))
                    if got["k"] == "rage":  # visibly raging from frame 0, building to the smash, gone after it
                        self.assertGreaterEqual(got["f0"]["fury"], 0.55)
                        self.assertEqual(got["after"]["fury"], 0)
                    if got["k"] == "calm":  # the winner: calm from frame 0 to the finish, never speed or fury
                        self.assertTrue(x.get("winner"))
                        self.assertEqual((got["f0"]["calm"], got["mid"]["calm"], got["f0"]["speed"], got["f0"]["fury"]), (1, 1, 0, 0))
                        self.assertEqual(got["end"]["calm"], 0)  # the celebration takes over

    def test_scenes_draw_the_contrast(self):
        fx = read(f"{RACE_DIR}/fx.tsx")
        for part in ("const SpeedTrail", "const FuryMarks", "const CalmHalo", "const DizzyStars", "export const Shatter",
                     "calm > 0.5 && strain < 0.05 ? 0", "1.4 * fury", "rotate(${P(spin)}"):
            self.assertIn(part, fx)
        for f, tool in (("Rope", 'kind="wood"'), ("Mountain", "<IceAxe"), ("Escape", "<Torch"), ("Mine", 'kind="steel"')):
            src = read(f"{RACE_DIR}/{f}.tsx")
            self.assertIn("chaos={{ ...chaosOf(r, i, f)", src, f)
            self.assertIn("SPEED_CYCLE", src, f)  # the hyper-speed racer's frantic limb cycle
            self.assertIn("<Shatter", src, f)  # the rage racer's equipment breaks apart
            self.assertIn(tool, src, f)
            self.assertIn("dizzyOf(r, i, f", src, f)  # the wipe-out: stars over the head
        # the calm winner: one even tempo (rope grips, mountain stride, escape cadence) and a near-even pace curve
        self.assertIn('k === "calm" ? (f / TICK) * CALM_TEMPO', read(f"{RACE_DIR}/Rope.tsx"))
        self.assertIn('kind === "calm" ? (f / TICK) * 3.2', read(f"{RACE_DIR}/Mountain.tsx"))
        self.assertIn('if (k === "calm") return (t * (worldX(r, i, r.finish)', read(f"{RACE_DIR}/Escape.tsx"))
        for f in ("Rope", "Mountain", "Escape", "Mine"):
            self.assertIn("1.25)", read(f"{RACE_DIR}/{f}.tsx"), f)

    def test_rotation_option_a_and_no_new_variations(self):
        for layout in ("rope-climb-race", "mountain-climb-race", "smart-vs-hard"):
            self.assertIn(layout, rs.ACTIVE)  # (a): they keep running
        self.assertEqual(set(rs.LEVER_TASKS), {"axe", "wheel", "bridge", "rollers"})  # no new wheel / box variations


class RopeCutPreviewTests(unittest.TestCase):
    """Owner direction (Dec 8 2026) + Codex QA of PR #37 at 97487b3: the no-zoom cut camera is bound to the named rope preview
    only (`race.cam = "cut"`, never set by the generator), and a fall shot cuts away while the faller is still drawn, so no
    frame holds empty ropes (5.650 / 10.550 s on rope-intensity-rush-quick-fix-20261209-12)."""

    @classmethod
    def setUpClass(cls):
        cls.races = []
        for k in range(3):
            r = dict(sample("rope-climb-race", k)[0]["race"])
            assert "cam" not in r
            r["cam"] = "cut"
            cls.races.append(r)
        rope, spec_ts = (ROOT / RACE_DIR / "Rope.tsx").as_posix(), (ROOT / RACE_DIR / "spec.ts").as_posix()
        cls.res = run_bundled(f"""
import {{ rope, hudLine, ropeShape }} from "{rope}";
import {{ cameraAt }} from "{spec_ts}";
console.log(JSON.stringify({json.dumps(cls.races)}.map((r: any) => {{
  const L = hudLine(r), out = [];
  for (let n = 0; n < L.vis.length; n++) {{
    const f = n / 2, c = cameraAt(r, f, (i, t) => rope.pos(r, i, t), (t) => rope.wide(r, t), rope.world!(r));
    const live = r.racers.map((_: any, i: number) => {{ const sh = ropeShape(r, i, f); let l = sh.head.c[0] - sh.head.r, rr = sh.head.c[0] + sh.head.r;
      for (const [a, b, w] of sh.segs) {{ l = Math.min(l, a[0] - w, b[0] - w); rr = Math.max(rr, a[0] + w, b[0] + w); }}
      const sl = (l - c.x) * c.z + 540, sr = (rr - c.x) * c.z + 540;
      return L.vis[n][i] > 0.5 && sl >= 100 && sr <= 880 && (r.racers[i].out === undefined || f <= r.racers[i].out * 30 + 15); }});
    out.push([n / 60, c.x, c.z, live.filter(Boolean).length]);
  }}
  return out;
}})));
""")

    def test_the_generator_sets_the_cut_camera_only_on_the_named_candidate(self):
        # Codex FIX on PR #41 (Dec 9): the fixed-cut preview is bound to the named 5 PM rope candidate only
        self.assertEqual(rs.CUT_CAM_IDS, ("rope-intensity-rush-quick-fix-20261209-12",))
        for layout in ("rope-climb-race", "mountain-climb-race", "smart-vs-hard"):
            self.assertNotIn("cam", sample(layout)[0]["race"])
        src = read("scripts/auto-generate-daily.py")
        self.assertIn('if vid in race_studio.CUT_CAM_IDS and layout == "rope-climb-race":', src)
        self.assertEqual(src.count('spec["cam"] = "cut"'), 1)

    def test_cut_handoff_keeps_a_live_counter_readable(self):
        # Codex FIX on PR #41 (4.567 / 9.30–9.40 s on the 5 PM rope): a fallen climber's pill gives way to live counters, and a
        # fall shot hands off while a survivor's counter pill (not just its body) is below the header band
        rope, spec_ts = read(f"{RACE_DIR}/Rope.tsx"), read(f"{RACE_DIR}/spec.ts")
        self.assertIn('const prio = r.cam === "cut" && e.s.after >= 0 ? 0 :', rope)
        self.assertIn("pt: extent(r, i, f).top - PILL.above - PILL_H", rope)
        self.assertIn("const top = q.pt ?? q.t;", spec_ts)
        # Codex QA of #42 (4.450–4.500 s): a fallen climber's fading pill is gone before it touches a live climber's body
        self.assertIn("touches(ropeShape(r, m, f), box, 12)", rope)
        for rows in self.res:
            self.assertTrue(all(live > 0 for _, _, _, live in rows))

    def test_cut_preview_feet_clear_the_caption_and_falls_cut_to_a_survivor(self):
        spec_ts = read(f"{RACE_DIR}/spec.ts")
        self.assertIn("q.b - (1270 - STAGE_MID) / z", spec_ts)  # feet above the caption band (screen y <= 1270)
        self.assertIn("(x.out === undefined || fr(x.out) > tt) && inCol(i, c.x, c.z, tt, c.y)", spec_ts)  # survivor in view
        self.assertIn("if (cut - sh.from < 9 && shots.length > 1) shots.pop();", spec_ts)  # cuts stay >= 0.3 s apart

    def test_no_cuts_and_no_zoom_under_the_fixed_camera(self):
        # owner, Dec 10: the fixed 1× wide shot wins over the old cut preview — one shot, no zoom, no jump between frames
        for rows in self.res:
            self.assertEqual({z for _, _, z, _ in rows}, {1})
            for a, b in zip(rows, rows[1:]):
                self.assertLess(abs(b[1] - a[1]), 30, b[0])

    def test_every_frame_shows_a_live_climber(self):
        for rows in self.res:
            for t, x, z, live in rows:
                self.assertGreater(live, 0, t)


class SmartHudClearanceTests(unittest.TestCase):
    """Codex local QA of #40 on smart-hard-work-smart-work-20261209-08 (Dec 9): SMART WORK lost its counter at 8.85–9.58 s,
    HARD WORK's pill crossed SMART WORK's legs / torso at 13.4 / 15 / 16 s, and HOW?! covered the winner at 18.5–19.2 s.
    Every 60 fps frame of one sample per scenario: a racer in frame keeps a readable pill, no pill crosses the other
    stickman's drawn body, pills stay >= 20 px apart and inside x 100–880, and no bubble covers the other racer."""

    @classmethod
    def setUpClass(cls):
        seen = {}
        for k in range(40):
            v = sample("smart-vs-hard", k)[0]
            seen.setdefault(v["race"]["task"], v["race"])
            if len(seen) == 4:
                break
        cls.races = list(seen.values())
        D = (ROOT / RACE_DIR).as_posix()
        cls.res = run_bundled(f"""
import {{ leverage, lvHud, bodySpan }} from "{D}/Leverage.tsx";
import {{ cameraAt }} from "{D}/spec.ts";
import {{ toScreen, zoneFade, bodyInFrame, pillShift, bubbleAt, bubbleOn }} from "{D}/fx.tsx";
import {{ PILL, PILL_H }} from "{D}/zones.ts";
console.log(JSON.stringify({json.dumps(cls.races)}.map((r: any) => {{
  const bad: any[] = [];
  for (let n = 0; n < Math.ceil(r.seconds * 60); n++) {{
    const f = n / 2, c = cameraAt(r, f, (i, t) => leverage.pos(r, i, t), (t) => leverage.wide(r, t)), cam = {{ ...c, sx: 0, sy: 0 }}, h = lvHud(r, f, cam);
    const boxes = h.pills.map((p: any, i: number) => {{
      const dx = pillShift(cam, p.x, p.w) + h.shift[i], y = p.headTop - PILL.above - PILL_H - h.lift[i];
      const k = zoneFade(cam, {{ x: p.x - p.w / 2 + dx, y, w: p.w, h: PILL_H }}) * bodyInFrame(cam, [p.x - 80, p.x + 80]);
      const a = toScreen(cam, p.x + dx - p.w / 2, y), b = toScreen(cam, p.x + dx + p.w / 2, y + PILL_H);
      const bd = h.bodies[i], inFrame = toScreen(cam, bd.r, 0).x > 100 && toScreen(cam, bd.l, 0).x < 880;
      if (inFrame && k < 0.98) bad.push([n / 60, "unreadable", i]);
      if (k > 0.02 && (a.x < 100 || b.x > 880)) bad.push([n / 60, "column", i]);
      r.racers.forEach((_: any, m: number) => {{ const sp = m === i && p.headTop === p.tip ? null : bodySpan(r, m, f / 30, y, y + PILL_H, 8);
        if (k > 0.02 && sp && p.x + dx - p.w / 2 < sp[1] && sp[0] < p.x + dx + p.w / 2) bad.push([n / 60, "pill-body", i]); }});
      return [k, a.x, a.y, b.x, b.y];
    }});
    h.pills.forEach((p: any, i: number) => {{
      if (!h.leader[i]) return;  // Codex QA of #40 @ 3ad3d01: a drawn leader never crosses the other racer (4.0 / 15.0 s)
      const y = p.headTop - PILL.above - PILL_H - h.lift[i], cx = p.x + pillShift(cam, p.x, p.w) + h.shift[i];
      for (let k = 0; k <= 24; k++) {{ const u = k / 24, yy = y + PILL_H + (p.headTop - 10 - y - PILL_H) * u, xx = cx + (p.x - cx) * u, sp = bodySpan(r, 1 - i, f / 30, yy - 1, yy + 1, 6);
        if (sp && xx > sp[0] && xx < sp[1]) {{ bad.push([n / 60, "leader", i]); break; }} }}
    }});
    for (let yy = 300; yy < 1400; yy += 6) {{ const a = bodySpan(r, 0, f / 30, yy, yy + 6, 6), b = bodySpan(r, 1, f / 30, yy, yy + 6, 6);
      if (a && b && a[0] < b[1] && b[0] < a[1]) {{ bad.push([n / 60, "contact"]); break; }} }}  // 14.0 s at the bridge lip
    if (boxes[0][0] > 0.02 && boxes[1][0] > 0.02 && boxes[0][1] < boxes[1][3] + 20 && boxes[1][1] < boxes[0][3] + 20 && boxes[0][2] < boxes[1][4] + 20 && boxes[1][2] < boxes[0][4] + 20) bad.push([n / 60, "pill-pill"]);
    r.racers.forEach((x: any, i: number) => (x.bubbles ?? []).filter((bb: any) => bubbleOn(f, bb.at * 30, 56)).forEach((bb: any) => {{
      const q = bubbleAt(cam, h.bubbles[i].x, h.bubbles[i].y, bb.text, h.bubbles[i].side), o = h.bodies[1 - i];
      const a = toScreen(cam, q.x, q.y), b = toScreen(cam, q.x + q.w, q.y + q.h), oa = toScreen(cam, o.l, o.t), ob = toScreen(cam, o.r, o.b);
      if (a.x < ob.x && oa.x < b.x && a.y < ob.y && oa.y < b.y) bad.push([n / 60, "bubble-body", i]);
    }}));
  }}
  return bad;
}})));
""")

    def test_four_scenarios_sampled(self):
        self.assertEqual(len(self.races), 4)

    def test_counters_readable_and_clear_of_bodies_and_bubbles(self):
        for race, bad in zip(self.races, self.res):
            self.assertEqual(bad, [], race["task"])

class EscapeDeckTests(unittest.TestCase):
    """Codex local QA of the 9 PM PKT projection escape-habit-nerves-adrenaline-20261209-16 (Dec 9): at 8.817–9.283 s the
    burnout crossed RUSH, at 13.833–14.033 s the tripping RUSH crossed HABIT's leg, and at 18.517–19.05 s the finish stacked
    the bodies and HOW?! clipped HABIT's pill. Two decks: the three runners who fall, stop or trip are on the catwalk, the
    underdog alone on the floor. Every 60 fps frame of that exact fixture + one sample: no two drawn bodies touch, every
    body stays inside Zone B on screen, shown names keep 20 px apart and off every other body, and every drawn bubble keeps
    clear of every shown name and every body."""

    FIXTURE = json.loads(r'''{"finish": 18.2, "overtake": 16.5, "hazard": "sand", "layout": "escape-chase", "racers": [{"name": "HABIT", "role": "comeback", "winner": true, "color": "110, 200, 255"}, {"name": "NERVES", "role": "caught", "out": 4.1, "callout": "NERVES FREEZES", "color": "182, 206, 255"}, {"name": "ADRENALINE", "role": "burnout", "out": 8.9, "callout": "OUT OF FUEL", "bubbles": [{"at": 2.3, "text": "TOO SLOW"}], "color": "255, 80, 124"}, {"name": "RUSH", "role": "rival", "slip": 13.5, "callout": "RUSH TRIPS", "bubbles": [{"at": 0.4, "text": "TOO SLOW"}, {"at": 18.35, "text": "HOW?!"}], "color": "160, 255, 90"}], "header": "WHO ESCAPES?", "end_prompt": "WHICH ONE ARE YOU?", "twist": "underdog", "stamp": "NEVER STOP.", "prompt_at": 18.6, "seconds": 19.2, "resets": [{"at": 0.8, "focus": 3, "z": 1.22}], "music": {"seed": 1243208157, "track": "race-track-8.mp3"}, "sfx_pack": {"impact": "eleven-impact", "whoosh": "eleven-whoosh", "swap": ["deep-hit", "crash", "clank", "sub-drop", "day100-drop", "air-whoosh", "whoosh", "chime", "thunder", "tap", "tick", "rep", "soft-pop", "scribble"]}}''')

    @classmethod
    def setUpClass(cls):
        cls.races = [cls.FIXTURE, sample("escape-chase", 0)[0]["race"]]
        D = (ROOT / RACE_DIR).as_posix()
        rig = (ROOT / "src" / "templates" / "viral" / "rig.tsx").as_posix()
        cls.res = run_bundled(f"""
import {{ escape, escapeGeo as G, escBubblePlan, UPPER }} from "{D}/Escape.tsx";
import {{ joints }} from "{rig}";
import {{ bubbleAt, pillLifts, zoneFade, toScreen }} from "{D}/fx.tsx";
import {{ cameraAt, fr }} from "{D}/spec.ts";
const caps = (r: any, i: number, f: number) => {{
  const s = G.run(r, i, f), j: any = joints(s.pose), a = ((s.spin ?? 0) * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a), [px, py] = s.pivot ?? j.hip;
  const R = (q: number[]) => [px + (q[0] - px) * c - (q[1] - py) * sn, py + (q[0] - px) * sn + (q[1] - py) * c];
  const L = 12 * j.s, W = 14 * j.s;
  const segs: [number[], number[], number][] = [[j.sh, j.hip, W], [j.sh, j.aF.e, L], [j.aF.e, j.aF.h, L], [j.sh, j.aB.e, L], [j.aB.e, j.aB.h, L],
    [j.hip, j.lF.k, L], [j.lF.k, j.lF.ft, L], [j.hip, j.lB.k, L], [j.lB.k, j.lB.ft, L], [j.head, j.head, 26.5 * j.s]];
  return {{ gone: s.gone, lane: s.lane, caps: segs.map(([p, q, w]) => [R(p), R(q), w] as [number[], number[], number]) }};
}};
const segd = (p: number[], q: number[], a: number[], b: number[]) => {{
  let m = Infinity;
  for (let k = 0; k <= 12; k++) {{ const t = k / 12, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)); m = Math.min(m, Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy)); }}
  return m;
}};
const boxd = (p: number[], q: number[], w: number, b: any) => {{
  let m = Infinity;
  for (let k = 0; k <= 12; k++) {{ const t = k / 12, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
    m = Math.min(m, Math.hypot(Math.max(b.x - x, 0, x - (b.x + b.w)), Math.max(b.y - y, 0, y - (b.y + b.h)))); }}
  return m - w;
}};
const gap = (a: any, b: any) => Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));
console.log(JSON.stringify({json.dumps(cls.races)}.map((r: any) => {{
  const bad: any[] = [], plans = r.racers.map((x: any, i: number) => (x.bubbles ?? []).map((_: any, k: number) => escBubblePlan(r, i, k)));
  const lanes = r.racers.map((_: any, i: number) => G.run(r, i, 0).lane);
  for (let n = 0; n <= Math.round(r.seconds * 60); n++) {{
    const f = n / 2, t = f / 30, cam: any = {{ ...cameraAt(r, f, (q: number, ff: number) => escape.pos(r, q, ff), (ff: number) => escape.wide(r, ff), G.exitWorld(r)), sx: 0, sy: 0 }};
    const C = r.racers.map((_: any, i: number) => caps(r, i, f)), live = (i: number) => C[i].gone < 0.5;
    for (let i = 0; i < C.length; i++) for (let q = i + 1; q < C.length; q++) {{
      if (!live(i) || !live(q)) continue;
      let m = Infinity;
      for (const [p, pp, w] of C[i].caps) for (const [a, b, v] of C[q].caps) m = Math.min(m, Math.min(segd(p, pp, a, b), segd(a, b, p, pp)) - w - v);
      if (m < 2) bad.push([n / 60, "body-body", i, q, Math.round(m)]);
    }}
    C.forEach((cc: any, i: number) => {{
      if (!live(i)) return;
      let top = Infinity, bot = -Infinity;
      for (const [p, q, w] of cc.caps) {{ top = Math.min(top, p[1] - w, q[1] - w); bot = Math.max(bot, p[1] + w, q[1] + w); }}
      if (toScreen(cam, 0, top).y < 430 || toScreen(cam, 0, bot).y > 1290) bad.push([n / 60, "zone-b", i]);
      // fixed wide shot (owner, Dec 9): every racer still in the race keeps its whole body inside the x 100–880 column
      if (r.racers[i].out === undefined || t < r.racers[i].out) {{
        let l = Infinity, rr = -Infinity;
        for (const [p, q, w] of cc.caps) {{ l = Math.min(l, p[0] - w, q[0] - w); rr = Math.max(rr, p[0] + w, q[0] + w); }}
        if (toScreen(cam, l, 0).x < 99 || toScreen(cam, rr, 0).x > 881) bad.push([n / 60, "x-column", i, Math.round(toScreen(cam, l, 0).x), Math.round(toScreen(cam, rr, 0).x)]);
      }}
    }});
    if (Math.abs(cam.z - 1) > 1e-9) bad.push([n / 60, "zoom", cam.z]);  // one fixed scale: no animated zoom, no push-in
    const ps = r.racers.map((_: any, i: number) => G.pillIn(r, i, t));
    const lift = pillLifts((tt: number) => r.racers.map((_: any, i: number) => G.stackIn(r, i, tt / 30, cam)), f).map((v: number, i: number) => (ps[i].below ? 0 : v));
    const shown = ps.map((p: any, i: number) => {{
      const b = G.pillDrawn(cam, p, lift[i], 1);
      return G.pillHidden(r, i, t) < 0.95 && zoneFade(cam, b) * G.nameFit(r, i, f, cam) > 0.05 ? b : null;
    }});
    shown.forEach((b: any, i: number) => {{
      if (!b) return;
      C.forEach((cc: any, q: number) => {{
        if (!live(q)) return;
        let m = Infinity; for (const [p, pp, w] of cc.caps) m = Math.min(m, boxd(p, pp, w, b));
        if (m < (q === i ? 0 : 6)) bad.push([n / 60, "pill-body", i, q, Math.round(m)]);
      }});
      shown.forEach((o: any, q: number) => {{ if (o && q > i && gap(b, o) < 19.5) bad.push([n / 60, "pill-pill", i, q]); }});
    }});
    // every racer still in the race shows its readable counter, fully inside x 100–880 (Codex QA on 5217d44)
    r.racers.forEach((x: any, i: number) => {{
      if (!(x.out === undefined || t < x.out) || (x.winner && t >= r.finish)) return;
      const b = shown[i];
      if (!b) {{ bad.push([n / 60, "counter-hidden", i]); return; }}
      const L = toScreen(cam, b.x, 0).x, R = toScreen(cam, b.x + b.w, 0).x;
      if (L < 99 || R > 881) bad.push([n / 60, "counter-x", i, Math.round(L), Math.round(R)]);
    }});
    r.racers.forEach((x: any, i: number) => (x.bubbles ?? []).forEach((bu: any, k: number) => {{
      const g = plans[i][k], at = fr(bu.at);
      if (!g || f < at || f > at + g.hold + 7) return;
      const hx = joints(G.run(r, i, f).pose).head[0], pb = G.pillDrawn(cam, ps[i], lift[i]);
      const b = bubbleAt(cam, hx, G.bubbleY(ps[i], lift[i]) + g.dy, bu.text, g.side, g.beside ? (g.side > 0 ? pb.x + pb.w : pb.x) : undefined);
      shown.forEach((o: any, q: number) => {{ if (o && gap(b, G.pillDrawn(cam, ps[q], lift[q], G.popOf(r, q, f))) * cam.z < 12) bad.push([n / 60, "bubble-pill", i, q]); }});
      C.forEach((cc: any, q: number) => {{ if (!live(q)) return; let m = Infinity; for (const [p, pp, w] of cc.caps) m = Math.min(m, boxd(p, pp, w, b)); if (m < 6) bad.push([n / 60, "bubble-body", i, q]); }});
    }}));
  }}
  return {{ bad, plans, lanes, upper: UPPER }};
}})));
""")

    def test_no_two_bodies_touch_and_every_label_is_clear(self):
        for r, res in zip(self.races, self.res):
            self.assertEqual(res["bad"][:12], [], r["racers"][0]["name"])

    def test_the_winner_runs_alone_on_the_floor(self):
        for r, res in zip(self.races, self.res):
            for x, lane in zip(r["racers"], res["lanes"]):
                self.assertEqual(lane == res["upper"], not x.get("winner"), x["name"])

    def test_every_bubble_of_the_9pm_fixture_is_shown_in_full(self):
        plans = [p for row in self.res[0]["plans"] for p in row]
        self.assertEqual(len(plans), 3)
        for p in plans:
            self.assertIsNotNone(p)
            self.assertEqual(p["hold"], 48)


if __name__ == "__main__":
    unittest.main()


class SmartVsHardTests(unittest.TestCase):
    """smart-vs-hard leverage layout + slowed-phonk tracks (user, 2026-12-04; mechanics of a 38.3M-view "work smart" Short)."""

    def test_about_a_fifth_of_the_slots(self):
        races = []
        for _ in range(240):
            races.append({"layout": rs.layout_order(races)[0]})
        seq = [h["layout"] for h in races]
        share = seq.count(rs.LEVER) / len(seq)
        self.assertTrue(0.20 <= share <= 0.25, share)
        self.assertTrue(all(a != b for a, b in zip(seq, seq[1:])))
        self.assertGreaterEqual(sum(l in rs.MOVING for l in seq) / len(seq), 0.74)  # it is a motion race too

    def test_two_racers_same_task_and_the_twist(self):
        tasks, prompts = set(), set()
        for k in range(16):
            video, res, entry = sample(rs.LEVER, k)
            self.assertTrue(gen.passed(res), res)
            r = video["race"]
            hard, smart = r["racers"]
            self.assertEqual((hard["role"], smart["role"], smart.get("winner"), hard.get("winner")), ("surge", "smart", True, None))
            self.assertIn(hard["name"], rs.LEVER_HARD)
            self.assertIn(smart["name"], rs.LEVER_SMART)
            # v3: the tool at 0:03–0:05 → HARD slips → SMART's tool slips → the late overtake → the win (nobody drops out)
            self.assertTrue(3.0 <= r["tool_at"] <= 5.0 and r["tool_at"] < hard["slip"] < smart["slip"] < r["overtake"] < r["finish"] < r["prompt_at"] < r["seconds"], r)
            self.assertNotIn("out", hard)
            lazy = [b for b in hard["bubbles"] if b["text"] == rs.LEVER_MOCK]
            self.assertTrue(lazy and lazy[0]["at"] <= rs.LEVER_MOCK_BY)  # the 2-word mock lands while SMART builds
            self.assertIn(r["task"], rs.LEVER_TASKS)
            if r["task"] in rs.LEVER_KG:
                self.assertIn(r["load"], rs.LEVER_LOADS)
            else:
                self.assertNotIn("load", r)
            self.assertTrue(18 <= r["seconds"] <= 22)
            self.assertLessEqual(r["seconds"] - r["prompt_at"], 1.0 + 1e-9)
            self.assertIn(r["end_prompt"], rs.PROMPTS[rs.LEVER])
            self.assertTrue(entry["key"].endswith("|" + rs.variant_of(r)), entry["key"])
            tasks.add(r["task"]); prompts.add(r["end_prompt"])
        self.assertEqual(tasks, set(rs.LEVER_TASKS))
        self.assertEqual(prompts, set(rs.PROMPTS[rs.LEVER]))

    def test_the_gate_rejects_a_broken_twist(self):
        video = sample(rs.LEVER)[0]
        self.assertTrue(gen.passed(rs.check(video, [], gen.safety_failures)))
        early = json.loads(json.dumps(video))
        early["race"]["overtake"] = early["race"]["tool_at"] + 1  # glides past too soon after the build
        self.assertFalse(gen.passed(rs.check(early, [], gen.safety_failures)))
        quiet = json.loads(json.dumps(video))
        quiet["race"]["racers"][0]["bubbles"] = [b for b in quiet["race"]["racers"][0]["bubbles"] if b["text"] != "LAZY?"]  # no mock
        self.assertFalse(gen.passed(rs.check(quiet, [], gen.safety_failures)))
        three = json.loads(json.dumps(video))
        three["race"]["racers"].append(dict(three["race"]["racers"][0], name="GRIND"))  # exactly 2 characters
        self.assertFalse(gen.passed(rs.check(three, [], gen.safety_failures)))

    def test_phonk_is_preferred_on_smart_vs_hard(self):
        tracks = rs.cached_tracks()  # the heavy pool files committed on this branch
        styles = rs.track_styles()
        phonk = [t for t in tracks if styles.get(t) == rs.LEVER_STYLE]
        self.assertGreaterEqual(len(phonk), 4)
        self.assertEqual(phonk, tracks)  # every cached rotation track is a heavy-phonk track
        races = []
        for _ in range(2 * len(phonk)):
            t = rs.pick_track(races, tracks, phonk)
            self.assertIn(t, phonk); races.append({"music": t})
        self.assertEqual([r["music"] for r in races[:len(phonk)]], phonk)  # LRU inside the phonk pool, never back-to-back
        self.assertTrue(all(a["music"] != b["music"] for a, b in zip(races, races[1:])))
        self.assertEqual(rs.pick_track([{"music": tracks[0]}], tracks, []), tracks[1])  # other layouts: the whole cache
        self.assertEqual(rs.pick_track([], tracks, ["phonk-heavy-99.mp3"]), tracks[0])  # preference not cached → whole cache
        meta = {t["file"]: t for t in json.loads(read("public/audio/race-tracks.json"))["tracks"]}
        for t in phonk:
            self.assertTrue(meta[t]["licence"].startswith("commercial:"))
            self.assertLessEqual(abs(meta[t]["loudness_lufs"] + 10), 1.0)
        v, res, e = gen.race_video([], "20990102-00", [rs.LEVER], tracks=tracks)
        self.assertIn(e["music"], phonk)
        self.assertNotIn("ElevenLabs", read("scripts/auto-generate-daily.py").split("def race_video")[1].split("\ndef ")[0].replace("cached ElevenLabs", ""))

    def test_scene_is_registered(self):
        spec, studio, scene = read(f"{RACE_DIR}/spec.ts"), read(f"{RACE_DIR}/RaceStudio.tsx"), read(f"{RACE_DIR}/Leverage.tsx")
        self.assertIn('"smart-vs-hard": leverage', studio)
        self.assertIn('"smart-vs-hard": FIXED_WIDE', spec)
        for part in ("const LANE = [890, 1310]", "HeadPill", "Impact", "GoldenSpot", "WinBurst", "impacts:", "ROLL", "GRIND", "PLANK", "STONE"):
            self.assertIn(part, scene)
        self.assertNotIn("sail", scene.lower())  # v3: the sail variant is gone (unrealistic for 600 KG indoors)


class LifeDoesntGetEasierTests(unittest.TestCase):
    """Life Doesn't Get Easier (I_NoDX7v3ms, 45.7 s; Codex measured prep Dec 11): a 1-to-1 adaptation on the new heavy phonk
    pool (owner via Gemini Dec 11, 11:18 PM PKT): never race-track-1..8, one pass of phonk-heavy-7, the first word by 0.30 s."""
    FIX = ROOT / "config/fixtures/life-doesnt-get-easier.json"

    def test_fixture_matches_the_reference_and_the_new_pool(self):
        v = json.loads(self.FIX.read_text())
        # owner re-cut (Dec 12, 10:20 AM PKT): the measured 45.7 s arc at ~1.34× (tempo 1.35 → 33.9 s ± 3), dead time cut
        self.assertEqual((v["race"]["layout"], v["race"]["seconds"], v["reference"]), ("life-boulder", 33.5, {"id": "I_NoDX7v3ms", "seconds": 45.7, "tempo": 1.35}))
        self.assertEqual(rs.runtime_failures(v), [])
        self.assertEqual(v["audio"], v["race"]["music"]["track"])
        self.assertEqual(v["audio"], "phonk-heavy-7.mp3")
        self.assertNotIn(v["audio"], rs.RETIRED_TRACKS)
        self.assertGreaterEqual(v["race"]["music"]["loop_s"], v["race"]["seconds"])  # one pass, no loop seam
        self.assertEqual(rs.music_loop_failures(v), [])
        vo = v["race"]["voiceover"]
        self.assertEqual([x["text"] for x in vo], [
            "The hill wasn't getting any easier.", "The stone wouldn't budge.", "Discipline braced beside him.", "Obsession pushed hard.",
            "Consistency kept pushing.", "Rain hit. Resilience held on.", "Hope stepped in.", "Courage took a grip.", "Faith joined the push.",
            "Together, they got it over.", "Then their work became his strength.", "The hill stayed the same. He got stronger."])
        # the owner's cue draft (10:22 AM) + Codex's dissolve cue (FIX on PR #72)
        self.assertLessEqual(vo[0]["at"], 0.30)  # the first word by 0.30 s
        self.assertTrue(all(x["licence"].startswith("commercial:") and (ROOT / "public/voiceovers" / x["file"]).exists() for x in vo))
        self.assertTrue(all(a["at"] + a["dur"] + 0.3 <= b["at"] + 1e-9 for a, b in zip(vo, vo[1:])))  # lines never overlap
        self.assertEqual(v["race"]["end_prompt"], "WHAT KEPT YOU GOING?")
        self.assertEqual(v["upload_meta"]["title"], "What Makes You Stronger? #shorts")
        scene = read(f"{RACE_DIR}/LifeBoulder.tsx")  # the scene's own cue windows follow the fixture
        self.assertEqual(json.loads(scene.split("export const VO_WINDOWS: [number, number][] = ")[1].split(";")[0]),
                         [[x["at"], round(x["at"] + x["dur"] - 0.15, 2)] for x in vo])

    def test_recut_runtime_rule(self):
        # Codex FIX on PR #72: the tempo exception is scoped to the approved Life fixture and its approved value only
        life = {"id": "life-doesnt-get-easier", "reference": {"id": "I_NoDX7v3ms", "seconds": 45.7}, "race": {"seconds": 33.5}}
        self.assertTrue(rs.runtime_failures(life))  # without its tempo the plain ±3 s of 45.7 s applies
        for tempo, ok in ((1.35, True), (1.4, False), (1.3, False), (True, False), ("1.35", False)):
            v = json.loads(json.dumps(life)); v["reference"]["tempo"] = tempo
            self.assertEqual(rs.runtime_failures(v) == [], ok, tempo)
        for vid, rid in (("another-fixture", "I_NoDX7v3ms"), ("life-doesnt-get-easier", "someOtherId")):  # no generic widening
            v = {"id": vid, "reference": {"id": rid, "seconds": 45.7, "tempo": 1.35}, "race": {"seconds": 33.5}}
            self.assertTrue(rs.runtime_failures(v), (vid, rid))
        ordinary = {"id": "x", "reference": {"id": "abc", "seconds": 36.9}, "race": {"seconds": 36.9}}
        self.assertEqual(rs.runtime_failures(ordinary), [])  # ordinary fixtures keep the reference-length check
        ordinary["race"]["seconds"] = 33.5
        self.assertTrue(rs.runtime_failures(ordinary))

    def test_master_audio_ends_with_the_picture(self):
        self.assertIn('"-shortest"', read("scripts/render-all.mjs"))  # Codex FIX on PR #72: audio 34.10 s vs picture 34.00 s

    def test_layout_is_registered(self):
        self.assertIn('"life-boulder": lifeBoulder', read(f"{RACE_DIR}/RaceStudio.tsx"))
        self.assertIn('"life-boulder": FIXED_WIDE', read(f"{RACE_DIR}/spec.ts"))
        scene = read(f"{RACE_DIR}/LifeBoulder.tsx")
        for name in ("DISCIPLINE", "OBSESSION", "CONSISTENCY", "RESILIENCE", "HOPE", "COURAGE", "FAITH"):
            self.assertIn(f'name: "{name}"', scene)

    def test_new_builds_never_pick_a_retired_track(self):
        self.assertFalse(set(rs.cached_tracks()) & set(rs.RETIRED_TRACKS))
        sim, t0 = [], dt.datetime(2099, 5, 1, tzinfo=dt.timezone.utc)
        for k in range(12):  # the scheduled new-build path with the real cache
            video, res, entry = gen.race_video(sim, rs.slot_key(t0 + dt.timedelta(hours=rs.SLOT_HOURS * k)))
            self.assertTrue(gen.passed(res), res)
            self.assertNotIn(video.get("audio"), rs.RETIRED_TRACKS)
            self.assertTrue(str(entry["music"]).startswith("phonk-heavy-"), entry["music"])
            sim.append(entry)
        # no eligible heavy track: fail closed (no video), never the synth or a retired file (Codex QA on PR #69)
        for tracks in ([], list(rs.RETIRED_TRACKS), ["phonk-heavy-99.mp3"]):
            self.assertIsNone(gen.race_video([], "20990601-04", ["rope-climb-race"], tracks=tracks))
        v = json.loads(self.FIX.read_text())
        self.assertEqual(rs.music_pool_failures(v), [])
        for bad in ("race-track-5.mp3", "phonk-heavy-99.mp3", None):
            w = json.loads(json.dumps(v)); w["audio"] = w["race"]["music"]["track"] = bad
            self.assertTrue(rs.music_pool_failures(w), bad)  # a new-build fixture on an old / missing / no track is refused
        for fx in sorted((ROOT / "config/fixtures").glob("*.json")):  # every fixture: heavy pool, or an exact cleared record
            rel = fx.relative_to(ROOT).as_posix()
            self.assertEqual(rs.music_pool_failures(json.loads(fx.read_text()), fixture=rel), [], fx.name)
        # an exemption is the exact record, never the id: same id at another path, edited bytes or no fixture = a new build
        shred = json.loads(read("config/fixtures/shredder-who-gets-out.json"))
        self.assertTrue(rs.music_pool_failures(shred))  # no fixture record given
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            for name, body in (("config/fixtures/x.json", read("config/fixtures/shredder-who-gets-out.json")),
                               ("config/fixtures/shredder-who-gets-out.json", read("config/fixtures/shredder-who-gets-out.json") + " ")):
                (root / name).parent.mkdir(parents=True, exist_ok=True); (root / name).write_text(body)
                self.assertTrue(rs.music_pool_failures(shred, root=root, fixture=name), name)
        mism = json.loads(self.FIX.read_text()); mism["race"]["music"]["track"] = "phonk-heavy-1.mp3"
        self.assertTrue(rs.music_pool_failures(mism))  # audio / race.music.track mismatch
        pins = json.loads(read("config/slot-pins.json"))
        for slot in ("20261211-22", "20261212-04"):  # the confirmed 3 AM / 9 AM pins still resolve and pass
            video, res, entry = gen.fixture_video(pins[slot], slot)
            self.assertTrue(gen.passed(res), (slot, res))
            self.assertIsNone(gen.release_block(slot))

    def test_the_release_gate_refuses_a_new_pin_without_an_eligible_track(self):
        """The actual release path (release_block → fixture_video) on a temporary new pin: one valid fixture, then a retired
        track, an absent asset, a missing / mismatched track field and no eligible pool are each refused before any write."""
        slot, good = "20991231-10", json.loads(self.FIX.read_text())
        self.addCleanup(setattr, gen, "METADATA_LOCK_FROM", gen.METADATA_LOCK_FROM)
        gen.METADATA_LOCK_FROM = "99991231-22"  # a legacy (#shorts) fixture on a 2099 slot: this test covers the music gate only
        cases = {"valid": lambda v: v}
        def retired(v): v["audio"] = v["race"]["music"]["track"] = "race-track-5.mp3"; return v
        def absent(v): v["audio"] = v["race"]["music"]["track"] = "phonk-heavy-9.mp3"; return v
        def no_track(v): v["race"]["music"].pop("track"); return v
        def mismatch(v): v["race"]["music"]["track"] = "phonk-heavy-1.mp3"; return v
        cases.update(retired=retired, absent=absent, no_track=no_track, mismatch=mismatch)
        with tempfile.TemporaryDirectory(dir=ROOT / "config/fixtures") as d:
            for name, edit in cases.items():
                fx = Path(d) / f"{name}.json"
                fx.write_text(json.dumps(edit(json.loads(json.dumps(good)))))
                pin = {"fixture": fx.relative_to(ROOT).as_posix()}
                with mock.patch.object(gen, "slot_pin", lambda s, p=pin: p):
                    block = gen.release_block(slot)
                if name == "valid":
                    self.assertIsNone(block)
                else:
                    self.assertIsNotNone(block, name)
            fx = Path(d) / "pool.json"; fx.write_text(json.dumps(good))  # no eligible pool at all
            pin = {"fixture": fx.relative_to(ROOT).as_posix()}
            with mock.patch.object(gen, "slot_pin", lambda s, p=pin: p), mock.patch.object(rs, "cached_tracks", lambda root=ROOT: []):
                self.assertIsNotNone(gen.release_block(slot))

    def test_opener_crest_and_celebration_geometry(self):
        """Owner re-cut (Dec 12, 10:20 AM PKT) on top of the Codex FIX on PR #71, all in OUTPUT time: a committed push at frame
        0 (the stone visibly moves and rolls within 0.25 s, the feet planted, on the ground); a smooth speed map; no isolated
        jump of the stone across the crest; the team behind the rolling stone; every helper visible + labelled when named."""
        life = (ROOT / RACE_DIR / "LifeBoulder.tsx").as_posix()
        v = json.loads(self.FIX.read_text())
        # DISCIPLINE … FAITH in arrival order, each at its spoken name ("Rain hit." comes first: "Resilience" ~1.3 s in)
        named = [x["at"] + (1.4 if x["text"].startswith("Rain hit.") else 0.3) for x in v["race"]["voiceover"][2:9]]
        res = run_bundled(f"""
import {{ boulderAt, camAt, memberPose, TEAM, R, sceneT, outT, END, tagAlpha, groundY }} from "{life}";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig.tsx').as_posix()}";
const scr = (t: number, x: number, y: number) => {{ const c = camAt(t); return [(x - c.x) * c.z + 540, (y - c.y) * c.z + 960]; }};
const steps: number[] = []; let prev: number[] | null = null;
for (let f = Math.floor(outT(30.35) * 60); f <= Math.ceil(outT(30.8) * 60); f++) {{ const t = sceneT(f / 60), b = boulderAt(t), s = scr(t, b.x, b.y); if (prev) steps.push(Math.hypot(s[0] - prev[0], s[1] - prev[1])); prev = s; }}
const feet = (u: number) => {{ const j: any = joints(memberPose(0, sceneT(u), u).pose); return [j.lF.ft, j.lB.ft]; }};
const f0 = feet(0); let slide = 0, lifted = 0;
for (let f = 1; f <= 30; f++) {{ const a = feet((f - 1) / 60), c = feet(f / 60);
  for (let k = 0; k < 2; k++) {{ const onA = Math.abs(a[k][1] - groundY(a[k][0])) < 0.5, onC = Math.abs(c[k][1] - groundY(c[k][0])) < 0.5;
    if (onA && onC) slide = Math.max(slide, Math.abs(c[k][0] - a[k][0])); else lifted++; }} }}
const b0 = boulderAt(0), b1 = boulderAt(sceneT(0.25)), h0 = (memberPose(0, 0, 0).pose as any).x, h1 = (memberPose(0, sceneT(0.25), 0.25).pose as any).x;
const sp: number[] = []; for (let u = 0; u < END - 0.02; u += 0.02) sp.push((sceneT(u + 0.02) - sceneT(u)) / 0.02);
let sep = 1e9;
for (let f = Math.floor(outT(31.15) * 60); f <= Math.ceil(outT(32.8) * 60); f++) {{ const u = f / 60, t = sceneT(u), b = boulderAt(t); sep = Math.min(sep, b.x - R - Math.max(...TEAM.map((_, i) => (memberPose(i, t, u).pose as any).x))); }}
const named = {json.dumps(named)};
console.log(JSON.stringify({{ steps, slide, lifted, ground: f0.map((p: number[]) => Math.abs(p[1] - groundY(p[0]))), move: b1.x - b0.x, roll: b1.spin - b0.spin, hip: h1 - h0,
  smin: Math.min(...sp), smax: Math.max(...sp), END, back: Math.abs(outT(sceneT(17.3)) - 17.3), sep,
  tags: named.map((u: number, k: number) => tagAlpha(k + 1, sceneT(u))), vis: named.map((u: number, k: number) => memberPose(k + 1, sceneT(u), u).alpha) }}));
""")
        st = res["steps"]
        self.assertLess(max(abs(a - b) for a, b in zip(st, st[1:])), 0.5, st)  # smooth on-screen motion through the crest
        self.assertLess(max(st), 8, st)
        self.assertLess(res["slide"], 0.5)  # a foot on the ground never slides in the shove (0–0.5 s) …
        self.assertGreater(res["lifted"], 0)  # … the drive step lifts instead
        self.assertLess(max(res["ground"]), 1)  # both feet on the ground at frame 0
        self.assertGreater(res["move"], 12)  # the stone visibly moves up the slope within 0.25 s (Codex FIX on PR #72) …
        self.assertGreater(res["roll"], 5)  # … and rolls (degrees)
        self.assertGreater(res["hip"], 6)  # the hero drives forward with it
        self.assertEqual(res["END"], v["race"]["seconds"])
        self.assertGreater(res["smin"], 0.45)  # the speed map never freezes …
        self.assertLess(res["smax"], 2.4)  # … or races
        self.assertLess(res["back"], 1e-3)  # outT inverts sceneT
        self.assertGreaterEqual(res["sep"], 40)  # every team member stays behind the rolling stone
        self.assertTrue(all(a > 0.9 for a in res["tags"]), res["tags"])  # each helper's label is up when Adam names them
        self.assertTrue(all(a > 0.9 for a in res["vis"]), res["vis"])  # and the helper is on screen

    def test_held_stories_cannot_select_a_retired_track(self):
        self.assertEqual(rs.STORY_TRACKS, ())
        self.assertFalse(set(rs.RETIRED_STORY_TRACKS) - set(rs.RETIRED_TRACKS))
        for story in rs.STORIES:  # even when asked for by name, with the full new pool, no story is built on an old track
            self.assertIsNone(rs.build_story(story, "20990101-04", [], rs.cached_tracks(), random.Random(1), set(), []))
            self.assertIsNone(gen.race_video([], "20990101-04", [story]))

    def test_check_command_passes_with_both_stories_held(self):
        # Codex FIX on PR #71 (Dec 12, 1:31 AM PKT): --check is a required preflight of daily-forever-render.yml, so the two
        # intentionally held stories (no eligible track) must count as held, not failed, while staying unbuildable.
        self.assertEqual(set(rs.STORIES_PAUSED), set(rs.STORIES))
        run = subprocess.run([sys.executable, str(ROOT / "scripts/auto-generate-daily.py"), "--check"], cwd=ROOT,
                             capture_output=True, text=True, timeout=600)
        self.assertEqual(run.returncode, 0, run.stdout[-2000:] + run.stderr[-2000:])
        self.assertIn("held stories (no build, as intended): underdog-comeback, rising-flood-chamber", run.stdout)
        self.assertNotIn("✗", run.stdout)
        for story in rs.STORIES:  # still no build on any track, retired ones included
            self.assertIsNone(rs.build_story(story, "20990101-04", [], [*rs.cached_tracks(), *rs.RETIRED_STORY_TRACKS],
                                             random.Random(2), set(), []))
            self.assertIsNone(gen.race_video([], "20990101-04", [story]))

    def test_check_still_fails_an_active_story_that_cannot_build(self):
        # only the held stories are exempt: an unexpected None on an active story stays a real failure
        with mock.patch.object(gen.race_studio, "STORIES_PAUSED", ()), contextlib.redirect_stdout(io.StringIO()) as out:
            self.assertEqual(gen.cmd_check_race(samples=1), 1)
        self.assertIn("✗ story underdog-comeback: does not pass the gate", out.getvalue())
        # and a held story that somehow builds is a failure too
        fake = ({"audio": "race-track-5.mp3"}, {}, {})
        real = gen.race_video
        with mock.patch.object(gen, "race_video", lambda h, s, lays=None, **k: fake if lays and lays[0] in rs.STORIES else real(h, s, lays, **k)), \
                contextlib.redirect_stdout(io.StringIO()) as out:
            self.assertEqual(gen.cmd_check_race(samples=1), 1)
        self.assertIn("✗ held story underdog-comeback: built a video (race-track-5.mp3)", out.getvalue())


class HeaderSwitchTests(unittest.TestCase):
    """Codex QA of PR #37 / #39 (Dec 9 2026): at ~18.78 s the old winner line and the new question were both readable in the
    header band. The header now fades out completely over the 4 ticks BEFORE the prompt pops in; the prompt keeps its time."""

    def test_the_header_is_gone_when_the_prompt_appears(self):
        studio, fx = read(f"{RACE_DIR}/RaceStudio.tsx"), read(f"{RACE_DIR}/fx.tsx")
        self.assertIn("const hide = clamp((f - (promptAt - HEADER_OUT)) / HEADER_OUT);", studio)
        self.assertEqual(studio.count("hide={hide}"), 2)  # the header and the scoreboard
        self.assertNotIn("hide={clamp((f - promptAt) / 4)}", studio)
        self.assertIn("<EndPrompt text={r.end_prompt} at={promptAt} />", studio)
        self.assertIn("if (f < at) return null;", fx[fx.index("export const EndPrompt"):])  # nothing of the prompt before promptAt
        res = run_bundled(f"""
import {{ HEADER_OUT }} from "{(ROOT / RACE_DIR / 'RaceStudio.tsx').as_posix()}";
import {{ clamp }} from "{(ROOT / RACE_DIR / 'spec.ts').as_posix()}";
const promptAt = 561, hide = (f: number) => clamp((f - (promptAt - HEADER_OUT)) / HEADER_OUT);
console.log(JSON.stringify({{ before: hide(promptAt - HEADER_OUT), mid: hide(promptAt - HEADER_OUT / 2), at: hide(promptAt), out: HEADER_OUT }}));
""")
        self.assertEqual(res["before"], 0)
        self.assertEqual(res["mid"], 0.5)
        self.assertEqual(res["at"], 1)  # fully faded on the prompt's first tick
        self.assertLessEqual(res["out"], 6)  # a quick fade, not a long dip


class VThreeUpgradeTests(unittest.TestCase):
    """v3 upgrade (user, 2026-12-07): rotation, the-mine + build-with-haters, the 4 smart-vs-hard scenarios, the late win,
    the 0.4 s celebration + 0.6 s overlay, question titles, the slowed-phonk pool on every active layout."""

    def _sim(self, n):
        sim, t0 = [], dt.datetime(2099, 3, 1, tzinfo=dt.timezone.utc)
        for k in range(n):
            video, res, entry = gen.race_video(sim, rs.slot_key(t0 + dt.timedelta(hours=rs.SLOT_HOURS * k)), tracks=rs.MUSIC_TRACKS)
            self.assertTrue(gen.passed(res), res)
            sim.append(entry)
        return sim

    def test_rotation_pauses_barbell_and_pullup(self):
        self.assertEqual(set(rs.ACTIVE), {"smart-vs-hard", "rope-climb-race", "mountain-climb-race", "escape-chase", "the-mine", "build-with-haters"})
        self.assertEqual(set(rs.PAUSED), {"barbell-elimination", "pullup-bar-endurance"})

    def test_escape_is_held_only_in_its_affected_slot(self):
        # Gemini (Dec 9 2026, 11:37 AM PKT): the escape-chase pause is confined strictly to the affected slot
        self.assertEqual(rs.SLOT_HOLDS, {"escape-chase": ("20261209-12",)})
        races = [{"layout": l} for l in ("rope-climb-race", "mountain-climb-race", "the-mine", "smart-vs-hard", "build-with-haters")]
        self.assertEqual(rs.layout_order(races)[0], "escape-chase")  # unheld it would be next
        self.assertEqual(rs.layout_order(races, "20261209-16")[0], "escape-chase")  # any other slot: unchanged
        held = rs.layout_order(races, "20261209-12")
        self.assertNotEqual(held[0], "escape-chase")
        self.assertIn(held.index("escape-chase"), range(len(held) - 3, len(held)))  # with the paused fallbacks
        self.assertIn("race_studio.layout_order(races, slot)", read("scripts/auto-generate-daily.py"))
        sim = self._sim(60)
        lays = [h["layout"] for h in sim]
        self.assertEqual(set(lays) - set(rs.STORIES), set(rs.ACTIVE))  # never a paused layout while an active one can be cast
        self.assertTrue(all(a != b for a, b in zip(lays, lays[1:])))
        self.assertTrue(0.18 <= lays.count(rs.LEVER) / len(lays) <= 0.27, lays.count(rs.LEVER))
        tasks = [h["key"].split("|")[1].split("-")[0] for h in sim if h["layout"] == rs.LEVER]
        for a in range(len(tasks) - 3):  # the 4 scenarios rotate: all 4 before any repeats
            self.assertEqual(len(set(tasks[a:a + 4])), 4, tasks)
        self.assertTrue(all(h["music"].startswith("phonk-heavy-") and h["music"] not in rs.RETIRED_TRACKS for h in sim))  # the heavy pool on every layout

    def test_smart_vs_hard_has_four_believable_scenarios_and_no_sail(self):
        self.assertEqual(set(rs.LEVER_TASKS), {"axe", "wheel", "bridge", "rollers"})
        self.assertEqual(set(rs.LEVER_KG), {"wheel", "rollers"})
        src = read(f"{RACE_DIR}/Leverage.tsx")
        self.assertNotIn("sail", src.lower())
        self.assertIn('export type Task = "axe" | "wheel" | "bridge" | "rollers";', read(f"{RACE_DIR}/spec.ts"))
        for part in ("pusher(", "35", "WinBurst"):  # HARD leans ~35° with both hands on the face; the burst sits on SMART
            self.assertIn(part, src)

    def test_late_win_celebration_and_short_overlay(self):
        for layout in rs.ACTIVE:
            for k in range(6):
                r = sample(layout, k)[0]["race"]
                self.assertTrue(18.0 <= r["seconds"] <= 22.0, (layout, r["seconds"]))
                self.assertTrue(abs(r["finish"] - rs.FINISH) <= 0.25, (layout, r["finish"]))  # the decisive win ~1.5 s later than v2
                self.assertAlmostEqual(r["prompt_at"] - r["finish"], rs.CELEBRATE, places=2)  # 0.4 s celebration pose
                self.assertAlmostEqual(r["seconds"] - r["prompt_at"], rs.PROMPT_HOLD, places=2)  # 0.6 s stamp + prompt overlay
                self.assertTrue(r.get("stamp") and 2 <= len(r["stamp"].split()) <= 3, r.get("stamp"))
                first = min(t for x in r["racers"] for t in (x.get("out"), x.get("slip")) if t is not None)
                first = min(first, r.get("tool_at", 99))
                self.assertTrue(3.0 <= first <= 5.0, (layout, first))  # the 0:03–0:05 twist

    def test_the_mine(self):
        for k in range(8):
            video, res, _ = sample(rs.MINE, k)
            r = video["race"]
            roles = {x["role"]: x for x in r["racers"]}
            self.assertEqual(set(roles), {"surge", "breaker", "quitter", "comeback"})
            self.assertTrue(roles["comeback"].get("winner") and "slip" in roles["comeback"])  # cracks the pick, repairs it
            self.assertTrue(rs.DECISIVE[0] <= r["finish"] - roles["quitter"]["out"] <= rs.DECISIVE[1])  # quits one hit short, late
            self.assertIn(r["ore"], rs.ORES)
            self.assertEqual(r.get("twist"), "underdog")
        src = read(f"{RACE_DIR}/Mine.tsx")
        for part in ("XS = lanes(4, 195)", "ORE_RGB", "const PickAxe", "REPAIR", "0.87 * Math.pow", "WinBurst", "world: () => WORLD"):
            self.assertIn(part, src)
        self.assertIn('"the-mine": mine', read(f"{RACE_DIR}/RaceStudio.tsx"))

    def test_build_with_haters(self):
        for k in range(8):
            video, res, _ = sample(rs.HATERS, k)
            r = video["race"]
            self.assertEqual(sorted(x["role"] for x in r["racers"]), ["builder", "hater", "hater", "hater"])
            self.assertTrue(r["racers"][-1].get("winner") and "slip" in r["racers"][-1])  # knocked down once, gets back up
            self.assertTrue(all(x.get("bubbles") for x in r["racers"][:3]))  # every hater jeers
        src = read(f"{RACE_DIR}/Haters.tsx")
        for part in ("const Brick", "throws", "lays", "STEP ${", "strokeDasharray", "WinBurst", "world: () => WORLD"):
            self.assertIn(part, src)
        self.assertIn('"build-with-haters": haters', read(f"{RACE_DIR}/RaceStudio.tsx"))

    def test_question_titles_and_mystery_on_rope_and_mountain(self):
        for layout in rs.ACTIVE:
            for k in range(6):
                video, _, _ = sample(layout, k)
                title = video["upload_meta"]["title"]
                self.assertNotIn("Summit Race", title)
                if layout in ("rope-climb-race", "mountain-climb-race"):
                    self.assertTrue("???" in title or title.split(" #")[0].endswith("?"), title)
                    self.assertTrue(any(x.get("mystery") and x.get("winner") for x in video["race"]["racers"]))

    def test_safe_zone_geometry(self):
        z = node("zones.ts", "return { A: m.ZONE.A, B: m.ZONE.B, HUD: m.HUD, COL: m.COL, above: m.PILL.above };")
        self.assertEqual((z["HUD"]["top"], z["HUD"]["bottom"], z["B"]["top"]), (220, 360, 430))
        self.assertEqual((z["COL"]["left"], z["COL"]["right"], z["above"]), (100, 880, 75))
        self.assertIn("aboveHud", read(f"{RACE_DIR}/fx.tsx"))


class ExperimentAPackTests(unittest.TestCase):
    """Experiment A (Gemini [SCRIPT APPROVED FOR CLAUDE CODE], daily brief Dec 8 2026): the next build-with-haters videos run the
    3 approved title / script variants in order on the unchanged v3 layout, each once, each through every gate."""

    def test_the_three_variants_air_in_order_on_the_unchanged_layout(self):
        spec = importlib.util.spec_from_file_location("agd", ROOT / "scripts" / "auto-generate-daily.py")
        agd = importlib.util.module_from_spec(spec); spec.loader.exec_module(agd)
        hist, seen = [], []
        for k in range(36):
            v, res, e = agd.race_video(hist, f"209901{k // 6 + 1:02d}-{k % 6 * 4:02d}")
            self.assertTrue(agd.passed(res), res)
            if v.get("race", {}).get("script"):  # story slots carry no race spec
                seen.append(v)
            hist.append(e)
        self.assertEqual([v["race"]["script"] for v in seen], [p["key"] for p in rs.HATERS_PACK])
        for v, pk in zip(seen, rs.HATERS_PACK):
            r = v["race"]
            self.assertEqual(r["layout"], "build-with-haters")
            self.assertEqual(v["upload_meta"]["title"], pk["title"] + " #shorts")
            self.assertLess(len(v["upload_meta"]["title"]), 65)
            self.assertEqual((r["header"], r["end_prompt"], v["pinned_comment"]), (pk["bet"], pk["end_prompt"], pk["pin"]))
            self.assertEqual([x["name"] for x in r["racers"]], pk["cast"])
            self.assertEqual([x.get("out", x.get("slip")) for x in r["racers"]], [4.2, 9.0, 16.6, 13.4])  # the v3 beats, exactly
            self.assertEqual(r["finish"], 18.3)
            self.assertAlmostEqual(r["seconds"], 19.3)
            self.assertEqual([b for x in r["racers"][:3] for b in [(x["bubbles"][0]["at"], x["bubbles"][0]["text"])]], [tuple(b) for b in pk["bubbles"]])
            self.assertEqual([r["racers"][i]["callout"] for i in (0, 1, 3, 2)], pk["callouts"])

    def test_a_blocked_variant_falls_back_to_a_normal_cast_never_a_later_one(self):
        # Codex QA of PR #38 (bf14dde): when the next unused variant is blocked, the slot gets a normal cast
        first, second = rs.HATERS_PACK[0], rs.HATERS_PACK[1]
        self.assertIs(rs.pack_next([]), first)
        got = rs.build_race(rs.HATERS, random.Random(7), [first["cast"][3]], set(), (), rs.pack_next([]))  # winner on cooldown
        spec, names = got[0], got[1]
        self.assertNotIn("script", spec)
        self.assertNotIn("PACK", names)
        self.assertNotEqual([x["name"] for x in spec["racers"]], second["cast"])
        self.assertIs(rs.pack_next([]), first)  # still next: nothing was consumed

    def test_consumption_is_read_from_full_history_in_every_mode(self):
        old = [{"format": "race", "key": f"x:{k}"} for k in range(rs.REPEAT_WINDOW + 5)]
        aired = [{"format": "race", "layout": rs.HATERS, "key": rs.cast_key(rs.HATERS, rs.HATERS_PACK[0]["cast"]), "script": rs.HATERS_PACK[0]["key"]}]
        self.assertIs(rs.pack_next(aired + old), rs.HATERS_PACK[1])  # aired long ago, outside the rotate window: still used
        no_tag = [{"format": "race", "key": rs.cast_key(rs.HATERS, p["cast"])} for p in rs.HATERS_PACK[:2]]
        self.assertIs(rs.pack_next(no_tag), rs.HATERS_PACK[2])  # matched by its exact cast too
        self.assertIsNone(rs.pack_next(aired + no_tag + [{"script": rs.HATERS_PACK[2]["key"]}]))
        for mode in rs.VARIETY_MODES:  # reuse ignores every used cast, but never re-picks a pack variant
            got = rs.build_race(rs.HATERS, random.Random(3), [], rs.variety_casts(aired + old, mode), (), rs.pack_next(aired + no_tag + [{"script": rs.HATERS_PACK[2]["key"]}]))
            self.assertNotIn("script", got[0], mode)

    def test_the_scripted_winner_keeps_its_cooldown_even_in_reuse(self):
        # Codex QA of 08370b2: forced through the generator's reuse path with haters-focus pending and FOCUS in the last 7
        spec = importlib.util.spec_from_file_location("agd", ROOT / "scripts" / "auto-generate-daily.py")
        agd = importlib.util.module_from_spec(spec); spec.loader.exec_module(agd)
        first = rs.HATERS_PACK[0]
        hist = [{"format": "race", "layout": "rope-climb-race", "key": f"rope-climb-race:x{k}", "winner": first["cast"][3] if k == 5 else f"W{k}"} for k in range(6)]
        with mock.patch.object(rs, "VARIETY_MODES", ("reuse",)):
            v, res, e = agd.race_video(hist, "20990101-00", [rs.HATERS])
        self.assertEqual(e["layout"], rs.HATERS)
        self.assertNotIn("script", e)
        self.assertNotEqual(e["winner"], first["cast"][3])
        self.assertIsNone(rs.pack_next(hist, [first["cast"][3]]))
        self.assertIs(rs.pack_next(hist + [e]), first)  # Focus stays next

    def test_live_history_airs_each_variant_once_in_order(self):
        live = json.loads((ROOT / "history" / "used-topics.json").read_text(encoding="utf-8"))
        hist = live if isinstance(live, list) else live.get("used", live.get("history", []))
        spec = importlib.util.spec_from_file_location("agd", ROOT / "scripts" / "auto-generate-daily.py")
        agd = importlib.util.module_from_spec(spec); spec.loader.exec_module(agd)
        hist, aired = list(hist), []
        for k in range(48):
            v, res, e = agd.race_video(hist, f"209901{k // 6 + 1:02d}-{k % 6 * 4:02d}")
            self.assertTrue(agd.passed(res), res)
            if e.get("script"):
                aired.append(e["script"])
            hist.append(e)
        self.assertEqual(aired, [p["key"] for p in rs.HATERS_PACK])


class StoryRotationTests(unittest.TestCase):
    """Codex's story scenes (PR #27 + #29 variants) rotate with a fresh cast + variant every time, spaced by STORY_GAP."""

    def _agd(self):
        spec = importlib.util.spec_from_file_location("agd", ROOT / "scripts" / "auto-generate-daily.py")
        agd = importlib.util.module_from_spec(spec); spec.loader.exec_module(agd)
        return agd

    def test_held_stories_never_take_a_slot(self):
        # Gemini Studio decision (daily brief, Dec 8 2026): underdog-comeback + rising-flood-chamber are HELD
        self.assertEqual(set(rs.STORIES_PAUSED), {"underdog-comeback", "rising-flood-chamber"})
        self.assertEqual(rs.stories_due([]), [])
        agd, hist = self._agd(), []
        for k in range(36):
            v, res, e = agd.race_video(hist, f"209901{k // 6 + 1:02d}-{k % 6 * 4:02d}")
            self.assertTrue(agd.passed(res))
            self.assertNotIn(e["layout"], rs.STORIES_PAUSED, e["slot"])
            hist.append(e)
        # with race-track-5/6 retired (owner Dec 11), a held story can no longer be built even on request: fail closed
        self.assertIsNone(agd.race_video([], "20990101-00", ["underdog-comeback"]))

    def test_variants_rotate_and_never_repeat(self):
        agd = self._agd()
        held = mock.patch.object(rs, "STORIES_PAUSED", ())  # the rotation logic itself, as if no story were held
        held.start(); self.addCleanup(held.stop)
        pool = mock.patch.object(rs, "STORY_TRACKS", ("phonk-heavy-1.mp3", "phonk-heavy-2.mp3"))  # …and a story track were eligible
        pool.start(); self.addCleanup(pool.stop)
        hist, seen = [], []
        for k in range(36):
            v, res, e = agd.race_video(hist, f"209901{k // 6 + 1:02d}-{k % 6 * 4:02d}")
            self.assertTrue(agd.passed(res))
            if e["layout"] in rs.STORIES:
                self.assertEqual([a["role"] for a in v["story"]["cast"]],
                                 ["hero", "mockerA", "mockerB"] if e["layout"] == "underdog-comeback" else ["panic", "rage", "doubt", "calm"])
                self.assertIn(v["story"]["music"], rs.STORY_TRACKS)
                self.assertEqual(v["upload_meta"]["tags"], rs.RACE_TAGS)
            hist.append(e); seen.append(e)
        idx = [i for i, e in enumerate(seen) if e["layout"] in rs.STORIES]
        self.assertEqual({seen[i]["layout"] for i in idx}, set(rs.STORIES))
        self.assertTrue(all(b - a > rs.STORY_GAP for a, b in zip(idx, idx[1:])))
        keys = [e["key"] for e in seen]
        self.assertEqual(len(keys), len(set(keys)))


def run_bundled(source):
    """Bundles a TS/TSX snippet (esbuild, from node_modules) and runs it with Node; returns the JSON it prints last. For
    layout code with JSX (e.g. Rope.tsx), which Node's type stripping can't load."""
    with tempfile.TemporaryDirectory() as d:
        entry, out = Path(d) / "entry.tsx", Path(d) / "entry.cjs"
        entry.write_text(source, encoding="utf-8")
        build = ("require(process.argv[1]).buildSync({ entryPoints: [process.argv[2]], outfile: process.argv[3], bundle: true,"
                 " platform: 'node', format: 'cjs', jsx: 'automatic', logLevel: 'error' });")
        b = subprocess.run(["node", "-e", build, str(ROOT / "node_modules" / "esbuild"), str(entry), str(out)], capture_output=True, text=True)
        assert b.returncode == 0, b.stderr
        # the bundle also loads the studio's web fonts, which Node can't fetch: ignore that async rejection
        r = subprocess.run(["node", "-e", "process.on('unhandledRejection', () => {}); require(process.argv[1]);", str(out)], capture_output=True, text=True)
        assert r.returncode == 0, r.stderr
        return json.loads(r.stdout.strip().splitlines()[-1])


class RopeHudContinuityTests(unittest.TestCase):
    """Codex QA of PR #35 at 42d814b (2026-12-08), same fixture: TOO SLOW vanished on single 60 fps frames (0.65 / 0.73 / 0.82 /
    1.42–1.58 s, QUICK FIX's at 3.40 s), SPEED's pill blinked at 1.42–1.60 s, the ??? entered clipped with its counter at
    5.52–5.87 s, and SPEED's resting leg showed behind SPEED FALLS at 5.57–5.65 s. Re-test of b31abe3: the ??? still leaked
    7–18 px past x 880 at 5.75–5.77 s, and QUICK FIX's pill came back faint for 3 frames at 9.17–9.20 s."""

    @classmethod
    def setUpClass(cls):
        video = gen.race_video([], "20990102-04", ["rope-climb-race"], extra=0)[0]
        assert video["id"] == "rope-speed-quick-fix-adrenaline-20990102-04", video["id"]
        cls.race = video["race"]
        rope, spec_ts, fx = (ROOT / RACE_DIR / "Rope.tsx").as_posix(), (ROOT / RACE_DIR / "spec.ts").as_posix(), (ROOT / RACE_DIR / "fx.tsx").as_posix()
        cls.res = run_bundled(f"""
import {{ rope, ropeShape, hudAt, hudLine, bubblePlan, besideOf, calloutK }} from "{rope}";
import {{ cameraAt, fr }} from "{spec_ts}";
import {{ bubbleAt }} from "{fx}";
const r = {json.dumps(video["race"])};
const W = rope.world!(r), frames: any[] = [];
const plans = r.racers.map((x: any, i: number) => (x.bubbles ?? []).map((_: any, k: number) => bubblePlan(r, i, k)));
const L = hudLine(r);
for (let n = 0; n <= Math.round(r.seconds * 60); n++) {{
  const f = n / 2, c = cameraAt(r, f, (i, t) => rope.pos(r, i, t), (t) => rope.wide(r, t), W), cam = {{ ...c, sx: 0, sy: 0 }};
  const h = hudAt(r, f, cam), S = (x: number) => (x - cam.x) * cam.z + 540, SY = (y: number) => (y - cam.y) * cam.z + 850;
  const racers = r.racers.map((x: any, i: number) => {{
    const p = h.pills[i], nn = Math.min(n, L.pill.length - 1), pill = L.pill[nn][i], vis = L.vis[nn][i];  // exactly what renders
    const sh = ropeShape(r, i, f), xs: number[] = [sh.head.c[0] - sh.head.r, sh.head.c[0] + sh.head.r], ys: number[] = [sh.head.c[1] + sh.head.r];
    for (const [a, b, w] of sh.segs) xs.push(a[0] - w, b[0] - w, a[0] + w, b[0] + w), ys.push(a[1] + w, b[1] + w);
    // every bubble drawn on this frame (its plan's continuous hold): the screen gap to the nearest other drawn pill
    const bub = (x.bubbles ?? []).map((bb: any, k: number) => {{
      const sp = plans[i][k], a = fr(bb.at);
      if (!sp || f < a || f > a + sp.hold + 8) return null;
      const B = bubbleAt(cam, p.x, h.top[i] - 4 + sp.dy, bb.text, sp.side, sp.beside ? besideOf(h, i, sp.side) : undefined);
      let gap = Infinity;
      for (const o of h.shown) gap = Math.min(gap, Math.max(o.x - (B.x + B.w), B.x - (o.x + o.w), o.y - (B.y + B.h), B.y - (o.y + o.h)) * cam.z);
      return [k, gap];
    }}).filter(Boolean);
    return {{ pill, vis, fit: h.fit[i], sl: S(Math.min(...xs)), sr: S(Math.max(...xs)), sb: SY(Math.max(...ys)), bub }};
  }});
  frames.push({{ t: n / 60, cap: calloutK(r, f), racers }});
}}
console.log(JSON.stringify({{ plans, frames }}));
""")

    def test_every_taunt_gets_one_clear_continuous_hold(self):
        plans, frames = self.res["plans"], self.res["frames"]
        speed, quick = plans[0][0], plans[1][0]
        self.assertIsNotNone(speed)  # SPEED's TOO SLOW (0.4 s) is kept, beside its pill — not dropped
        self.assertIsNotNone(quick)  # QUICK FIX's TOO SLOW (2.3 s)
        for i, x in enumerate(self.race["racers"]):
            for k, bb in enumerate(x.get("bubbles", [])):
                sp = plans[i][k]
                if sp is None:
                    continue
                self.assertGreaterEqual(sp["hold"], 22, (x["name"], bb))
                a = math.floor(bb["at"] * 30 + 0.5) / 30  # fr(): the bubble pops on the rounded tick
                b = a + (sp["hold"] + 8) / 30
                on = [fr for fr in frames if a - 1e-6 <= fr["t"] <= b - 1 / 60]
                self.assertGreater(len(on), 40)
                for fr in on:
                    got = [g for kk, g in fr["racers"][i]["bub"] if kk == k]
                    self.assertTrue(got, (x["name"], fr["t"]))  # drawn on EVERY frame of the hold: no single-frame drop-out
                    self.assertGreaterEqual(got[0], 14 - 0.5, (x["name"], fr["t"], got[0]))  # >= 14 px from every drawn pill

    def test_no_pill_blinks(self):
        frames = self.res["frames"]
        for i, x in enumerate(self.race["racers"]):
            s = [f["racers"][i]["pill"] for f in frames]
            for n in range(1, len(s) - 1):
                self.assertLessEqual(s[n] - s[n - 1], 0.2, (x["name"], frames[n]["t"]))  # never pops back in on one frame
                if s[n] < s[n - 1] - 0.02:  # once a pill starts to fade it does not come back, even faintly, within 0.4 s
                    back = [m for m in range(n + 1, min(len(s), n + 24)) if s[m] > s[n] + 0.02]
                    self.assertFalse(back, (x["name"], frames[n]["t"], s[n - 1], s[n], [frames[m]["t"] for m in back[:3]]))
        # QUICK FIX at 9.10–10.40 (the second fall): one uninterrupted fade out, no ghost return
        qf = [f["racers"][1]["pill"] for f in frames if 9.10 <= f["t"] <= 10.40]
        top = qf.index(min(qf))
        self.assertTrue(all(a >= b for a, b in zip(qf, qf[1:top + 1])), qf[:top + 1])
        for f in frames:
            if 1.0 <= f["t"] <= 1.7:  # the opening tease push-in on SPEED: its pill stays fully on
                self.assertEqual(f["racers"][0]["pill"], 1, f["t"])

    def test_a_counter_shows_only_while_its_racer_fits_the_column(self):
        mystery = next(i for i, x in enumerate(self.race["racers"]) if x.get("mystery"))
        for f in self.res["frames"]:
            for i, q in enumerate(f["racers"]):
                if q["pill"] > 0.01:
                    self.assertTrue(q["sl"] >= 100 - 28 and q["sr"] <= 880 + 28, (f["t"], i, q))
            q = f["racers"][mystery]
            if 5.30 <= f["t"] <= 5.90:
                if q["vis"] > 0.001:  # the reveal: no drawn part of the ??? past x 880 (or before x 100)
                    self.assertTrue(q["sl"] >= 100 and q["sr"] <= 880, (f["t"], q))
                self.assertAlmostEqual(q["pill"], q["vis"], places=6, msg=f["t"])  # body, pill and leader fade in together
        # frame 0: every racer and counter on screen
        self.assertTrue(all(q["pill"] == 1 and q["fit"] == 1 for q in self.res["frames"][0]["racers"]))

    def test_the_mystery_racer_never_shows_past_the_safe_column(self):
        # Codex QA of 895140f (owner exception for that head only): in the wide shot the ??? reached x 887–895 (15.30–17.40 s)
        # and sat on the border at frame 0. The ropes are now 188 px apart, 12 px left of centre, and the ??? is drawn only
        # while its whole silhouette is inside x 100–880 (fading over 6 ticks into and out of every such stretch).
        mystery = next(i for i, x in enumerate(self.race["racers"]) if x.get("mystery"))
        for f in self.res["frames"]:
            q = f["racers"][mystery]
            if q["vis"] > 0:
                self.assertTrue(q["sl"] >= 100 and q["sr"] <= 880, (f["t"], q))
            if f["t"] <= 0.5 or 15.15 <= f["t"] <= 17.45:  # the wide shots Codex measured: full on, with 8 px for the highlight
                self.assertEqual(q["vis"], 1, f["t"])
                for i, r in enumerate(f["racers"]):
                    if not self.race["racers"][i].get("out") or f["t"] < self.race["racers"][i]["out"]:
                        self.assertTrue(r["sl"] >= 108 and r["sr"] <= 872, (f["t"], i, r["sl"], r["sr"]))

    def test_no_climber_is_drawn_past_the_safe_column(self):
        # Codex QA of PR #37 (rope-intensity-rush-quick-fix-20261209-12): INTENSITY's supporting silhouette was cut by the left
        # screen edge at 4.0 s in the push to QUICK FIX. Every climber, not just the ???, is now drawn (body, pill and leader)
        # only while its whole silhouette is inside x 100–880, and the racer a push-in is on stays fully drawn through its fall.
        for f in self.res["frames"]:
            for i, q in enumerate(f["racers"]):
                if q["vis"] > 0.001:
                    self.assertTrue(q["sl"] >= 100 and q["sr"] <= 880, (f["t"], i, q["sl"], q["sr"], q["vis"]))
        for i, x in enumerate(self.race["racers"]):
            at = x.get("out", x.get("slip"))
            if at is None:
                continue
            for f in self.res["frames"]:
                if at - 0.3 <= f["t"] <= at + 0.5:  # the fall itself, on screen in full
                    self.assertEqual(f["racers"][i]["vis"], 1, (x["name"], f["t"]))

    def test_the_callout_band_is_masked_off_a_fallen_racer_until_the_caption_clears(self):
        rope = read(f"{RACE_DIR}/Rope.tsx")
        self.assertIn('mask={out && capK > 0 ? "url(#rcCap)" : undefined}', rope)
        for x in self.race["racers"]:
            at = x.get("out", x.get("slip"))
            if at is None or not x.get("callout"):
                continue
            for f in self.res["frames"]:
                if at + 2 / 30 <= f["t"] <= at + (2 + 40) / 30:  # the callout's 34-tick hold + 6-tick fade
                    self.assertEqual(f["cap"], 1, (x["name"], f["t"]))


class RopeFramingRegressionTests(unittest.TestCase):
    """Codex QA of PR #35 at 8d86821 (2026-12-08), fixture rope-speed-quick-fix-adrenaline-20990102-04: hard camera jumps,
    a TOO SLOW bubble on a counter, a clamped ??? label for an off-frame body, and SPEED's tumble crossing QUICK FIX."""

    @classmethod
    def setUpClass(cls):
        video = gen.race_video([], "20990102-04", ["rope-climb-race"], extra=0)[0]
        assert video["id"] == "rope-speed-quick-fix-adrenaline-20990102-04", video["id"]
        cls.race = video["race"]
        rope, spec_ts = (ROOT / RACE_DIR / "Rope.tsx").as_posix(), (ROOT / RACE_DIR / "spec.ts").as_posix()
        cls.res = run_bundled(f"""
import {{ rope, ropeShape }} from "{rope}";
import {{ cameraAt, cameraKeys }} from "{spec_ts}";
const r = {json.dumps(video["race"])};
const W = rope.world!(r), pos = (i: number, f: number) => rope.pos(r, i, f), wide = (f: number) => rope.wide(r, f);
const cams = [], keys = cameraKeys(r);
for (let k = 0; k <= Math.round(r.seconds * 60); k++) {{
  const f = k / 2, c = cameraAt(r, f, pos, wide, W);
  // a push-in hold: between two keys on the same racer
  let a = keys[0], b = keys[0];
  for (let q = 0; q < keys.length; q++) if (keys[q].f <= f) {{ a = keys[q]; b = keys[Math.min(keys.length - 1, q + 1)]; }}
  const hold = a.target !== "wide" && a.target === b.target ? a.target : -1;
  cams.push({{ t: k / 60, x: c.x, z: c.z, hold, P: r.racers.map((_: unknown, i: number) => {{ const p = pos(i, f); return [p.l, p.r]; }}),
    D: r.racers.map((_: unknown, i: number) => {{ const s = ropeShape(r, i, f); let l = s.head.c[0] - s.head.r, rr = s.head.c[0] + s.head.r;
      for (const [a, b, w] of s.segs) {{ l = Math.min(l, a[0] - w, b[0] - w); rr = Math.max(rr, a[0] + w, b[0] + w); }} return [l, rr]; }}) }});
}}
// the drawn silhouettes of SPEED (lane 0) and QUICK FIX (lane 1): the closest gap between their limb / head capsules
const seg = (p: number[], q: number[], a: number[], b: number[]) => {{
  let m = Infinity;
  for (let k = 0; k <= 20; k++) {{ const t = k / 20, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t, dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)); m = Math.min(m, Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy)); }}
  return m;
}};
const caps = (s: ReturnType<typeof ropeShape>) => [...s.segs.map(([p, q, w]) => [p, q, w] as [number[], number[], number]), [s.head.c, s.head.c, s.head.r] as [number[], number[], number]];
const gaps = [];
for (let s = 4.0; s <= 5.4 + 1e-9; s += 1 / 60) {{
  let g = Infinity;
  for (const [p, q, w] of caps(ropeShape(r, 0, s * 30))) for (const [a, b, v] of caps(ropeShape(r, 1, s * 30))) g = Math.min(g, Math.min(seg(p, q, a, b), seg(a, b, p, q)) - w - v);
  gaps.push([s, g]);
}}
console.log(JSON.stringify({{ cams, gaps }}));
""")

    def test_the_camera_never_jumps_between_60_fps_frames(self):
        # 0.80 / 2.80 / 3.27 / 5.03 / 5.08 / 5.87 s jumped ~130–410 px (a fixed scene point) and up to 0.52 zoom in one frame
        # a normal rope race keeps the eased camera (the cut camera is bound to the named candidate only)
        self.assertNotIn("cam", self.race)
        cams = self.res["cams"]
        for a, b in zip(cams, cams[1:]):
            sa, sb = 540 + (540 - a["x"]) * a["z"], 540 + (540 - b["x"]) * b["z"]
            self.assertLess(abs(sb - sa), 30, (b["t"], a, b))
            self.assertLess(abs(b["z"] - a["z"]), 0.03, (b["t"], a["z"], b["z"]))

    def test_every_frame_keeps_each_live_climber_in_the_column(self):
        # owner, Dec 10: one fixed 1× wide shot — on every 60 fps frame each climber still racing is drawn (limb / head
        # capsules, stroke widths included) inside x 100–880
        self.assertEqual({c["z"] for c in self.res["cams"]}, {1})
        for c in self.res["cams"]:
            for i, x in enumerate(self.race["racers"]):
                if "out" in x and c["t"] > x["out"]:
                    continue
                l, r = c["D"][i]
                self.assertTrue(540 + l - c["x"] >= 100 and 540 + r - c["x"] <= 880, (c["t"], i, l, r))

    def test_speeds_tumble_keeps_clear_of_quick_fix(self):
        # the drawn silhouettes (stroke + rim widths), not lane centres, on every 60 fps frame of 4.00–5.40 s
        for s, g in self.res["gaps"]:
            self.assertGreaterEqual(g, 12, (s, g))

    def test_bubbles_and_hud_follow_the_drawn_pills_and_the_real_body(self):
        rope, fx = read(f"{RACE_DIR}/Rope.tsx"), read(f"{RACE_DIR}/fx.tsx")
        self.assertIn("const sp = bubblePlan(r, i, k);", rope)  # one spot + one continuous hold per bubble, no per-frame check
        self.assertNotIn("!bubbleFree(cam, j.head[0]", rope)
        self.assertIn("pillBox(cam, pills[i].x, pills[i].headTop, lift[i], pills[i].w)", rope)  # after the column clamp
        self.assertIn("vis={line.pill[i]} tip={pills[i].tip}", rope)  # pill + leader: planned over time (hudLine), column fit included
        self.assertIn("const fade = aboveHud(cam, e.top) * line.vis[i];", rope)  # every climber itself: the same strict column fade
        self.assertIn("const inFrame = fit ?? bodyInFrame(cam, body ?? [x - BODY_HALF, x + BODY_HALF]);", fx)
        res = run_bundled(f"""
import {{ BUBBLE_SPOTS, bubbleFree, pillBox, bodyInFrame, colFit }} from "{(ROOT / RACE_DIR / 'fx.tsx').as_posix()}";
const cam = {{ x: 540, y: 850, z: 1, sx: 0, sy: 0 }};
const pill = pillBox(cam, 400, 700, 0, 160);
console.log(JSON.stringify({{ pill, onIt: bubbleFree(cam, 400, pill.y + 60, "TOO SLOW", 1, [pill]), above: bubbleFree(cam, 400, pill.y - 30, "TOO SLOW", 1, [pill]),
  beside: bubbleFree(cam, 400, pill.y + 76, "TOO SLOW", 1, [pill], 14, pill.x + pill.w),
  off: bodyInFrame(cam, [1090, 1300]), on: bodyInFrame(cam, [300, 500]), spots: BUBBLE_SPOTS(1).length,
  fit: [colFit(cam, 200, 880), colFit(cam, 200, 900), colFit(cam, 200, 960), colFit(cam, 60, 400)] }}));
""")
        self.assertFalse(res["onIt"])
        self.assertTrue(res["above"])
        self.assertTrue(res["beside"])  # level with the pill, 18 px out from its edge
        self.assertEqual(res["off"], 0)
        self.assertEqual(res["on"], 1)
        self.assertGreater(res["pill"]["w"], 160)  # grown for the milestone pop
        self.assertGreater(res["spots"], 20)
        self.assertEqual(res["fit"][0], 1)
        self.assertLess(res["fit"][1], 1)
        self.assertEqual(res["fit"][2], 0)
        self.assertEqual(res["fit"][3], 0)

    def test_no_rope_race_camera_jumps_on_any_fall_or_slip(self):
        # the same continuity on other casts: a left-lane fall / slip used to fling limbs past the world edge, and the camera
        # zoomed ~0.4–0.8 in one frame to follow (flung limbs now face the middle of the wall and turn the short way round)
        races = [sample("rope-climb-race", k)[0]["race"] for k in range(4)]
        worst = run_bundled(f"""
import {{ rope }} from "{(ROOT / RACE_DIR / 'Rope.tsx').as_posix()}";
import {{ cameraAt }} from "{(ROOT / RACE_DIR / 'spec.ts').as_posix()}";
console.log(JSON.stringify({json.dumps(races)}.map((r) => {{
  let shift = 0, dz = 0, prev = null;
  for (let k = 0; k <= Math.round(r.seconds * 60); k++) {{
    const c = cameraAt(r, k / 2, (i, f) => rope.pos(r, i, f), (f) => rope.wide(r, f), rope.world!(r));
    if (prev) {{ shift = Math.max(shift, Math.abs((540 - c.x) * c.z - (540 - prev.x) * prev.z)); dz = Math.max(dz, Math.abs(c.z - prev.z)); }}
    prev = c;
  }}
  return [shift, dz];
}})));
""")
        for k, (shift, dz) in enumerate(worst):
            self.assertLess(shift, 30, (k, shift))
            self.assertLess(dz, 0.03, (k, dz))


class TimingGatesPinTests(unittest.TestCase):
    def test_fixture_pin_passes_and_camera_fixed(self):
        import json, pathlib
        root = pathlib.Path(__file__).resolve().parents[1]
        pins = json.loads((root / "config/slot-pins.json").read_text())
        v = json.loads((root / pins["20261209-16"]["fixture"]).read_text())
        self.assertEqual(v["race"]["layout"], "timing-gates")
        self.assertEqual(sum(1 for r in v["race"]["racers"] if r.get("winner")), 1)
        self.assertTrue(18 <= v["race"]["seconds"] <= 22)
        spec = (root / "src/templates/race/spec.ts").read_text()
        self.assertIn('"timing-gates": FIXED_WIDE', spec)


class TimingGatesGeometryTests(unittest.TestCase):
    """Codex QA of PR #47 (c788519): every 60 fps frame of the pinned fixture keeps each body inside its lane (x 116–875)
    and on the near side of its gate until the winner walks through; the hub reports the focal lane's own light; frame 0
    moves all three racers. Plus a negative case: a malformed fixture (no winner) is refused by the pin loader."""

    @classmethod
    def setUpClass(cls):
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        cls.fx = json.loads((ROOT / pins["20261209-16"]["fixture"]).read_text())
        D = (ROOT / RACE_DIR).as_posix()
        cls.res = run_bundled(f"""
import {{ gates, racer, bodyBox, gateBarL, LANES }} from "{D}/Gates.tsx";
import {{ focusAt, winnerIndex }} from "{D}/spec.ts";
const r: any = {json.dumps(cls.fx["race"])};
const bad: any[] = [], hub: any[] = [];
for (let n = 0; n <= Math.round(r.seconds * 60); n++) {{
  const f = n / 2, t = f / 30;
  r.racers.forEach((x: any, i: number) => {{
    const b = bodyBox(racer(r, i, f).pose), through = x.winner && t >= r.overtake;
    const hi = through ? LANES[i].r : gateBarL(i);
    if (b.l < LANES[i].l - 0.5 || b.r > hi + 0.5) bad.push([n / 60, i, Math.round(b.l), Math.round(b.r)]);
  }});
  hub.push([gates.board!(r, f).hub.value, focusAt(r, f).i]);
}}
const d0 = r.racers.map((_: any, i: number) => {{ const a = racer(r, i, 0).pose, b = racer(r, i, 15).pose; return Math.abs((a.torso ?? 0) - (b.torso ?? 0)) + Math.abs(a.x - b.x); }});
console.log(JSON.stringify({{ bad: bad.slice(0, 8), n: bad.length, hub0: hub[0], hub, d0 }}));
""")

    def test_bodies_stay_in_lane_and_behind_the_gate(self):
        self.assertEqual(self.res["n"], 0, self.res["bad"])

    def test_frame0_hub_matches_focal_lane_and_everyone_moves(self):
        self.assertEqual(self.res["hub0"][0], "GREEN")  # REACT (focus at frame 0) jumps on its own green light
        self.assertTrue(all(d > 4 for d in self.res["d0"]), self.res["d0"])

    def test_malformed_fixture_refused(self):
        import importlib.util
        spec = importlib.util.spec_from_file_location("agd", ROOT / "scripts/auto-generate-daily.py")
        agd = importlib.util.module_from_spec(spec); spec.loader.exec_module(agd)
        bad = json.loads(json.dumps(self.fx)); [x.pop("winner", None) for x in bad["race"]["racers"]]
        p = ROOT / "output" / "_bad-fixture.json"; p.parent.mkdir(exist_ok=True); p.write_text(json.dumps(bad))
        try:
            with self.assertRaises(Exception):
                agd.fixture_video({"fixture": "output/_bad-fixture.json"}, "20261209-16")
        finally:
            p.unlink()


class PuckTargetPinTests(unittest.TestCase):
    """Owner, Dec 9: the Puck Target Challenge fixture pinned to 1 AM PKT (20261209-20). Every 60 fps frame: each puck stays
    inside its own lane on the table; the scores follow the script (3–1–1 by 3 s, 3–4–2 at 10 s, 3–4–5 from 16.6 s); TOUCH
    alone wins; all three pucks move at frame 0; the camera is fixed."""

    @classmethod
    def setUpClass(cls):
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        cls.fx = json.loads((ROOT / pins["20261209-20"]["fixture"]).read_text())
        D = (ROOT / RACE_DIR).as_posix()
        cls.res = run_bundled(f"""
import {{ shotsOf, puckAt, scoreAt, leaderAt, puck, TABLE, PR }} from "{D}/Puck.tsx";
const LANE = [{{ l: 116, r: 355 }}, {{ l: 380, r: 619 }}, {{ l: 644, r: 875 }}];
const r: any = {json.dumps(cls.fx["race"])};
const bad: any[] = [];
for (let n = 0; n <= Math.round(r.seconds * 60); n++) {{
  const t = n / 60;
  for (let k = 0; k < 3; k++) for (const s of shotsOf(k)) {{
    const [x, y] = puckAt(s, Math.max(t, s.t0));
    if (x - PR < LANE[k].l || x + PR > LANE[k].r || y - PR < TABLE.top || y + PR > TABLE.bottom) bad.push([t, k, Math.round(x), Math.round(y)]);
  }}
}}
const sc = (t: number) => [0, 1, 2].map((k) => scoreAt(k, t)).join("-");
const moving0 = [0, 1, 2].map((k) => {{ const s = shotsOf(k)[0]; return Math.hypot(puckAt(s, 0)[0] - puckAt(s, 0.1)[0], puckAt(s, 0)[1] - puckAt(s, 0.1)[1]); }});
const hub = [0, 1.5, 1.7, 7.7, 16.7].map((t) => puck.board!(r, t * 30).hub.value);
console.log(JSON.stringify({{ hub, tie: leaderAt(0), bad: bad.slice(0, 5), n: bad.length, s3: sc(3), s10: sc(10), s17: sc(17), s19: sc(19.3), moving0 }}));
""")

    def test_pucks_stay_in_their_lane(self):
        self.assertEqual(self.res["n"], 0, self.res["bad"])

    def test_score_beats_and_winner(self):
        self.assertEqual((self.res["s3"], self.res["s10"], self.res["s17"], self.res["s19"]), ("3-1-1", "3-4-2", "3-4-5", "3-4-5"))
        self.assertEqual([x["name"] for x in self.fx["race"]["racers"] if x.get("winner")], ["TOUCH"])

    def test_hud_never_names_a_leader_on_a_tie(self):
        self.assertEqual(self.res["tie"], -1)
        self.assertEqual(self.res["hub"], ["TIED", "TIED", "POWER", "ANGLE", "TOUCH"])

    def test_frame0_motion_and_fixed_camera(self):
        self.assertTrue(all(m > 5 for m in self.res["moving0"]), self.res["moving0"])
        self.assertIn('"puck-target": FIXED_WIDE', (ROOT / "src/templates/race/spec.ts").read_text())


class StoneRollTests(unittest.TestCase):
    """Owner 1-to-1 reference rule (Dec 9): Overthinker vs Doer, Gemini-locked beats, Codex script. Two stacked lanes, one
    fixed wide shot. Every 60 fps frame: both stickmen stay inside their own lane and the x 100–880 column; the DOER's block
    only moves forward, wears from square to round by DAY 100 and stays in the column; the OVERTHINKER's identical block never
    moves, even with both hands on it; the marker hand stays on the stroke being drawn; the DAY counter only shows 1 / 32 /
    74 / 100 on the locked beats; motion from frame 0; no callout, stamp or extra racer."""

    @classmethod
    def setUpClass(cls):
        cls.fx = json.loads((ROOT / "config/fixtures/stone-doer-overthinker.json").read_text())
        D = (ROOT / RACE_DIR).as_posix()
        cls.res = run_bundled(f"""
import {{ _stoneTest as T, STROKES, strokePoint }} from "{D}/Stone.tsx";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig.tsx').as_posix()}";
const r: any = {json.dumps(cls.fx["race"])};
const bad: any[] = [], days = new Set<number>();
let back = 0, prevX = -1, maxGap = 0;
const pts = (p: any) => {{ const j = joints(p), s = j.s; return {{ j, all: [j.hip, j.sh, [j.head[0], j.head[1] - 24 * s], j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft] }}; }};
for (let n = 0; n <= Math.round(r.seconds * 60); n++) {{
  const t = n / 60; days.add(T.dayAt(t));
  for (const [who, pose, L] of [["DOER", T.doerPose(t), T.LANE.top], ["OVERTHINKER", T.otPose(t), T.LANE.bot]] as any) {{
    const {{ all }} = pts(pose);
    for (const q of all) if (q[0] < 100 || q[0] > 880 || q[1] < L.y0 + 60 || q[1] > L.G + 3) {{ bad.push([t.toFixed(3), who, q.map(Math.round)]); break; }}
  }}
  const x = T.stoneX(t);
  if (x - T.HALF < 100 || x + T.HALF > 880) bad.push([t, "stone", x]);
  if (prevX >= 0 && x < prevX - 0.01) back++;
  prevX = x;
  if (t < 12.95) {{ const h = joints(T.otPose(t)).aF.h, m = T.markerAt(t); maxGap = Math.max(maxGap, Math.hypot(h[0] - m[0], h[1] - m[1])); }}
}}
// Codex QA PR #51: the DOER block's lowest painted point sits on the floor line on every frame and its trailing edge rises
// on a forward tip; both solved palms reach their contacts on the painted back face during every loaded push frame
const segd = (p: number[], a: number[], b: number[]) => {{ const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
  const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)); return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); }};
let floorErr = 0, palmGap = 0, palmOff = 0, rearMin = 1e9, markGap = 0;
for (let n = 0; n <= Math.round(16.2 * 60); n++) {{
  const t = n / 60, o = T.stoneOutline(t), G = T.LANE.top.G, X = T.stoneXf(t);
  floorErr = Math.max(floorErr, Math.abs(Math.max(...o.map((p: any) => p[1])) - G));
  if (X.tilt > 2) rearMin = Math.min(rearMin, G - Math.max(...o.filter((p: any) => p[0] < X.cx - 40).map((p: any) => p[1])));
  const j = joints(T.doerPose(t)), g = T.doerGrips(t);
  palmGap = Math.max(palmGap, Math.hypot(j.aF.h[0] - g[0][0], j.aF.h[1] - g[0][1]), Math.hypot(j.aB.h[0] - g[1][0], j.aB.h[1] - g[1][1]));
  for (const q of g) {{ let d = 1e9; for (let i = 0; i < o.length; i++) d = Math.min(d, segd(q, o[i], o[(i + 1) % o.length])); palmOff = Math.max(palmOff, d); }}
}}
for (let n = 0; n <= Math.round(r.seconds * 60); n++) {{ const t = n / 60, h = joints(T.otPose(t)).aF.h, m = T.markerHand(t); markGap = Math.max(markGap, Math.hypot(h[0] - m[0], h[1] - m[1])); }}
const lean = [0, 1].map((i) => joints(T.otPose(T.OT.letGo - 0.01))[i ? "aB" : "aF"].h);
const planted = (t: number) => {{ const j = joints(T.otPose(t)); return [j.aF.h, j.aB.h].every((h: any, i: number) => Math.hypot(h[0] - lean[i][0], h[1] - lean[i][1]) <= 6); }};
const thud = T.sfxList.find((x: any) => x.name === "deep-hit").at / 30;
const handsGap = [14.4, 15.0, 16.0].map((t) => {{ const j = joints(T.otPose(t)); return Math.max(Math.abs(j.aF.h[0] - (T.OT_STONE + T.HALF)), Math.abs(j.aB.h[0] - (T.OT_STONE + T.HALF))); }});
const strokesOut = STROKES.flatMap((s: any) => s.pts).filter((p: any) => p[0] < T.BOARD.l + 6 || p[0] > T.BOARD.r - 6 || p[1] < T.BOARD.t + 6 || p[1] > T.BOARD.b - 6).length;
console.log(JSON.stringify({{ bad: bad.slice(0, 6), n: bad.length, back, days: [...days].sort((a, b) => a - b), d: [0, 4.3, 10.6, 16.7, 19.3].map(T.dayAt),
  round0: T.roundOf(0), round100: T.roundOf(16.6), maxGap, handsGap, strokesOut, move0: Math.abs(T.stoneX(0.1) - T.stoneX(0)),
  mark0: Math.hypot(T.markerAt(0.1)[0] - T.markerAt(0)[0], T.markerAt(0.1)[1] - T.markerAt(0)[1]), lastStroke: STROKES[STROKES.length - 1].t1,
  floorErr, rearMin, palmGap, palmOff, markGap, thud, plantedAtThud: planted(thud), plantedBefore: planted(thud - 1 / 30) }}));
""")

    def test_everyone_stays_in_lane_and_column(self):
        self.assertEqual(self.res["n"], 0, self.res["bad"])

    def test_doer_block_only_moves_forward_and_wears_round(self):
        self.assertEqual(self.res["back"], 0)
        self.assertEqual((self.res["round0"], self.res["round100"]), (0, 1))

    def test_overthinker_hands_on_the_unmoved_block(self):
        self.assertTrue(all(g <= 8 for g in self.res["handsGap"]), self.res["handsGap"])

    def test_marker_hand_on_the_stroke_and_board_full_before_dayl74_turn(self):
        self.assertLessEqual(self.res["maxGap"], 6)
        self.assertEqual(self.res["strokesOut"], 0)
        self.assertLessEqual(self.res["lastStroke"], 13.0)

    def test_doer_block_on_the_floor_and_palms_on_the_block(self):
        # Codex QA PR #51 (575bb5f): the block sank ~25 px under y900 and the palms sat ~43 px off their contacts
        self.assertLess(self.res["floorErr"], 0.5)
        self.assertGreater(self.res["rearMin"], 3)  # a forward tip lifts the trailing edge
        self.assertLess(self.res["palmGap"], 1)
        self.assertLessEqual(self.res["palmOff"], 8)  # within a palm's radius of the painted surface

    def test_marker_stays_in_hand_and_thud_on_planted_hands(self):
        self.assertLess(self.res["markGap"], 1)
        self.assertTrue(self.res["plantedAtThud"])
        self.assertFalse(self.res["plantedBefore"])

    def test_day_counter_only_on_the_four_locked_beats(self):
        self.assertEqual(self.res["days"], [1, 32, 74, 100])
        self.assertEqual(self.res["d"], [1, 32, 74, 100, 100])

    def test_frame0_motion_fixed_camera_and_strict_cast(self):
        self.assertGreater(self.res["move0"], 0.5)
        self.assertGreater(self.res["mark0"], 2)
        self.assertIn('"stone-roll": FIXED_WIDE', (ROOT / "src/templates/race/spec.ts").read_text())
        r = self.fx["race"]
        self.assertEqual([x["name"] for x in r["racers"]], ["DOER", "OVERTHINKER"])
        self.assertEqual([x["name"] for x in r["racers"] if x.get("winner")], ["DOER"])
        self.assertNotIn("stamp", r)
        self.assertFalse(any(k in x for x in r["racers"] for k in ("callout", "slip", "out")))
        self.assertEqual((r["end_prompt"], r["prompt_at"], r["seconds"]), ("WHICH ONE ARE YOU?", 18.7, 19.3))


class StoneRollPinTests(unittest.TestCase):
    """Gemini, Dec 10 11:00 AM PKT: the QA-passed Overthinker vs Doer fixture (PR #51, e433ddc) pinned to 5 PM PKT
    (20261210-12) only; the neighbouring slots stay on auto-rotation."""

    def test_pinned_to_one_slot_with_the_qa_passed_fixture(self):
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual(pins["20261210-12"]["fixture"], "config/fixtures/stone-doer-overthinker.json")
        self.assertEqual([k for k, v in pins.items() if v.get("fixture", "").endswith("stone-doer-overthinker.json")], ["20261210-12"])
        v = json.loads((ROOT / pins["20261210-12"]["fixture"]).read_text())
        self.assertEqual((v["race"]["layout"], v["race"]["seconds"]), ("stone-roll", 19.3))


def on_heavy_pool(fixture, track="phonk-heavy-7.mp3"):
    """A copy of a cleared fixture written to a NEW path is a new build, so it must play a heavy-pool track (Codex QA on
    PR #71: legacy exemptions are exact records); one 49.6 s pass covers every fixture here."""
    fx = json.loads(json.dumps(fixture))
    if isinstance(fx.get("race"), dict) and fx.get("audio"):
        fx["audio"] = track
        fx["race"].setdefault("music", {})["track"] = track
        if "loop_s" in fx["race"]["music"]:
            fx["race"]["music"]["loop_s"] = 49.6
    return fx


class PinnedFixtureGateTests(unittest.TestCase):
    """Codex QA on PR #53: a pinned fixture that fails its checks never reaches scripts.json or the history — the slot falls
    back to normal auto-rotation (CLAUDE.md "BLOCKED / fallback"), and a dry run exits 1. A valid pin still goes through."""

    def setUp(self):
        spec = importlib.util.spec_from_file_location("agd_gate", ROOT / "scripts/auto-generate-daily.py")
        self.agd = importlib.util.module_from_spec(spec); spec.loader.exec_module(self.agd)
        # these gates are exercised with legacy (#shorts) fixtures on 2099 slots; the owner metadata lock has its own tests (FireTests)
        self.agd.METADATA_LOCK_FROM = "99991231-22"
        self.tmp = Path(tempfile.mkdtemp())
        self.hist = json.loads((ROOT / "history/used-topics.json").read_text())
        self.written = []
        self.agd.write_race = lambda video, rep: self.written.append((video["id"], rep["status"]))
        self.agd.HIST = self.tmp / "used-topics.json"
        self.agd.VOICE_LOCK_FROM = None  # the pre-lock fallback mechanics; the voice lock itself: VoiceLockTests

    def pin(self, fixture):
        p = self.tmp / "fx.json"; p.write_text(json.dumps(on_heavy_pool(fixture)))
        pins = self.tmp / "pins.json"; pins.write_text(json.dumps({"20991231-12": {"fixture": str(p)}}))
        self.agd.SLOT_PINS = pins

    def test_invalid_pin_is_never_written(self):
        fx = json.loads((ROOT / "config/fixtures/stone-doer-overthinker.json").read_text())
        fx["reference"] = {"id": "i5G0qYx9_kY", "seconds": 36.9}  # a 19.3 s video against a 36.9 s reference
        self.pin(fx)
        n = len(self.hist["used"])
        before = json.loads(json.dumps(self.hist["used"]))
        self.assertEqual(self.agd.cmd_race(json.loads(json.dumps(self.hist)), "20991231-12", dry=True), 1)
        self.assertEqual(self.written, [])
        self.assertEqual(self.agd.cmd_race(self.hist, "20991231-12", dry=False), 0)
        self.assertEqual(len(self.written), 1)
        vid, status = self.written[0]
        self.assertNotEqual(vid, fx["id"])  # the auto-rotation video, never the failed fixture
        self.assertEqual(status, "passed")
        self.assertEqual(len(self.hist["used"]), n + 1)
        self.assertNotIn("pinned_fixture", self.hist["used"][-1])
        # Compare before vs after, not the whole file: the real history may already hold this fixture from a slot where it
        # was legitimately pinned (20261210-12). The failed pin must leave every earlier entry untouched and add nothing.
        saved = json.loads(self.agd.HIST.read_text())["used"]
        self.assertEqual(saved[:n], before)
        self.assertEqual(len(saved), n + 1)
        self.assertNotIn(fx["id"], json.dumps(saved[n:]))

    def test_valid_pin_goes_through(self):
        fx = json.loads((ROOT / "config/fixtures/stone-doer-overthinker.json").read_text())
        self.pin(fx)
        self.assertEqual(self.agd.cmd_race(json.loads(json.dumps(self.hist)), "20991231-12", dry=True), 0)
        self.assertEqual(self.agd.cmd_race(self.hist, "20991231-12", dry=False), 0)
        self.assertEqual(self.written, [(fx["id"], "passed")])
        self.assertTrue(self.hist["used"][-1]["pinned_fixture"])


class SlotHoldTests(unittest.TestCase):
    """Owner policy lock, Dec 10 11:43 PM PKT: a slot with no compliant (distinct story + voiced) build is held — the
    workflow's check job says go=false (no render, nothing delivered, a successful run so nothing retries), even with
    force, and the picker refuses it without writing scripts.json or history."""

    def setUp(self):
        spec = importlib.util.spec_from_file_location("agd_hold", ROOT / "scripts/auto-generate-daily.py")
        self.agd = importlib.util.module_from_spec(spec); spec.loader.exec_module(self.agd)
        # these gates are exercised with legacy (#shorts) fixtures on 2099 slots; the owner metadata lock has its own tests (FireTests)
        self.agd.METADATA_LOCK_FROM = "99991231-22"
        self.tmp = Path(tempfile.mkdtemp())
        pins = self.tmp / "pins.json"
        pins.write_text(json.dumps({"20991231-20": {"hold": True, "why": "test"}}))
        self.agd.SLOT_PINS = pins
        self.agd.HIST = self.tmp / "used-topics.json"
        self.written = []
        self.agd.write_race = lambda video, rep: self.written.append(video["id"])
        self.agd.VOICE_LOCK_FROM = None  # holds on their own; with the voice lock on: VoiceLockTests

    def gate(self, slot, force):
        out = self.tmp / "out.txt"; out.write_text("")
        env = {"GITHUB_OUTPUT": str(out), "FORCE": "true" if force else "false"}
        with mock.patch.dict(os.environ, env):
            self.assertEqual(self.agd.cmd_made_slot({"used": []}, slot), 0)
        return out.read_text().strip()

    def test_held_slot_is_skipped_even_with_force(self):
        self.assertEqual(self.gate("20991231-20", False), "go=false")
        self.assertEqual(self.gate("20991231-20", True), "go=false")
        self.assertEqual(self.gate("20991231-16", False), "go=true")  # other slots unaffected

    def test_picker_refuses_a_held_slot_with_or_without_a_layout(self):
        for layout in (None, "the-mine", "smart-vs-hard"):
            for dry in (True, False):
                hist = {"used": []}
                self.assertEqual(self.agd.cmd_race(hist, "20991231-20", dry=dry, layout=layout), 1, (layout, dry))
                self.assertEqual(self.written, [])
                self.assertEqual(hist["used"], [])
                self.assertFalse(self.agd.HIST.exists())

    def test_releasing_the_hold_restores_the_slot(self):
        pins = self.tmp / "pins.json"
        pins.write_text(json.dumps({}))  # hold removed → normal gate + picker
        self.assertEqual(self.gate("20991231-20", False), "go=true")
        self.assertEqual(self.agd.cmd_race({"used": []}, "20991231-20", dry=True), 0)
        fx = json.loads((ROOT / "config/fixtures/stone-doer-overthinker.json").read_text())
        p = self.tmp / "fx.json"; p.write_text(json.dumps(on_heavy_pool(fx)))
        pins.write_text(json.dumps({"20991231-20": {"fixture": str(p)}}))  # hold replaced by a fixture pin
        self.assertEqual(self.gate("20991231-20", False), "go=true")
        self.assertEqual(self.agd.cmd_race({"used": []}, "20991231-20", dry=False), 0)
        self.assertEqual(self.written, [fx["id"]])


class VoiceLockTests(unittest.TestCase):
    """Owner policy lock (Dec 10, 11:43 PM PKT) + Codex QA FAIL on PR #63 item 3: from slot 20261210-20 on, only an exact
    QA-cleared VOICED fixture pinned to the slot renders. A missing pin, a redirect pin, an unvoiced fixture, an unreadable
    fixture or one that fails its checks skips the slot (go=false, even with force) — never a legacy unvoiced video."""

    SLOT = "20991231-22"

    def setUp(self):
        spec = importlib.util.spec_from_file_location("agd_lock", ROOT / "scripts/auto-generate-daily.py")
        self.agd = importlib.util.module_from_spec(spec); spec.loader.exec_module(self.agd)
        # these gates are exercised with legacy (#shorts) fixtures on 2099 slots; the owner metadata lock has its own tests (FireTests)
        self.agd.METADATA_LOCK_FROM = "99991231-22"
        self.assertEqual(self.agd.VOICE_LOCK_FROM, "20261210-20")  # 1:00 AM PKT Dec 11
        self.tmp = Path(tempfile.mkdtemp())
        self.pins = self.tmp / "pins.json"; self.pins.write_text("{}")
        self.agd.SLOT_PINS = self.pins
        self.agd.HIST = self.tmp / "used-topics.json"
        self.written = []
        self.agd.write_race = lambda video, rep: self.written.append(video["id"])

    def pin(self, entry, fixture=None):
        if fixture is not None:
            p = self.tmp / "fx.json"; p.write_text(json.dumps(on_heavy_pool(fixture)))
            entry = {**entry, "fixture": str(p)}
        self.pins.write_text(json.dumps({self.SLOT: entry}))

    def gate(self, slot, force=False):
        out = self.tmp / "out.txt"; out.write_text("")
        with mock.patch.dict(os.environ, {"GITHUB_OUTPUT": str(out), "FORCE": "true" if force else "false"}):
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(self.agd.cmd_made_slot({"used": []}, slot), 0)
        return out.read_text().strip()

    def assert_skipped(self, why):
        self.assertIn(why, self.agd.release_block(self.SLOT))
        self.assertEqual(self.gate(self.SLOT), "go=false")
        self.assertEqual(self.gate(self.SLOT, force=True), "go=false")
        for layout in (None, "the-mine"):
            hist = {"used": []}
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(self.agd.cmd_race(hist, self.SLOT, dry=False, layout=layout), 1)
            self.assertEqual((self.written, hist["used"]), ([], []))
            self.assertFalse(self.agd.HIST.exists())

    def voiced(self):
        return json.loads((ROOT / "config/fixtures/stairs-discipline-distraction.json").read_text())

    def test_future_slot_without_a_pin_is_skipped(self):
        self.assert_skipped("no QA-cleared voiced fixture")

    def test_redirect_pin_is_skipped(self):  # it would publish an unvoiced auto-rotation video
        self.pin({"slot": "20991231-16"})
        self.assert_skipped("no QA-cleared voiced fixture")

    def test_unvoiced_fixture_is_skipped(self):
        self.pin({}, json.loads((ROOT / "config/fixtures/stone-doer-overthinker.json").read_text()))
        self.assert_skipped("has no spoken voiceover")

    def test_rejected_voiced_fixture_is_skipped_not_replaced(self):
        fx = self.voiced(); fx["race"]["voiceover"][0]["file"] = "missing-clip.mp3"
        self.pin({}, fx)
        self.assert_skipped("fails its checks")
        fx = self.voiced(); fx["reference"]["seconds"] = 60.0  # runtime no longer matches its reference
        self.pin({}, fx)
        self.assert_skipped("fails its checks")

    def test_missing_fixture_file_is_skipped(self):
        self.pins.write_text(json.dumps({self.SLOT: {"fixture": str(self.tmp / "gone.json")}}))
        self.assert_skipped("can't be read")

    def test_valid_voiced_fixture_releases(self):
        fx = self.voiced()
        self.pin({}, fx)
        self.assertIsNone(self.agd.release_block(self.SLOT))
        self.assertEqual(self.gate(self.SLOT), "go=true")
        hist = {"used": []}
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(self.agd.cmd_race(hist, self.SLOT, dry=False), 0)
        self.assertEqual(self.written, [fx["id"]])
        self.assertEqual(hist["used"][-1]["pinned_fixture"], str(self.tmp / "fx.json"))

    def test_valid_pin_cannot_be_overridden_by_a_layout(self):
        """Codex re-QA on a1e4281: with a valid voiced pin, --layout the-mine still picked an unvoiced Mine video."""
        self.pin({}, self.voiced())
        for dry in (True, False):
            hist = {"used": []}
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(self.agd.cmd_race(hist, self.SLOT, dry=dry, layout="the-mine"), 1)
            self.assertEqual((self.written, hist["used"]), ([], []))
        self.assertFalse(self.agd.HIST.exists())

    def test_remake_never_repicks_a_legacy_video(self):
        """Codex re-QA on a1e4281: --remake-today on a slot whose history holds a legacy video re-picked it."""
        self.pin({}, self.voiced())
        legacy = {"format": "race", "slot": self.SLOT, "source": "daily", "layout": "smart-vs-hard", "video_id": "smart-x-" + self.SLOT,
                  "extra": 0, "music": "race-track-5.mp3"}
        for dry in (True, False):
            with contextlib.redirect_stdout(io.StringIO()):
                self.assertEqual(self.agd.cmd_race_remake({"used": [legacy]}, self.SLOT, dry=dry), 1)
        self.assertEqual(self.written, [])
        self.pins.write_text("{}")  # no pin at all: still refused
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(self.agd.cmd_race_remake({"used": [legacy]}, self.SLOT), 1)
        self.assertEqual(self.written, [])

    def test_remake_of_the_pinned_voiced_fixture_rewrites_it(self):
        fx = self.voiced()
        self.pin({}, fx)
        made = {"format": "race", "slot": self.SLOT, "source": "daily", "layout": fx["race"]["layout"], "video_id": fx["id"],
                "pinned_fixture": str(self.tmp / "fx.json")}
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(self.agd.cmd_race_remake({"used": [made]}, self.SLOT), 0)
        self.assertEqual(self.written, [fx["id"]])

    def test_remake_refuses_a_same_path_different_id_entry(self):
        """Codex re-QA on 960379f: a history entry with the pinned path but another video id would re-write the fixture under
        a new file name (a second delivery). The remake must keep the slot's own file name, or write nothing."""
        fx = self.voiced()
        self.pin({}, fx)
        made = {"format": "race", "slot": self.SLOT, "source": "daily", "layout": fx["race"]["layout"], "video_id": "renamed-" + fx["id"],
                "pinned_fixture": str(self.tmp / "fx.json")}
        for dry in (True, False):
            with contextlib.redirect_stdout(io.StringIO()) as out:
                self.assertEqual(self.agd.cmd_race_remake({"used": [made]}, self.SLOT, dry=dry), 1)
            self.assertIn("a remake keeps the file name", out.getvalue())
        self.assertEqual(self.written, [])

    def test_last_gate_refuses_anything_but_the_pinned_voiced_fixture(self):
        fx = self.voiced()
        self.pin({}, fx)
        self.assertIsNone(self.agd.lock_refusal(self.SLOT, fx))
        other, _, _ = self.agd.race_video([], self.SLOT, ["the-mine"])
        self.assertIn("is not the voiced fixture pinned", self.agd.lock_refusal(self.SLOT, other))
        silent = json.loads(json.dumps(fx)); silent["race"]["voiceover"] = []
        self.assertIn("is not the voiced fixture pinned", self.agd.lock_refusal(self.SLOT, silent))
        self.assertIsNone(self.agd.lock_refusal("20261210-16", other))  # before the lock

    def test_slots_before_the_lock_are_unchanged(self):
        self.assertIsNone(self.agd.release_block("20261210-16"))
        self.assertEqual(self.gate("20261210-16"), "go=true")

    def test_every_locked_production_pin_is_a_hold_or_a_clean_voiced_fixture(self):
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.agd.SLOT_PINS = ROOT / "config/slot-pins.json"
        for slot, p in pins.items():
            if slot >= self.agd.VOICE_LOCK_FROM and not p.get("hold"):
                self.assertIsNone(self.agd.release_block(slot), slot)


class ReferenceDurationTests(unittest.TestCase):
    """Owner rule, Dec 10 2026 (relayed + approved by Gemini): a reference-led fixture runs within ±3 s of its reference's own
    runtime; fixtures without a reference keep 18–22 s; the 30 s cached tracks cross-fade into a second pass for a longer
    video, so the music never stops early, and a ≤ 30 s video still plays exactly one pass."""

    def test_runtime_rule(self):
        f = rs.runtime_failures
        self.assertEqual(f({"race": {"seconds": 36.9}, "reference": {"id": "i5G0qYx9_kY", "seconds": 36.9}}), [])
        self.assertEqual(f({"race": {"seconds": 34.0}, "reference": {"id": "i5G0qYx9_kY", "seconds": 36.9}}), [])
        self.assertTrue(f({"race": {"seconds": 33.5}, "reference": {"id": "i5G0qYx9_kY", "seconds": 36.9}}))
        self.assertTrue(f({"race": {"seconds": 19.3}, "reference": {"id": "i5G0qYx9_kY", "seconds": 36.9}}))
        self.assertTrue(f({"race": {"seconds": 36.9}, "reference": {"seconds": 36.9}}))  # must name the source
        self.assertEqual(f({"race": {"seconds": 19.3}}), [])
        self.assertTrue(f({"race": {"seconds": 36.9}}))
        # malformed reference metadata and non-finite runtimes never pass (Codex review, Dec 10)
        for ref in ({"id": 123, "seconds": 36.9}, {"id": "", "seconds": 36.9}, {"id": "  ", "seconds": 36.9},
                    {"id": True, "seconds": 36.9}, {"id": "x", "seconds": True}, {"id": "x", "seconds": "36.9"},
                    {"id": "x", "seconds": float("nan")}, {"id": "x", "seconds": float("inf")}, {"id": "x", "seconds": 0},
                    {"id": "x", "seconds": -36.9}, {}, None, "i5G0qYx9_kY", ["x", 36.9]):
            self.assertTrue(f({"race": {"seconds": 36.9}, "reference": ref}), ref)
        for sec in (float("nan"), float("inf"), -36.9, 0, True, None, "36.9"):
            self.assertTrue(f({"race": {"seconds": sec}, "reference": {"id": "i5G0qYx9_kY", "seconds": 36.9}}), sec)
            self.assertTrue(f({"race": {"seconds": sec}}), sec)
        for slot, pin in json.loads((ROOT / "config/slot-pins.json").read_text()).items():
            if pin.get("fixture"):
                self.assertEqual(f(json.loads((ROOT / pin["fixture"]).read_text())), [], slot)

    def test_music_loop_must_end_before_the_tracks_silence(self):
        """Codex QA on PR #53: a long video may only loop a track at or before its measured usable end."""
        f = lambda sec, track="race-track-8.mp3", **m: rs.music_loop_failures({"audio": track, "race": {"seconds": sec, "music": {"track": track, **m}}})
        self.assertEqual(f(19.3), [])  # one pass: ordinary videos are unchanged
        self.assertEqual(f(19.3, "race-track-1.mp3"), [])
        self.assertTrue(f(36.9))  # race-track-8 is silent from 28.75 s, so the default 30 s loop would drop out
        self.assertEqual(f(36.9, loop_s=28.75), [])
        self.assertTrue(f(36.9, loop_s=28.8))
        self.assertEqual(f(36.9, "race-track-1.mp3"), [])  # plays to 30.0 s
        self.assertTrue(f(36.9, "race-track-6.mp3"))  # silent from 29.45 s
        self.assertEqual(f(36.9, "race-track-6.mp3", loop_s=29.0), [])
        self.assertTrue(f(36.9, "race-track-9.mp3"))  # not measured → refused for a long render
        self.assertTrue(f(36.9, loop_s=float("nan")))
        self.assertEqual(rs.music_loop_failures({"race": {"seconds": 36.9, "music": {"seed": 1}}}), [])  # procedural synth
        # Codex re-QA (12:52 PM): one pass must also end by the usable end; `audio` and the track must agree; step ≥ 1 frame
        self.assertTrue(f(29.5))  # one pass of track 8, silent from 28.75 s
        self.assertEqual(f(28.7), [])
        self.assertEqual(f(29.5, "race-track-1.mp3"), [])
        g = lambda audio, track, sec=36.9, **m: rs.music_loop_failures({"audio": audio, "race": {"seconds": sec, "music": {"track": track, **m}}})
        self.assertTrue(g("race-track-8.mp3", "race-track-1.mp3"))  # declares 1, plays 8
        self.assertEqual(g("race-track-1.mp3", "race-track-1.mp3"), [])
        # Codex re-QA (12:57 PM) A: a cached track named in only one of the two fields is refused (at any length)
        for sec in (19.3, 36.9):
            self.assertTrue(rs.music_loop_failures({"audio": "race-track-8.mp3", "race": {"seconds": sec, "music": {"loop_s": 28.75}}}))
            self.assertTrue(rs.music_loop_failures({"race": {"seconds": sec, "music": {"track": "race-track-8.mp3", "loop_s": 28.75}}}))
        self.assertEqual(rs.music_loop_failures({"race": {"seconds": 19.3, "music": {"seed": 7}}}), [])  # procedural, no audio field
        self.assertEqual(rs.music_loop_failures({"audio": "race/x.mp3", "race": {"seconds": 36.9, "music": {"seed": 1}}}), [])
        # B: each step must be at least the 1 s cross-fade (at most two passes overlap): loop_s ≥ 2 s at 60 fps
        for bad in (1.001, 1.0, 0.5, 1.008, 1.017, 1.99):
            self.assertTrue(f(36.9, "race-track-1.mp3", loop_s=bad), bad)
        self.assertEqual(f(36.9, "race-track-1.mp3", loop_s=2.0), [])
        self.assertTrue(f(36.9, "race-track-9.mp3"))  # an unmeasured track can't play a long video
        self.assertEqual(f(19.3, "race-track-9.mp3"), [])  # …but an ordinary one-pass video is as before
        for slot, pin in json.loads((ROOT / "config/slot-pins.json").read_text()).items():
            if pin.get("fixture"):
                self.assertEqual(rs.music_loop_failures(json.loads((ROOT / pin["fixture"]).read_text())), [], slot)

    @unittest.skipUnless(shutil.which("ffmpeg"), "needs ffmpeg to decode the cached tracks")
    def test_decoded_tracks_have_no_dropout_at_the_seam(self):
        """Decode every cached track (not a synthetic gain curve): usable_s matches the audio, and a 36.9 s mix that loops at
        usable_s (the outgoing pass fading out over the second before it, the new pass fading in) never drops below the
        silence floor around the seam. Looping track 8 at the old fixed 30 s does drop out — the case this guards."""
        import numpy as np
        SR, WIN, FPS = 44100, 2205, 60  # 50 ms windows
        man = {x["file"]: x for x in json.loads((ROOT / "public/audio/race-tracks.json").read_text())["tracks"]}

        def mix_floor(a, loop, total=36.9):
            n_total, ln, x = round(total * FPS), round(loop * FPS), FPS
            step, out = ln - x, np.zeros(int(total * SR) + SR)
            froms = list(range(0, n_total, step))
            for k, fr0 in enumerate(froms):
                dur = min(ln, n_total - fr0)
                t = np.arange(int(dur / FPS * SR)) / SR * FPS  # segment-local frame (fractional)
                g = np.ones_like(t)
                if k > 0:
                    g *= np.sin(np.pi / 2 * np.minimum(1, t / x))
                if k < len(froms) - 1:
                    g *= np.cos(np.pi / 2 * np.clip((t - (dur - x)) / x, 0, 1))
                seg = a[: len(t)]
                s0 = int(fr0 / FPS * SR)
                out[s0: s0 + len(seg)] += seg * g[: len(seg)]
            lo, hi = int((loop - 1.5) * SR), int((loop + 0.5) * SR)
            w = out[lo:hi][: (hi - lo) // WIN * WIN].reshape(-1, WIN)
            return 20 * np.log10(np.sqrt((w ** 2).mean(axis=1)).min() + 1e-12)

        for track in rs.cached_tracks():
            raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / "public/audio" / track), "-ac", "1", "-ar", str(SR),
                                  "-f", "f32le", "-"], capture_output=True, check=True).stdout
            a = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
            usable = man[track]["usable_s"]
            self.assertLessEqual(usable, len(a) / SR + 1e-6, track)
            w = a[: len(a) // WIN * WIN].reshape(-1, WIN)
            db = 20 * np.log10(np.sqrt((w ** 2).mean(axis=1)) + 1e-12)
            loud = np.where(db > rs.USABLE_DB)[0]
            self.assertAlmostEqual((loud[-1] + 1) * WIN / SR, usable, delta=0.051, msg=track)  # usable_s = the measured end
            if usable >= 40:  # the 50 s heavy pool: every video plays ONE pass (no seam); through the first 46 s no rest or
                # stop-break in the groove stays under -40 dB for more than 0.3 s (measured worst: 0.25 s, phonk-heavy-1 at 24.45 s)
                quiet = db[: int(46 * SR / WIN)] < -40
                longest = max((len(r) for r in "".join("1" if q else "0" for q in quiet).split("0")), default=0) * WIN / SR
                self.assertLessEqual(longest, 0.3, track)
                continue
            self.assertGreater(mix_floor(a, usable), rs.USABLE_DB + 10, track)  # the seam stays well above silence
            if usable < 29.0:
                self.assertLess(mix_floor(a, rs.TRACK_S), rs.USABLE_DB, track)  # what the fixed 30 s loop did

    def test_music_plan_resolves_one_file(self):
        """Codex re-QA A (bundled probe of what RaceStudio renders): audio-only, track-only and both name the same cached file
        and loop it; the procedural synth plays race/<id>.mp3 once; generate-audio-assets.normalize_music fills the missing
        field so preparation sees the same pair."""
        base = {"id": "probe", "template": "race"}
        cases = {
            "both": {**base, "audio": "race-track-8.mp3", "race": {"seconds": 36.9, "music": {"track": "race-track-8.mp3", "loop_s": 28.75}}},
            "audio": {**base, "audio": "race-track-8.mp3", "race": {"seconds": 36.9, "music": {"loop_s": 28.75}}},
            "track": {**base, "race": {"seconds": 36.9, "music": {"track": "race-track-8.mp3", "loop_s": 28.75}}},
            "synth": {**base, "audio": "race/probe.mp3", "race": {"seconds": 36.9, "music": {"seed": 4}}},
            "synth0": {**base, "race": {"seconds": 36.9, "music": {"seed": 4}}},
        }
        res = run_bundled(f"""
import {{ musicPlan }} from "{(ROOT / RACE_DIR).as_posix()}/RaceStudio.tsx";
const cases: any = {json.dumps(cases)}, out: any = {{}};
for (const k of Object.keys(cases)) {{ const p = musicPlan(cases[k], Math.round(36.9 * 60), 60); out[k] = [p.file, p.segments.length, p.segments[1]?.from ?? null]; }}
console.log(JSON.stringify(out));
""")
        for k in ("both", "audio", "track"):
            self.assertEqual(res[k], ["race-track-8.mp3", 2, round(28.75 * 60) - 60], k)
        self.assertEqual(res["synth"], ["race/probe.mp3", 1, None])
        self.assertEqual(res["synth0"], ["race/probe.mp3", 1, None])
        spec = importlib.util.spec_from_file_location("gaa", ROOT / "scripts/generate-audio-assets.py")
        gaa = importlib.util.module_from_spec(spec); spec.loader.exec_module(gaa)
        for k, v in cases.items():
            v = json.loads(json.dumps(v)); gaa.normalize_music(v)
            if k in ("both", "audio", "track"):
                self.assertEqual((v["audio"], v["race"]["music"]["track"]), ("race-track-8.mp3", "race-track-8.mp3"), k)
                self.assertEqual(rs.music_loop_failures(v), [], k)
            else:
                self.assertNotIn("track", v["race"]["music"], k)  # the procedural path is untouched
                self.assertEqual(v.get("audio"), cases[k].get("audio"), k)

    def test_music_loops_with_a_crossfade(self):
        res = run_bundled(f"""
import {{ musicSegments, segmentGain }} from "{(ROOT / RACE_DIR).as_posix()}/RaceStudio.tsx";
const fps = 60, out: any = {{}};
const guard = [1.0, 1.001, 0.5, NaN, 1.017, 1.99].map((l) => musicSegments(Math.round(36.9 * fps), fps, l).length);
out.guard = guard;
// never more than two clips overlap, for any loop length (Codex re-QA B)
let overlap = 0;
for (const l of [2, 2.5, 5, 10, 28.75, 29.45, 30]) {{
  const sg = musicSegments(Math.round(62 * fps), fps, l);
  for (let f = 0; f < Math.round(62 * fps); f++) overlap = Math.max(overlap, sg.filter((s) => f >= s.from && f < s.from + s.dur).length);
}}
out.overlap = overlap;
for (const sec of [19.3, 30, 36.9, 62]) {{
  const total = Math.round(sec * fps), seg = musicSegments(total, fps);
  let gap = 0, power = 0;
  for (let f = 0; f < total; f++) {{
    let p = 0, live = 0;
    seg.forEach((s, k) => {{ if (f >= s.from && f < s.from + s.dur) {{ live++; p += segmentGain(k, seg.length, f - s.from, s.dur, fps) ** 2; }} }});
    if (!live) gap++; power = Math.max(power, Math.abs(p - 1));
  }}
  out[sec] = {{ n: seg.length, gap, power, end: seg[seg.length - 1].from + seg[seg.length - 1].dur - total, longest: Math.max(...seg.map((s) => s.dur)) }};
}}
console.log(JSON.stringify(out));
""")
        self.assertEqual(res.pop("guard"), [1] * 6)  # renderer guard: a step shorter than the cross-fade never loops
        self.assertEqual(res.pop("overlap"), 2)
        self.assertEqual((res["19.3"]["n"], res["30"]["n"]), (1, 1))
        self.assertEqual(res["36.9"]["n"], 2)
        for sec, x in res.items():
            self.assertEqual((x["gap"], x["end"]), (0, 0), sec)
            self.assertLess(x["power"], 1e-9, sec)  # equal-power cross-fade: no dip, no bump
            self.assertLessEqual(x["longest"], 30 * 60, sec)


class StairClimbTests(unittest.TestCase):
    """Gemini [SCRIPT APPROVED FOR CLAUDE CODE: DISCIPLINE DOESN'T NEGOTIATE], Dec 10 (Codex's source-measured map): one
    staircase, one fixed wide shot, DISCIPLINE vs DISTRACTION only, the obstacles in the exact source order, 36.9 s
    (reference-matched). Every 60 fps frame: both bodies inside x 100–880 and below the HUD (y ≥ 430) until DISTRACTION
    falls; DISCIPLINE always has a planted foot on a step top; he only climbs (except the 8.0–10.5 s drag back); each
    obstacle appears on the step ahead of his front foot; the two name pills never touch; motion from frame 0."""

    @classmethod
    def setUpClass(cls):
        cls.fx = json.loads((ROOT / "config/fixtures/stairs-discipline-distraction.json").read_text())
        D = (ROOT / RACE_DIR).as_posix()
        cls.res = run_bundled(f"""
import {{ _stairsTest as T }} from "{D}/Stairs.tsx";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig.tsx').as_posix()}";
const r: any = {json.dumps(cls.fx["race"])};
const bad: any[] = [], noFoot: any[] = [], back: any[] = [], pill: any[] = [];
const pts = (p: any) => {{ const j = joints(p), s = j.s; return [j.hip, j.sh, [j.head[0], j.head[1] - 24 * s], j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft]; }};
let prev = -1;
for (let n = 0; n <= Math.round(r.seconds * 60); n++) {{
  const t = n / 60, s = T.sceneTime(r, t);
  const who: any[] = [["DISCIPLINE", T.heroPose(s)]]; if (s < T.B.fall) who.push(["DISTRACTION", T.foilPose(s)]);
  for (const [w, p] of who) for (const q of pts(p)) if (q[0] < 100 || q[0] > 880 || q[1] < 430) {{ bad.push([t.toFixed(3), w, q.map(Math.round)]); break; }}
  if (s >= T.B.fall) {{ const F = T.foilFall(s), P = T.foilPose(s), a = F.rot * Math.PI / 180, c = [P.x, P.y + 60];
    if (F.fade > 0.05) for (const q of pts(P)) {{ const x = c[0] + (q[0] - c[0]) * Math.cos(a) - (q[1] - c[1]) * Math.sin(a) + F.dx; if (x < 100 || x > 880) {{ bad.push([t.toFixed(3), "DISTRACTION falling", Math.round(x)]); break; }} }} }}
  const f = T.heroFeet(T.heroP(s)); if (!f.some((q: any) => Math.abs(q[1] - T.stepTop(Math.floor((q[0] - T.ST.X0) / T.ST.W))) < 0.5)) noFoot.push(t.toFixed(3));
  const p = T.heroP(s); if (prev >= 0 && p < prev - 1e-9 && !(s > T.B.pull && s <= 10.5)) back.push(t.toFixed(3)); prev = p;
  const L = T.pills(r, s), names = r.racers.map((x: any) => x.name), hi = r.racers.findIndex((x: any) => x.winner);
  if (s < T.B.fall && Math.abs(L.hero.x - L.foil.x) < (T.pillW(names[hi]) + T.pillW(names[1 - hi])) / 2 + 20 && Math.abs(L.hero.y - L.foil.y) < 58) pill.push(t.toFixed(3));
}}
const at = (b: number) => T.videoTime(r, b);
const ahead = (["tv", "phone", "food", "slot", "bottles", "bed"] as const).map((k) => {{ const b = (T.B as any)[k]; return [k, Math.floor(T.heroP(b)) + 2, (T.PROPS as any)[k]]; }});
console.log(JSON.stringify({{ bad: bad.slice(0, 6), n: bad.length, noFoot: noFoot.slice(0, 5), back: back.slice(0, 5), pill: pill.slice(0, 5), ahead,
  order: Object.values(T.B), move0: Math.max(...[0, 1].map((i) => {{ const a = T.heroFeet(T.heroP(0))[i], b = T.heroFeet(T.heroP(T.sceneTime(r, 0.1)))[i]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }})), landing: T.heroFeet(T.heroP(T.B.alone + 0.2)).map((q: any) => q[1]), L: T.LANDING }}));
""")

    def test_bodies_in_column_and_below_hud(self):
        self.assertEqual(self.res["n"], 0, self.res["bad"])

    def test_a_planted_foot_on_a_step_and_he_only_climbs(self):
        self.assertEqual(self.res["noFoot"], [])
        self.assertEqual(self.res["back"], [])
        self.assertTrue(all(y == self.res["L"]["y"] or y < 2000 for y in self.res["landing"]))

    def test_obstacles_in_source_order_one_step_ahead(self):
        order = self.res["order"]
        self.assertEqual(order, sorted(order))
        self.assertEqual(order, [0.5, 3.0, 4.0, 5.0, 8.0, 11.5, 13.0, 15.0, 18.0, 20.0, 23.5, 27.0, 29.5, 33.0, 34.5, 36.0])
        for k, want, got in self.res["ahead"]:
            self.assertEqual(want, got, k)

    def test_pills_clear_and_frame0_motion(self):
        self.assertEqual(self.res["pill"], [])
        self.assertGreater(self.res["move0"], 4)  # the swinging foot is mid-step at frame 0

    def test_codex_scene_fixes(self):
        """Codex QA FAIL on PR #54 (Dec 10, 1:40 PM): (1) the TV falls only from a visible hand contact and the crash plays on
        its landing; every passed prop is on the back plane before his foot lands on its step; (2) the grabbers stay inside
        x 100–880 while visible and are gone after the release; (3) the phone tiles never touch the DISCIPLINE pill, FEAR and
        DOUBT never cover his head, and in the clash his pill keeps clear of DISTRACTION's head and neck."""
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ _stairsTest as T, stairs }} from "{D}/Stairs.tsx";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig.tsx').as_posix()}";
const r: any = {json.dumps(self.fx["race"])};
const out: any = {{ grab: [], tiles: [], shadow: [], clash: [] }};
const J = (p: any) => {{ const j = joints(p); return {{ j, pts: [j.hip, j.sh, j.head, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft] }}; }};
const hj = J(T.heroPose(T.B.tvHit)).j;
out.touch = Math.min(...[hj.aF.h, hj.aB.h].map((h: any) => Math.hypot(h[0] - T.TV_TOUCH[0], h[1] - T.TV_TOUCH[1])));
out.tvBefore = [T.tvFall(T.B.tvHit - 0.01).rot, T.tvFall(T.B.tvHit + 0.2).rot];
out.crash = stairs.sfx(r).filter((x: any) => x.name === "crash").map((x: any) => x.at);
out.land = Math.round(T.videoTime(r, T.B.tvHit + T.TV_FALL) * 30);
out.cleared = (["phone", "food", "slot", "bottles", "bed"] as const).map((k) => {{ const i = (T.PROPS as any)[k]; let s = 0; while (T.heroP(s) < i - 1) s += 1 / 120; return [k, +T.clearedAt(k, s).toFixed(3)]; }});
out.doorBeforeTv = T.clearedAt("door", T.B.tv);
const rect = (cx: number, cy: number, w: number) => [cx - w / 2, cy - 40, cx + w / 2, cy - 2];
const gap = (R: number[], x: number, y: number) => Math.hypot(Math.max(R[0] - x, 0, x - R[2]), Math.max(R[1] - y, 0, y - R[3]));
const hi = r.racers.findIndex((x: any) => x.winner), wH = T.pillW(r.racers[hi].name);
for (let n = 0; n <= Math.round(r.seconds * 60); n++) {{
  const t = n / 60, s = T.sceneTime(r, t), L = T.pills(r, s), R = rect(L.hero.x, L.hero.y, wH);
  if (s >= T.B.pull) for (const k of [0, 1] as const) {{ const g = T.grabberPose(s, k); if (g.alpha <= 0.02) continue;
    const a = g.rot * Math.PI / 180, c = [g.pose.x, g.pose.y];
    for (const q of J(g.pose).pts) {{ const x = c[0] + (q[0] - c[0]) * Math.cos(a) - (q[1] - c[1]) * Math.sin(a); if (x < 100 + 4 || x > 880 - 4) {{ out.grab.push([t.toFixed(3), k, Math.round(x)]); break; }} }} }}
  if (s >= T.B.phone && s < T.B.phone + 1.6) for (let k = 0; k < 5; k++) {{ const [x, y] = T.tileAt(s, k); const d = Math.min(...[[-13, -13], [13, -13], [-13, 13], [13, 13]].map(([dx, dy]) => gap(R, x + dx, y + dy))); if (d < 10) {{ out.tiles.push([t.toFixed(3), k, Math.round(d)]); break; }} }}
  if (s >= T.B.fear && s < 24.5) {{ const h = J(T.heroPose(s)).j, hr = 29 * h.s;
    for (const k of [0, 1] as const) {{ const sh = T.shadowAt(s, k); if (sh.alpha < 0.05 || sh.h < 40) continue;
      const w = 110 * sh.h / 300, a = sh.lean * Math.PI / 180, fy = sh.G - sh.h * 0.74, fx = sh.x + (fy - sh.G) * Math.sin(-a);
      if (Math.abs(h.head[0] - fx) < w / 2 + hr + 10 && Math.abs(h.head[1] - fy) < sh.h * 0.3 + hr) out.shadow.push([t.toFixed(3), k, Math.round(h.head[0] - fx)]); }} }}
  if (s >= T.B.clash - 0.5 && s < T.B.fall) {{ const f = J(T.foilPose(s)).j, fr2 = 29 * f.s;
    const d = Math.min(gap(R, f.head[0], f.head[1]) - fr2, gap(R, f.sh[0], f.sh[1]), gap(R, (f.sh[0] + f.head[0]) / 2, (f.sh[1] + f.head[1]) / 2));
    if (d < 12) out.clash.push([t.toFixed(3), Math.round(d)]); }}
}}
console.log(JSON.stringify(out));
""")
        self.assertLess(res["touch"], 6)  # his hand is on the TV at the swat
        self.assertEqual(res["tvBefore"][0], 0)
        self.assertNotEqual(res["tvBefore"][1], 0)
        self.assertEqual(res["crash"], [res["land"]])  # the crash is on the landing, not an independent delay
        for k, c in res["cleared"]:
            self.assertGreaterEqual(c, 0.75, k)  # on the back plane by the time his foot comes down on its step
        self.assertGreaterEqual(res["doorBeforeTv"], 0.99)
        self.assertEqual(res["grab"], [])
        self.assertEqual(res["tiles"], [])
        self.assertEqual(res["shadow"], [])
        self.assertEqual(res["clash"], [])

    def test_fixture_strict_cast_and_reference_runtime(self):
        r = self.fx["race"]
        self.assertEqual([x["name"] for x in r["racers"]], ["DISCIPLINE", "DISTRACTION"])
        self.assertEqual([x["name"] for x in r["racers"] if x.get("winner")], ["DISCIPLINE"])
        self.assertEqual((r["layout"], r["seconds"], r["end_prompt"]), ("stair-climb", 36.2, "KEEP CLIMBING?"))  # owner pacing note: 0.7 s trimmed
        self.assertLessEqual(r["seconds"] - r["prompt_at"], 1.0)
        self.assertEqual(self.fx["reference"], {"id": "i5G0qYx9_kY", "seconds": 36.9})
        # race-track-6 goes silent at 29.0 s: the second pass cross-fades in before that (28.0 → 29.0 s), never in its tail
        self.assertEqual((r["music"]["track"], r["music"]["loop_s"]), ("race-track-6.mp3", 29.0))
        self.assertEqual(rs.music_loop_failures(self.fx), [])
        plan = run_bundled(f"""
import {{ musicPlan }} from "{(ROOT / RACE_DIR).as_posix()}/RaceStudio.tsx";
const p = musicPlan({json.dumps(self.fx)}, Math.round(36.2 * 60), 60);
console.log(JSON.stringify([p.file, p.segments.map((s) => s.from)]));
""")
        self.assertEqual(plan, ["race-track-6.mp3", [0, round(29.0 * 60) - 60]])  # loops at loop_s 29.0, before its 29.45 s usable end
        self.assertEqual(rs.runtime_failures(self.fx), [])
        self.assertEqual(self.fx["upload_meta"]["title"], "Who Makes It Up the Stairs? #shorts")
        self.assertIn('"stair-climb": FIXED_WIDE', (ROOT / "src/templates/race/spec.ts").read_text())


class VoiceoverMixTests(unittest.TestCase):
    """Owner, Dec 10 2026: spoken ElevenLabs lines on the 9 PM Discipline candidate; the music ducks under speech, the
    20–22 s Fear/Doubt squeeze and the 33–35 s clash stay clear, and every committed clip carries a commercial licence."""

    def setUp(self):
        self.fx = json.loads((ROOT / "config/fixtures/stairs-discipline-distraction.json").read_text())
        self.vo = self.fx["race"]["voiceover"]

    def test_lines_and_clips(self):
        self.assertEqual([l["text"] for l in self.vo], ["Distraction always has an offer.", "You don't have to take it.", "Just take the next step."])
        self.assertEqual(rs.voiceover_failures(self.fx), [])
        for l in self.vo:
            self.assertTrue(l["licence"].startswith("commercial:"))
            self.assertEqual(l["voice"], "kqVT88a5QfII1HNAEPTJ")
            from mutagen.mp3 import MP3
            dur = MP3(str(ROOT / "public/voiceovers" / l["file"])).info.length
            self.assertLess(abs(dur - l["dur"]), 0.06, l["file"])

    def test_protected_beats_clear(self):
        for l in self.vo:
            a, b = l["at"], l["at"] + l["dur"]
            for lo, hi in ((19.3, 21.3), (32.3, 34.9), (35.25, 36.2)):  # squeeze, clash → finish, end prompt (video s, after the 0.7 s trim)
                self.assertTrue(b + 0.4 <= lo or a >= hi, (l["text"], lo, hi))
            self.assertTrue(b <= 3.0 or a >= 3.0)  # the door-shut clank at 3.0 s is not covered

    def test_failures_caught(self):
        bad = json.loads(json.dumps(self.fx))
        bad["race"]["voiceover"][1]["at"] = 2.5
        self.assertTrue(rs.voiceover_failures(bad))
        bad = json.loads(json.dumps(self.fx))
        bad["race"]["voiceover"][0]["licence"] = "free"
        self.assertTrue(rs.voiceover_failures(bad))
        bad = json.loads(json.dumps(self.fx))
        bad["race"]["voiceover"][0]["file"] = "missing.mp3"
        self.assertTrue(rs.voiceover_failures(bad))

    def test_duck_and_licence_wiring(self):
        src = (ROOT / "src/templates/race/RaceStudio.tsx").read_text()
        self.assertIn("duckGain(frame, r.voiceover ?? [], fps)", src)
        self.assertIn("export const DUCK = 0.3", src)
        self.assertIn("staticFile(`voiceovers/${l.file}`)", src)
        gen = (ROOT / "scripts/auto-generate-daily.py").read_text()
        self.assertIn("race_studio.voiceover_failures(video)", gen)
        self.assertIn("vo_lic or 'commercial:no-voice'", gen)


class DisciplineContactCameraTests(unittest.TestCase):
    """Codex QA FAIL of PR #58 (fecb9d4, Dec 10): grabber palms 48–51 px off him, no Fear/Doubt grip, clash palms 22 / 42 px off
    DISTRACTION's torso, and no source-matched push-ins (i5G0qYx9_kY, measured by Codex / Gemini)."""

    @classmethod
    def setUpClass(cls):
        cls.res = run_bundled(f"""
import {{ _stairsTest as T }} from "{(ROOT / RACE_DIR / 'Stairs.tsx').as_posix()}";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig.tsx').as_posix()}";
import {{ cameraKeyAt }} from "{(ROOT / RACE_DIR / 'spec.ts').as_posix()}";
const segd = (p: number[], a: number[], b: number[]) => {{ const dx = b[0]-a[0], dy = b[1]-a[1], u = Math.max(0, Math.min(1, ((p[0]-a[0])*dx + (p[1]-a[1])*dy)/(dx*dx+dy*dy))); return Math.hypot(p[0]-a[0]-u*dx, p[1]-a[1]-u*dy); }};
const fx: any = {json.dumps(json.loads((ROOT / "config/fixtures/stairs-discipline-distraction.json").read_text())["race"])};
const grab: number[] = [], sq: number[] = [], clash: number[] = [], z: number[] = [];
for (let f = Math.round(8.4 * 60); f < Math.round(11.5 * 60); f++) {{ const s = f / 60, h = joints(T.heroPose(s));
  const body = [[h.hip, h.sh], [h.aB.e, h.aB.h], [h.sh, h.aB.e]];
  for (const k of [0, 1] as const) {{ const g = joints(T.grabberPose(s, k).pose); for (const p of [g.aF.h, g.aB.h]) grab.push(Math.min(...body.map(([a, b]) => segd(p, a, b)))); }} }}
for (let f = Math.round(20.5 * 60); f <= Math.round(22.2 * 60); f++) {{ const s = f / 60, h = joints(T.heroPose(s));
  for (const k of [0, 1] as const) {{ const a: any = T.shadowArm(s, k); sq.push(a ? Math.min(segd(a.h, h.hip, h.sh), segd(a.h, h.sh, h.aF.e)) : 999); }} }}
for (let f = 2001; f < Math.round(34.5 * 60); f++) {{ const s = f / 60, h = joints(T.heroPose(s)), o = joints(T.foilPose(s));
  clash.push(segd(h.aF.h, o.hip, o.sh), segd(h.aB.h, o.hip, o.sh)); }}
for (let f = 0; f <= Math.round(36.2 * 60); f++) {{ const c = cameraKeyAt(fx, f / 60); z.push(c ? c.z : 1); }}
const tor = [20.0, 21.0, 22.9].map((s) => T.heroPose(s).torso);
console.log(JSON.stringify({{ grab: Math.max(...grab), sq: Math.max(...sq), clash: Math.max(...clash), z, tor }}));
""")

    def test_hands_on_body(self):
        self.assertLess(self.res["grab"], 3)   # 8.4–11.5 s: both grabbers' palms on his wrist / forearm / back
        self.assertLess(self.res["sq"], 4)     # 20.5–22.2 s: FEAR / DOUBT hands on his back / shoulder
        self.assertLess(self.res["clash"], 1)  # 33.35 s (f2001) → 34.5 s: both palms on DISTRACTION's torso

    def test_weight_shift_and_release(self):
        t0, t1, t2 = self.res["tor"]
        self.assertEqual(t0, 10)
        self.assertLess(t1, 0)          # pulled back against the planted foot
        self.assertAlmostEqual(t2, 10)  # released, climbing again

    def test_source_matched_push_ins(self):
        z = self.res["z"]
        at = lambda s: z[round(s * 60)]
        self.assertEqual(at(19.0), 1); self.assertAlmostEqual(at(19.8), 1.85); self.assertEqual(at(21.15), 1)
        self.assertEqual(at(31.9), 1); self.assertAlmostEqual(at(32.65), 1.5); self.assertAlmostEqual(at(33.175), 1.6, places=3); self.assertEqual(at(33.9), 1)
        self.assertLessEqual(max(abs(a - b) for a, b in zip(z, z[1:])), 0.055)  # eased, no jumps
        fx = json.loads((ROOT / "config/fixtures/stairs-discipline-distraction.json").read_text())
        self.assertEqual(rs.camera_key_failures(fx), [])
        no_ref = {k: v for k, v in fx.items() if k != "reference"}
        self.assertTrue(rs.camera_key_failures(no_ref))


class DisciplineQaRoundThreeTests(unittest.TestCase):
    """Codex QA FAIL of PR #58 at 8e88520: raw mix clipped on the opening hit, the phone pop masked "take", the orb crossed his
    face at the clash, and DISTRACTION left the x 100–880 column in the Fear/Doubt push-in."""

    @classmethod
    def setUpClass(cls):
        cls.res = run_bundled(f"""
import {{ _stairsTest as T, stairs }} from "{(ROOT / RACE_DIR / 'Stairs.tsx').as_posix()}";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig.tsx').as_posix()}";
import {{ cameraKeyAt }} from "{(ROOT / RACE_DIR / 'spec.ts').as_posix()}";
import {{ mixGain }} from "{(ROOT / RACE_DIR / 'RaceStudio.tsx').as_posix()}";
const r: any = {json.dumps(json.loads((ROOT / "config/fixtures/stairs-discipline-distraction.json").read_text())["race"])};
let L = 9999, R = -9999, dmin = 9999, off = 9999;
for (let f = Math.round(19.75 * 60); f <= Math.round(21.8 * 60); f++) {{ const s = f / 60, c = cameraKeyAt(r, T.videoTime(r, s)) ?? {{ x: 540, y: 850, z: 1 }};
  const X = (x: number) => 540 + (x - c.x) * c.z, j = joints(T.foilPose(s)), h = joints(T.heroPose(s));
  if (s >= 20.2 && s <= 21.0) for (const p of [j.head, j.sh, j.hip, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft, T.orbAt(s)]) off = Math.min(off, X(p[0] - 32));
  for (const p of [h.head, h.sh, h.hip, h.aF.h, h.aB.h, h.lF.ft, h.lB.ft]) {{ L = Math.min(L, X(p[0] - 12)); R = Math.max(R, X(p[0] + 12)); }}
  for (const k of [0, 1] as const) {{ const sd = T.shadowAt(s, k), w = 110 * (sd.h / 300); if (sd.alpha > 0.3) {{ L = Math.min(L, X(sd.x - w / 2 - 8)); R = Math.max(R, X(sd.x + w / 2 + 8)); }} }} }}
for (let f = Math.round(32.0 * 60); f <= Math.round(34.6 * 60); f++) {{ const s = f / 60, h = joints(T.heroPose(s)), o = T.orbAt(s); dmin = Math.min(dmin, Math.hypot(o[0] - h.head[0], o[1] - h.head[1])); }}
const sfx = (stairs as any).sfx(r).map((x: any) => [x.name, x.at / 30, x.volume]);
console.log(JSON.stringify({{ L, R, off, dmin, sfx, gain: [mixGain(r), mixGain({{}})] }}));
""")

    def test_push_in_stages_the_foil_offstage(self):
        # owner via Codex (Dec 10): a visibly closer Fear/Doubt push-in; the hero, FEAR and DOUBT stay inside x 100–880 on every
        # frame 19.75–21.8 s, and DISTRACTION + its orb (with their glow) are fully off the right edge through the 20.2–21.0 hold
        self.assertGreaterEqual(self.res["L"], 100)
        self.assertLessEqual(self.res["R"], 880)
        self.assertGreaterEqual(self.res["off"], 1080)

    def test_orb_clear_of_face(self):
        self.assertGreater(self.res["dmin"], 60)  # head ≈ 27 px + orb 15 px + glow

    def test_cues_under_speech_softened_contact_cues_kept(self):
        vo = json.loads((ROOT / "config/fixtures/stairs-discipline-distraction.json").read_text())["race"]["voiceover"]
        inside = lambda t: any(l["at"] - 0.1 <= t <= l["at"] + l["dur"] + 0.1 for l in vo)
        pop = [x for x in self.res["sfx"] if x[0] == "soft-pop" and abs(x[1] - 12.3) < 0.05][0]  # the 13.0 s scene pop plays at 12.3 s after the trim
        self.assertAlmostEqual(pop[2], 0.4 * 0.3)
        for name, t, v in self.res["sfx"]:
            if name in ("clank", "crash", "deep-hit", "air-whoosh", "whoosh") and not inside(t):
                self.assertGreaterEqual(v, 0.3, (name, t))

    def test_voiced_mix_headroom(self):
        self.assertEqual(self.res["gain"], [0.5, 1])


class DisciplineCloseUpFaceTests(unittest.TestCase):
    """Codex QA FAIL of PR #58 at ffaff61 (from the exported ba6ef4c MP4, f1233 = 20.55 s): DOUBT's forearm crossed DISCIPLINE's
    face (~20.30–22.35 s) and the DISCIPLINE pill covered DOUBT's left eye (~20.08–22.65 s). Checked on every 60 fps frame of the
    whole close-up window 19.75–22.7 s, approach to release."""

    def test_no_arm_across_his_face_and_pill_clear_of_eyes(self):
        res = run_bundled(f"""
import {{ _stairsTest as T }} from "{(ROOT / RACE_DIR / 'Stairs.tsx').as_posix()}";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig.tsx').as_posix()}";
const segd = (p: number[], a: number[], b: number[]) => {{ const dx = b[0]-a[0], dy = b[1]-a[1], u = Math.max(0, Math.min(1, ((p[0]-a[0])*dx + (p[1]-a[1])*dy)/(dx*dx+dy*dy))); return Math.hypot(p[0]-a[0]-u*dx, p[1]-a[1]-u*dy); }};
const r: any = {{ racers: [{{ name: "DISCIPLINE", winner: true }}, {{ name: "DISTRACTION" }}] }};
let arm = 9999, eye = 9999, face = 9999;
for (let f = Math.round(19.75 * 60); f <= Math.round(22.7 * 60); f++) {{ const s = f / 60, h = joints(T.heroPose(s)), hr = 29 * h.s;
  for (const k of [0, 1] as const) {{ const a: any = T.shadowArm(s, k); if (a) arm = Math.min(arm, segd(h.head, a.sh, a.el) - hr - 7.5, segd(h.head, a.el, a.h) - hr - 7.5); }}
  const L = T.pills(r, s), w = T.pillW("DISCIPLINE"), b = [L.hero.x - w / 2, L.hero.y - 40, L.hero.x + w / 2, L.hero.y - 2];
  const gap = (x: number, y: number) => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3]));
  for (const k of [0, 1] as const) {{ const sd = T.shadowAt(s, k); if (sd.alpha < 0.05 || sd.h < 40) continue; const ww = 110 * sd.h / 300;
    for (const ex of [sd.x - ww * 0.12, sd.x + ww * 0.12]) eye = Math.min(eye, gap(ex, sd.G - sd.h * 0.74)); }}
  face = Math.min(face, gap(h.head[0], h.head[1]) - hr); }}
console.log(JSON.stringify({{ arm, eye, face }}));
""")
        self.assertGreater(res["arm"], 8)    # both arms (stroke included) stay clear of his head disc
        self.assertGreater(res["eye"], 20)   # his pill never reaches FEAR's or DOUBT's eyes
        self.assertGreater(res["face"], 8)   # nor his own face


class DisciplineTrimAndFoilFadeTests(unittest.TestCase):
    """Owner pacing note (Dec 10): ~0.5–1.0 s faster, only the quiet climb after the TV lands; Codex QA FAIL of 7159132: the
    offstage orb flashed clipped at the right edge on the Fear/Doubt push-in's entry (f1201–1207) and return (f1269–1280)."""

    @classmethod
    def setUpClass(cls):
        cls.fx = json.loads((ROOT / "config/fixtures/stairs-discipline-distraction.json").read_text())
        cls.res = run_bundled(f"""
import {{ _stairsTest as T, foilVis }} from "{(ROOT / RACE_DIR / 'Stairs.tsx').as_posix()}";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig.tsx').as_posix()}";
import {{ cameraKeyAt }} from "{(ROOT / RACE_DIR / 'spec.ts').as_posix()}";
const r: any = {json.dumps(json.loads((ROOT / "config/fixtures/stairs-discipline-distraction.json").read_text())["race"])};
let clipped = 0, worst = 0, speed = 0, back = 0;
for (let f = 0; f <= Math.round(r.seconds * 60); f++) {{ const t = f / 60, s = T.sceneTime(r, t);
  if (f > 0) speed = Math.max(speed, (s - T.sceneTime(r, (f - 1) / 60)) * 60);
  back = Math.max(back, Math.abs(T.videoTime(r, s) - t));
  const c = t < 25 ? cameraKeyAt(r, t) : null; if (!c) continue;
  const v = foilVis(r, t, s), j = joints(T.foilPose(s)), o = T.orbAt(s);
  const right = 540 + (Math.max(j.head[0] + 29, j.sh[0], j.hip[0], j.aF.h[0], j.aB.h[0], o[0] + 15) + 18 - c.x) * c.z;
  if (v > 0.01) worst = Math.max(worst, right);
  if (v > 0.01 && right > 1040) clipped++; }}
console.log(JSON.stringify({{ clipped, worst, speed, back, s0: T.sceneTime(r, 5.8), s1: T.sceneTime(r, 7.2), land: T.videoTime(r, T.B.tvHit + T.TV_FALL), grab: T.videoTime(r, T.B.pull), hit: T.videoTime(r, T.B.clash + 0.35) }}));
""")

    def test_foil_never_shows_clipped(self):
        self.assertEqual(self.res["clipped"], 0)
        self.assertLessEqual(self.res["worst"], 935)  # any visible part of the fading foil stays ≥ 145 px inside the frame

    def test_trim_is_local_and_eased(self):
        r = self.fx["race"]
        self.assertEqual(r["trim"], [5.8, 7.9, 0.7])
        self.assertAlmostEqual(r["seconds"], 36.2)
        self.assertTrue(abs(r["seconds"] - self.fx["reference"]["seconds"]) <= rs.REF_TOL)
        self.assertAlmostEqual(self.res["s0"], 5.8); self.assertAlmostEqual(self.res["s1"], 7.9)
        self.assertLess(self.res["speed"], 1.8)       # the quiet climb runs at most ~1.75× at its middle, 1× at both ends
        self.assertLess(self.res["back"], 1e-6)        # video ↔ scene time round-trips exactly
        self.assertAlmostEqual(self.res["land"], 5.7)  # opening, door and TV untouched
        self.assertAlmostEqual(self.res["grab"], 7.3)  # the first grab and everything after play 0.7 s earlier
        self.assertAlmostEqual(self.res["hit"], 32.65)


class ResultsDisciplineTests(unittest.TestCase):
    """1 PM Dec 11 voiced reference pin (Gemini 10:16 AM script approval): Results Come From Discipline (3bj8Bg38Orw)."""
    FIX = ROOT / "config/fixtures/results-discipline-not-luck.json"

    def test_the_pin_points_at_the_voiced_fixture_and_passes_its_checks(self):
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual(pins["20261211-08"]["fixture"], "config/fixtures/results-discipline-not-luck.json")
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["race"]["layout"], v["race"]["seconds"], v["reference"]), ("street-montage", 31.9, {"id": "3bj8Bg38Orw", "seconds": 31.88}))
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v), [])
        self.assertEqual(v["race"]["end_prompt"], "")  # no moral / prompt card (Codex handoff)

    def test_hook_guard_adam_line_one_lands_inside_one_to_three_seconds(self):
        v = json.loads(self.FIX.read_text())
        vo = v["race"]["voiceover"]
        self.assertEqual([l["voice"] for l in vo], ["pNInz6obpgDQGcFmaJgB"] * 4)  # Adam
        self.assertTrue(all(l["licence"] == "commercial:starter" for l in vo))
        self.assertTrue(1.0 <= vo[0]["at"] and vo[0]["at"] + vo[0]["dur"] <= 3.4)
        self.assertEqual([l["text"] for l in vo], ["They only see what you drive.", "They don't see when you start.",
                                                   "Especially on the days you want to stop.", "That's the part they miss."])

    def test_car_and_red_signal_are_on_screen_at_frame_zero_and_the_cut_is_at_12_5(self):
        src = (ROOT / "src/templates/race/Results.tsx").read_text()
        self.assertIn("export const CUT = 12.5, END = 31.9, FINAL = 30.5;", src)
        self.assertIn("return lerp(440, STOP_X,", src)  # the car's front is already well inside the frame at 0
        self.assertIn("export const GREEN_AT = 9.4;", src)  # red until 9.4 s, green again at the callback


class ShredderTests(unittest.TestCase):
    """The Shredder (hFXSsazuXYw, 41.80 s) — Codex Dec 11 [READY FOR CLAUDE CODE | THE SHREDDER — MEASURED BUILD HANDOFF]."""
    FIX = ROOT / "config/fixtures/shredder-who-gets-out.json"

    def test_the_fixture_matches_the_reference_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["race"]["layout"], v["race"]["seconds"], v["reference"]), ("shredder-lanes", 41.8, {"id": "hFXSsazuXYw", "seconds": 41.8}))
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v), [])
        self.assertEqual((v["race"]["header"], v["race"]["end_prompt"]), ("FIND THE EXIT", "WHO STAYED SHARP?"))

    def test_six_adam_lines_sit_inside_codex_cue_windows_and_clear_the_last_frame(self):
        vo = json.loads(self.FIX.read_text())["race"]["voiceover"]
        windows = [(0.2, 2.8), (7.1, 9.9), (13.9, 16.9), (22.7, 25.2), (27.85, 30.8), (38.8, 41.4)]  # VO 5 after blue clears the door (Codex preflight)
        self.assertEqual([l["voice"] for l in vo], ["pNInz6obpgDQGcFmaJgB"] * 6)
        self.assertTrue(all(l["licence"] == "commercial:starter" for l in vo))
        for l, (a, b) in zip(vo, windows):
            self.assertTrue(a <= l["at"] and l["at"] + l["dur"] <= b, l["text"])
        self.assertLess(vo[-1]["at"] + vo[-1]["dur"], 2507 / 60)

    def test_lanes_finish_order_and_beats_follow_the_handoff(self):
        src = (ROOT / "src/templates/race/Shredder.tsx").read_text()
        self.assertIn('export const NAMES = ["MADNESS", "OBSESSION", "DISCIPLINE", "MOTIVATION"] as const;', src)
        self.assertIn("export const LANE_TOP = [430, 765, 1100, 1435] as const;", src)
        self.assertIn("export const EXIT = { obs: 26.7, dis: 27.6, mot: 31.05 } as const;", src)  # red 1st, blue 2nd, yellow 3rd (source brackets)
        self.assertEqual(next(r["name"] for r in json.loads(self.FIX.read_text())["race"]["racers"] if r.get("winner")), "OBSESSION")
        self.assertIn("export const RAM1 = 13.5, RAM2 = 18.5;", src)
        self.assertIn("BURST = 36.8, CLEAR = 39.3", src)
        # Codex re-QA (f06803b): rank tags sit on a fixed anchor clear of the doorway, legible on their first frame, and EXIT
        # stays on the door
        self.assertIn("export const RANK_TAG = { x: 695, dy: 30 } as const;", src)
        self.assertNotIn("RankBadge", src)
        self.assertIn("const doorDuck", src)
        self.assertIn('"shredder-lanes": FIXED_WIDE', (ROOT / "src/templates/race/spec.ts").read_text())

    def test_the_9_pm_pin_points_at_the_voiced_fixture(self):
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual(pins["20261211-16"]["fixture"], "config/fixtures/shredder-who-gets-out.json")


class SnakePitTests(unittest.TestCase):
    """Who Climbs Out Of The Snake Pit (6ihRQA-FeJA, 35.9667 s) — Codex Dec 11 [READY FOR CLAUDE CODE | TESTING | SNAKE PIT — MEASURED BUILD HANDOFF]."""
    FIX = ROOT / "config/fixtures/snake-pit-who-reaches-rim.json"

    def test_the_fixture_matches_the_reference_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["race"]["layout"], v["race"]["seconds"], v["reference"]), ("snake-pit", 35.967, {"id": "6ihRQA-FeJA", "seconds": 35.9667}))
        self.assertEqual(round(v["race"]["seconds"] * 60), 2158)
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v), [])
        self.assertEqual((v["race"]["header"], v["race"]["end_prompt"], v["upload_meta"]["title"]), ("WHO REACHES THE RIM FIRST?", "WHICH WOULD YOU CHOOSE?", "Who Reaches the Rim First? #shorts"))
        # the reference's result: red reaches the rim first, so history records OBSESSION; DISCIPLINE stays the drawn hero
        self.assertEqual([r["name"] for r in v["race"]["racers"] if r.get("winner")], ["OBSESSION"])

    def test_seven_adam_lines_are_audible_inside_codex_cue_windows_after_each_arrival(self):
        vo = json.loads(self.FIX.read_text())["race"]["voiceover"]
        windows = [(0.3, 2.0), (3.15, 5.9), (9.3, 12.0), (16.0, 18.9), (22.3, 25.4), (31.45, 33.3), (34.05, 35.6)]
        self.assertEqual([l["voice"] for l in vo], ["pNInz6obpgDQGcFmaJgB"] * 7)
        self.assertTrue(all(l["licence"] == "commercial:starter" for l in vo))
        for l, (a, b) in zip(vo, windows):
            pad = 0.08  # each clip keeps 0.08 s of air before the first word
            self.assertTrue(a <= l["at"] + pad and l["at"] + l["dur"] <= b, l["text"])
        self.assertGreater(vo[5]["at"] + 0.08, 31.3)  # "Red reached the rim first." after red tops out
        self.assertGreater(vo[6]["at"] + 0.08, 33.75)  # "Discipline made it too." after DISCIPLINE tops out
        self.assertLessEqual(vo[-1]["at"] + vo[-1]["dur"], 35.967 - 0.5)

    def test_columns_counters_and_arrivals_follow_the_handoff(self):
        src = (ROOT / "src/templates/race/SnakePit.tsx").read_text()
        self.assertIn('export const NAMES = ["MOTIVATION", "DISCIPLINE", "OBSESSION", "MADNESS"] as const;', src)
        self.assertIn("export const COL_X = [100, 297, 494, 691] as const;", src)
        self.assertIn("export const COL_W = 190, TOP = 430, BOT = 1720, RIM = 640;", src)
        self.assertIn("export const ARRIVE = { obs: 31.3, dis: 33.75 } as const;", src)
        self.assertIn("export const POSSESSED_AT = 24.0, TRANSFORM = 21.5;", src)
        self.assertIn('"snake-pit": FIXED_WIDE', (ROOT / "src/templates/race/spec.ts").read_text())

    def test_one_arrival_event_counter_contact_and_cue_with_a_blended_reach(self):
        # Codex preflight on 84f574c: 120 m only from the contact frame (F1878 red / F2025 blue), the reach blended over 9 frames
        src = (ROOT / "src/templates/race/SnakePit.tsx").read_text()
        self.assertIn("Math.min(arrived(k, t) ? 120 : 119,", src)
        self.assertIn("const frameOf = (t: number) => Math.round(t * 60);", src)
        self.assertIn("export const REACH = 0.15, SUPPORT = 0.12, HAUL = 0.6;", src)
        self.assertEqual((round(31.3 * 60), round(33.75 * 60)), (1878, 2025))
        self.assertIn('q("chime", ARRIVE.dis, 0.28)', src)  # DISCIPLINE's softer cue, no second winner burst
        self.assertIn("<SoftArrive x={c} y={LIP} t={t} at={ARRIVE.dis} />", src)
        self.assertNotIn("at={fr(ARRIVE.dis)}", src)

    def test_every_sampled_counter_in_the_handoff_is_a_height_key(self):
        src = (ROOT / "src/templates/race/SnakePit.tsx").read_text()
        rows = re.findall(r"^  \[(\[[^\n]*\]),$", src.split("export const HEIGHTS")[1].split("];")[0] + "\n", re.M)
        keys = [dict((float(a), float(b)) for a, b in re.findall(r"\[([\d.]+), ([\d.]+)\]", r)) for r in rows]
        self.assertEqual(len(keys), 4)
        samples = {4.5: (19, 10, 14, 9), 8.5: (19, 28, 40, 0), 13.0: (45, 47, 59, 0), 17.5: (45, 60, 52, 31), 20.0: (54, 67, 52, 54),
                   24.0: (35, 89, 72, 62), 27.6: (36, 104, 98, 97), 30.8: (37, 113, 116, 58), 31.5: (37, 115, 120, 58), 33.75: (37, 120, 120, 58)}
        for t, vals in samples.items():
            for k, v in enumerate(vals):
                got = keys[k].get(t, None)
                if got is None:  # held after the last key (the two that reached the rim)
                    got = keys[k][max(x for x in keys[k] if x <= t)]
                self.assertEqual(got, v, (t, k))
        self.assertEqual((keys[2][31.1], keys[2][31.3]), (119, 120))

    def test_every_climber_keeps_10px_inside_its_column_and_madness_inverts_tucked_and_supported(self):
        """Codex master QA on c8e6a5f: MADNESS's un-tucked spin clipped the fourth column at F1166–1170 / F1212–1217. On every
        60 fps frame after the cut each silhouette (head, torso, limbs, turned round its pivot) keeps >= 10 px inside its
        column; through the inversion one hand stays planted on its hold and no joint moves > 21 px per frame."""
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ figure, INV }} from "{D}/SnakePit.tsx";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig').as_posix()}";
const COL_X = [100, 297, 494, 691], s = 0.72, worst = [99, 99, 99, 99];
let grip: number[][] = [], move = 0;
const world = (k: number, f: number) => {{
  const fig = figure(k, f / 60), j = joints(fig.pose), pv = fig.pivot ?? [j.hip[0], j.hip[1] - 40], a = (fig.spin * Math.PI) / 180;
  const rot = (p: number[]) => {{ const dx = p[0] - pv[0], dy = p[1] - pv[1]; return [pv[0] + dx * Math.cos(a) - dy * Math.sin(a), pv[1] + dx * Math.sin(a) + dy * Math.cos(a)]; }};
  return {{ fig, pts: [[j.head, 22 * s], [j.sh, 9.5 * s], [j.hip, 9.5 * s], ...[j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft].map((p) => [p, 7.5 * s])].map(([p, r]: any) => [rot(p), r]) }};
}};
for (let k = 0; k < 4; k++) for (let f = 132; f < 2158; f++) {{
  const {{ pts }} = world(k, f);
  for (const [q, r] of pts as any) worst[k] = Math.min(worst[k], q[0] - r - COL_X[k], COL_X[k] + 190 - q[0] - r);
}}
for (let f = Math.round(INV.turn[0] * 60); f <= Math.round(INV.turn[3] * 60); f++) {{ const w = world(3, f); if (w.fig.spin > 0) grip.push(w.pts[4][0] as number[]); }}
for (let f = 1100; f < 1300; f++) {{
  const a = world(3, f).pts, b = world(3, f + 1).pts;
  move = Math.max(move, ...a.map((p: any, i: number) => Math.hypot(b[i][0][0] - p[0][0], b[i][0][1] - p[0][1])));
}}
const spread = Math.max(...grip.map((g) => Math.hypot(g[0] - grip[0][0], g[1] - grip[0][1])));
console.log(JSON.stringify({{ worst, spread, move, spin: [1166, 1168, 1214].map((f) => figure(3, f / 60).spin) }}));
""")
        self.assertTrue(all(w >= 10 for w in res["worst"]), res["worst"])
        self.assertLess(res["spread"], 0.5, res)  # the planted hand never leaves its hold
        self.assertLessEqual(res["move"], 21, res)
        self.assertTrue(all(60 < a < 150 for a in res["spin"]), res)  # the horizontal phases are still there (folded)

    def test_the_3_am_pin_points_at_the_voiced_fixture(self):
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual(pins["20261211-22"]["fixture"], "config/fixtures/snake-pit-who-reaches-rim.json")


class CrushingRoomTests(unittest.TestCase):
    """Who Escapes The Crushing Room? (VRhF6urKiXs, 35.0 s) — Codex Dec 12 [CODEX SOURCE MEASUREMENTS] 6:32 AM PKT + [CODEX HANDOFF |
    TONIGHT + OVERNIGHT READINESS] 1:49 PM PKT: four stacked chambers, the hero's exit and the rescue kept as separate beats,
    Adam by 0.30 s, the heavy phonk pool, no joint ever popping between frames."""
    FIX = ROOT / "config/fixtures/crushing-room-who-finds-a-way.json"

    def test_the_fixture_matches_the_reference_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["race"]["layout"], v["race"]["seconds"], v["reference"]), ("crushing-room", 35.5, {"id": "VRhF6urKiXs", "seconds": 35.0}))
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v) + rs.music_pool_failures(v), [])
        self.assertEqual(upload_meta.validate_race(v["upload_meta"]), [])
        self.assertEqual((v["race"]["end_prompt"], v["upload_meta"]["title"]), ("WOULD YOU GO BACK?", "Who Finds a Way Out? #shorts"))
        self.assertEqual([r["name"] for r in v["race"]["racers"]], ["MADNESS", "OBSESSION", "DISCIPLINE", "MOTIVATION"])
        self.assertEqual([r["name"] for r in v["race"]["racers"] if r.get("winner")], ["DISCIPLINE"])  # the hero

    def test_adam_speaks_from_frame_zero_without_overlaps(self):
        v = json.loads(self.FIX.read_text())
        vo = v["race"]["voiceover"]
        self.assertEqual(len(vo), 14)
        self.assertEqual({l["voice"] for l in vo}, {"pNInz6obpgDQGcFmaJgB"})
        self.assertTrue(all(l["licence"] == "commercial:starter" and (ROOT / "public/voiceovers" / l["file"]).exists() for l in vo))
        self.assertLessEqual(vo[0]["at"], 0.30)
        # owner VO pickups (Dec 12, 10:26 PM PKT) + Codex VO recheck (10:22 PM): no spoken roll call, short action cues instead;
        # DISCIPLINE named on every subject switch; the rescue named as the hands lock; "Both are safe." replaces the overstated exit
        self.assertEqual([l["text"] for l in vo], [
            "The walls closed in.", "They pushed back.", "The walls kept closing.", "Pushing back wasn't working.", "Motivation gave up.",
            "Discipline stopped pushing and looked down.", "Madness lost his mind.", "Discipline worked the hatch loose and dropped through.",
            "Madness charged the spikes.", "Discipline got out first.", "Obsession smashed through the wall.",
            "Motivation was still trapped.", "Discipline grabbed Motivation's hand.", "Both are safe."])
        self.assertFalse(any(" he " in f" {l['text'].lower()} " or "together" in l["text"].lower() for l in vo))
        self.assertTrue(all(a["at"] + a["dur"] + 0.3 <= b["at"] + 1e-9 for a, b in zip(vo, vo[1:])))
        at = {l["text"]: l["at"] for l in vo}
        self.assertLessEqual(abs(at["They pushed back."] + 0.157 - 2.25), 0.15)  # first word (after 0.157 s of the clip's own lead-in)
        self.assertTrue(16.6 <= at["Discipline worked the hatch loose and dropped through."] + 0.671 <= 17.8)  # "worked" while the lid opens
        self.assertTrue(18.35 <= at["Discipline worked the hatch loose and dropped through."] + 1.832 <= 18.9)  # "dropped" on the drop
        self.assertTrue(20.4 <= at["Madness charged the spikes."] + 0.83 <= 21.0)  # "charged" on the leap / kick (20.4 / 20.75)
        self.assertTrue(abs(at["Discipline got out first."] + 0.781 - 23.2) <= 0.35)  # "got out" on the 1ST badge (23.2)
        self.assertTrue(30.55 <= at["Discipline grabbed Motivation's hand."] + 0.685 <= 31.95)  # "grabbed" between the clasp and the end of the lift
        self.assertTrue(32.1 <= at["Both are safe."] and at["Both are safe."] + 1.28 <= 34.55)  # under BOTH SAFE / SAVED, before the prompt
        gaps = [b["at"] - (a["at"] + a["dur"]) for a, b in zip(vo, vo[1:])]
        self.assertLessEqual(max(gaps), 1.1)  # no dead air between lines
        scene = read(f"{RACE_DIR}/CrushingRoom.tsx")
        self.assertEqual(json.loads(scene.split("export const VO_WINDOWS: [number, number][] = ")[1].split(";")[0]),
                         [[l["at"], round(l["at"] + l["dur"], 2)] for l in vo])

    def test_music_is_the_heavy_phonk_pool_in_one_pass(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["audio"], v["race"]["music"]["track"]), ("phonk-heavy-3.mp3", "phonk-heavy-3.mp3"))
        self.assertNotIn(v["audio"], rs.RETIRED_TRACKS)
        self.assertGreaterEqual(v["race"]["music"]["loop_s"], v["race"]["seconds"])

    def test_layout_is_registered_and_pinned_to_one_slot(self):
        self.assertIn('"crushing-room": crushingRoom', read(f"{RACE_DIR}/RaceStudio.tsx"))
        self.assertIn('"crushing-room": FIXED_WIDE', read(f"{RACE_DIR}/spec.ts"))
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual([k for k, v in pins.items() if v.get("fixture", "").endswith("crushing-room-who-finds-a-way.json")], ["20261212-22"])

    def test_figures_stay_in_the_column_and_never_pop(self):
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ madness, obsession, discipline, motivation, BEAT, END }} from "{D}/CrushingRoom.tsx";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig').as_posix()}";
const pts = (p: any) => {{ const j = joints(p); return [j.head, j.sh, j.hip, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft]; }};
const SW = [0, 1, 2, 5, 6, 3, 4, 9, 10, 7, 8];
const F = [madness, obsession, discipline, motivation];
let lo = 1e9, hi = -1e9, move = 0; const prev: any[] = [null, null, null, null];
for (let f = 0; f < Math.round(END * 60); f++) {{
  const t = f / 60;
  F.forEach((fn, k) => {{
    const fig = fn(t);
    if (fig.hide || (k === 1 && t > BEAT.burst)) {{ prev[k] = null; return; }} // OBSESSION leaves through its hole
    const ps = pts(fig.pose);
    for (const q of ps) {{ lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); }}
    if (prev[k]) {{
      const m = (perm: number[]) => Math.max(...ps.map((q: number[], i: number) => Math.hypot(q[0] - prev[k][perm[i]][0], q[1] - prev[k][perm[i]][1])));
      move = Math.max(move, Math.min(m([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), m(SW)));
    }}
    prev[k] = ps;
  }});
}}
console.log(JSON.stringify({{ lo, hi, move }}));
""")
        self.assertGreaterEqual(res["lo"], 100, res)
        self.assertLessEqual(res["hi"], 880, res)
        self.assertLessEqual(res["move"], 42, res)  # px per 60 fps frame: the drop, the kick and the climb-out are the fastest moves

    def test_the_hands_lock_before_the_lift(self):
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ discipline, motivation, BEAT, PANEL_H, CONTACT }} from "{D}/CrushingRoom.tsx";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig').as_posix()}";
let worst = 0;
for (let f = Math.ceil(BEAT.clasp * 60) + 3; f <= Math.floor(31.3 * 60); f++) {{
  const t = f / 60, h = joints(discipline(t).pose).aF.h, m = joints(motivation(t).pose).aF.h;
  worst = Math.max(worst, Math.hypot(h[0] - m[0], h[1] - PANEL_H - m[1]));
}}
console.log(JSON.stringify({{ worst }}));
""")
        self.assertLessEqual(res["worst"], 14, res)  # hero hand (its world is one room lower) and MOTIVATION's hand stay together

    def test_the_whole_scene_is_the_baked_full_3d_layer(self):
        # owner Dec 12 11:57 AM PKT: full 3D cast and world; production only plays the bake (no WebGL, no SVG fighters / set)
        scene = read(f"{RACE_DIR}/CrushingRoom.tsx")
        self.assertIn('export const SCENE_3D = "race/crushing-room-3d.mp4"', scene)
        self.assertIn("<OffthreadVideo src={staticFile(SCENE_3D)}", scene)
        for flat in ("<Racer", "<Stickman", "<Wall ", "<Room ", "<Hatch ", "<Corridor"):
            self.assertNotIn(flat, scene)
        three = read("rnd/tooling-benchmark/CrushingRoom3D.tsx")
        for shared in ("madness", "obsession", "discipline", "motivation", "closeOf", "lidAngle1", "lidAngle2", "VIEW", "motColour"):
            self.assertIn(shared, three.split('} from "../../src/templates/race/CrushingRoom";')[0])
        self.assertIn('id="rnd-crushing-room"', read("rnd/tooling-benchmark/Root.tsx"))
        layer = ROOT / "public/race/crushing-room-3d.mp4"
        self.assertTrue(layer.exists())
        if shutil.which("ffprobe"):
            out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                                  "stream=width,height,r_frame_rate,nb_read_packets", "-of", "json", str(layer)], capture_output=True, text=True, check=True)
            st = json.loads(out.stdout)["streams"][0]
            self.assertEqual((st["width"], st["height"], st["r_frame_rate"], int(st["nb_read_packets"])), (1080, 1920, "60/1", 2130))

    def test_codex_fixes_rescue_colour_drop_and_ending(self):
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ discipline, motivation, madness, motColour, VIEW, BEAT, PANEL_TOP, PANEL_H, G }} from "{D}/CrushingRoom.tsx";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig').as_posix()}";
// MOTIVATION stays grey until both feet are on the corridor floor (screen y = G(2)), then colour and SAVED start together
let greyUntil = 0, feetAtColour = 0;
for (let f = Math.round(29 * 60); f <= Math.round(33 * 60); f++) {{
  const t = f / 60, k = motColour(t).k, j = joints(motivation(t).pose);
  if (k > 0.98) greyUntil = t;
  if (Math.abs(t - BEAT.colour[0]) < 1 / 120) feetAtColour = Math.max(j.lF.ft[1], j.lB.ft[1]);
}}
// the drop: head and hips stay inside DISCIPLINE's own panel band the whole way through the hatch
let out = 0;
for (let f = Math.round(BEAT.drop[0] * 60); f <= Math.round(BEAT.drop[1] * 60); f++) {{
  const t = f / 60, j = joints(discipline(t).pose), v = VIEW(t);
  const qs = f === Math.round(BEAT.drop[1] * 60) ? [j.head, j.hip, j.lF.ft, j.lB.ft] : [j.head, j.hip]; // the feet once landed
  for (const q of qs) out = Math.max(out, PANEL_TOP[2] - (q[1] - v), (q[1] - v) - (PANEL_TOP[2] + PANEL_H));
}}
console.log(JSON.stringify({{ greyUntil, feetAtColour, rim: G(2), out, colour: BEAT.colour, saved: BEAT.saved, third: BEAT.third, prompt: BEAT.prompt,
  madGone: madness(BEAT.third).hide === true, drop: BEAT.drop, slide: BEAT.slide }}));
""")
        self.assertEqual(res["colour"][0], res["saved"])  # colour and SAVED together
        self.assertGreaterEqual(res["greyUntil"], 32.05, res)
        self.assertLessEqual(res["feetAtColour"], res["rim"] + 2, res)  # both feet up on the corridor floor
        self.assertLessEqual(res["out"], 0, res)  # never masked by the panel edge while crossing
        self.assertLessEqual(res["slide"][1], res["drop"][1] + 0.1, res)
        vo = json.loads(self.FIX.read_text())["race"]["voiceover"]
        dropped = next(l for l in vo if l["text"] == "Discipline worked the hatch loose and dropped through.")
        self.assertGreaterEqual(dropped["at"] + 2.442, res["drop"][1])  # "through" lands with the feet (the verb "dropped" is on the drop)
        self.assertTrue(res["madGone"], res)  # MADNESS is out before 3RD
        self.assertGreaterEqual(res["prompt"] - res["third"], 0.6, res)  # a readable rank beat before the prompt

    def test_codex_round2_tags_clear_heads_hands_and_each_other_and_legs_stay_above_the_floor(self):
        # Codex QA round 2 on 0178718: (1) a pill never covers or grazes a head (own head: clear of its glow + 2 px; in the
        # rescue, ≥ 20 px from DISCIPLINE's and MOTIVATION's heads and hands), pills ≥ 20 px apart; (2) the hero's knees and
        # feet never sink into the corridor floor during the prone / haul; (3) every pill (scaled pulse incl. stroke + glow)
        # stays inside the x 100–880 column on every frame
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ tagsAt, tagLayout, screenOf, discipline, END, BEAT, GC, LANE_Y }} from "{D}/CrushingRoom.tsx";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig').as_posix()}";
const bad: any[] = [];
for (let f = 0; f < Math.round(END * 60); f++) {{
  const t = f / 60, tags = tagsAt(t), rescue = t >= 29.6 && t <= 32.8;
  const box = tags.map(g => {{ const L = tagLayout(g); return [L.x0 - L.grow, L.y, L.x0 + L.total + L.grow, L.y + 46]; }});
  tags.forEach((g, i) => {{
    if ((g.dim ?? 1) < 0.05) return;
    const b = box[i];
    if (b[0] < 99.5 || b[2] > 880.5) bad.push(["column", f, g.name]);
    for (let k = 0; k < 4; k++) {{
      const sc = screenOf(k, t);
      if (sc.hide || (k !== i && !(rescue && k >= 2))) continue;
      const need = k === i ? 6 + 8 * (g.pulse ?? 0) + 2 : 20;
      const pts: [number, number, number][] = [[sc.head[0], sc.head[1], 14], ...(rescue && k >= 2 ? sc.hands.map(h => [h[0], h[1], 6] as [number, number, number]) : [])];
      for (const [x, y, r] of pts) {{
        const d = Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3])) - r;
        if (d < need) bad.push(["clear", f, g.name, k, Math.round(d)]);
      }}
    }}
  }});
  tags.forEach((g, i) => {{ // a lane pill's leader line passes ≥ 12 px from every other head and hand
    const L = tagLayout(g); if (!L.leader) return;
    const [p, q] = L.leader, vx = q[0] - p[0], vy = q[1] - p[1], ll = vx * vx + vy * vy || 1;
    for (let k = 0; k < 4; k++) {{
      const sc = screenOf(k, t); if (sc.hide) continue;
      (k === i ? sc.hands : [sc.head, ...sc.hands]).forEach((h, n) => {{
        const u = Math.max(0, Math.min(1, ((h[0] - p[0]) * vx + (h[1] - p[1]) * vy) / ll));
        if (Math.hypot(h[0] - p[0] - u * vx, h[1] - p[1] - u * vy) - (k !== i && n === 0 ? 17 : 6) < 12) bad.push(["leader", f, g.name, k]);
      }});
    }}
  }});
  for (let a = 0; a < 4; a++) for (let c = a + 1; c < 4; c++) {{
    if ((tags[a].dim ?? 1) < 0.05 || (tags[c].dim ?? 1) < 0.05) continue;
    const A = box[a], B = box[c];
    if (Math.max(B[0] - A[2], A[0] - B[2], B[1] - A[3], A[1] - B[3]) < 20) bad.push(["touch", f, a, c]);
  }}
}}
let sink = 0;
for (let f = Math.round(BEAT.prone[0] * 60); f <= Math.round(BEAT.lift[1] * 60); f++) {{
  const j = joints(discipline(f / 60).pose);
  for (const q of [j.lF.k, j.lB.k, j.lF.ft, j.lB.ft]) sink = Math.max(sink, q[1] - GC);
}}
const lanes = tagsAt(30.5).slice(2).map(g => tagLayout(g)).map(L => [Math.round(L.x0), Math.round(L.y), Math.round(L.x0 + L.total)]);
console.log(JSON.stringify({{ bad: bad.slice(0, 20), n: bad.length, sink, lanes, laneY: LANE_Y }}));
""")
        self.assertEqual(res["n"], 0, res["bad"])
        self.assertLessEqual(res["sink"], 3, res)  # knees and feet on (≤ 3 px into) the corridor floor
        dis, mot = res["lanes"]
        self.assertEqual((dis[1], mot[1]), (res["laneY"], res["laneY"]))  # both rescue pills in the fixed lane row
        self.assertLess(mot[2] + 20, dis[0])  # MOTIVATION left, DISCIPLINE right


class TrustBoulderTests(unittest.TestCase):
    """Trust Boulder (O3aRzp5hKFw, 17.4 s) — Codex Dec 11 [CODEX MEASURED PREP | TRUST BOULDER] + [READY FOR CLAUDE CODE | TRUST
    BOULDER — START STORYBOARD]: three figures, one rock, one crossing; warning, rock settle and the final first step kept."""
    FIX = ROOT / "config/fixtures/trust-boulder-who-would-you-trust.json"

    def test_the_fixture_matches_the_reference_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["race"]["layout"], v["race"]["seconds"], v["reference"]), ("trust-boulder", 17.4, {"id": "O3aRzp5hKFw", "seconds": 17.4}))
        self.assertEqual(round(v["race"]["seconds"] * 60), 1044)
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v), [])
        self.assertEqual(upload_meta.validate_race(v["upload_meta"]), [])
        self.assertEqual((v["race"]["end_prompt"], v["upload_meta"]["title"]), ("WHO WOULD YOU TRUST?", "Who Would You Trust? #shorts"))
        self.assertEqual([r["name"] for r in v["race"]["racers"] if r.get("winner")], ["STEADY"])  # the hero

    def test_five_adam_lines_speak_inside_codex_cue_windows(self):
        vo = json.loads(self.FIX.read_text())["race"]["voiceover"]
        windows = [(0.15, 1.25), (1.65, 3.4), (4.0, 5.65), (10.7, 12.35), (15.55, 17.05)]
        self.assertEqual([l["voice"] for l in vo], ["pNInz6obpgDQGcFmaJgB"] * 5)
        self.assertTrue(all(l["licence"] == "commercial:starter" for l in vo))
        for l, (a, b) in zip(vo, windows):
            pad = 0.08  # 0.08 s of air before the first word; the last clip keeps 0.02 s after its last word
            tail = 0.02 if l is vo[-1] else pad
            self.assertTrue(a <= round(l["at"] + pad, 3) and round(l["at"] + l["dur"] - tail, 3) <= b, l["text"])
        self.assertLessEqual(vo[-1]["at"] + vo[-1]["dur"], 17.4 - 0.5)

    def test_music_is_the_new_heavy_phonk_pool_in_one_pass(self):
        # owner via Gemini, Dec 11 11:18 PM PKT: audio-only follow-up — phonk-heavy-5 replaces race-track-6
        v = json.loads((ROOT / "config/fixtures/trust-boulder-who-would-you-trust.json").read_text())
        self.assertEqual((v["audio"], v["race"]["music"]["track"]), ("phonk-heavy-5.mp3", "phonk-heavy-5.mp3"))
        self.assertTrue(rs.is_cached_track(v["audio"]))
        self.assertGreaterEqual(v["race"]["music"]["loop_s"], v["race"]["seconds"])  # one pass, no seam
        self.assertEqual(rs.music_loop_failures(v), [])
        man = {x["file"]: x for x in json.loads((ROOT / "public/audio/race-tracks.json").read_text())["tracks"]}
        self.assertEqual((man["phonk-heavy-5.mp3"]["style"], man["phonk-heavy-5.mp3"]["licence"]), ("heavy-phonk", "commercial:starter"))

    def test_staging_stays_in_the_column_moves_smoothly_and_ends_on_the_first_step(self):
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ heroPose, pairPose, rockAt, camAt, ROCK, EDGE_L, BEAT }} from "{D}/TrustBoulder.tsx";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig').as_posix()}";
const pts = (p: any) => {{ const j = joints(p); return [j.head, j.sh, j.hip, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft]; }};
const scr = (q: number[], t: number) => {{ const c = camAt(t); return [540 + c.z * (q[0] - c.x), 960 + c.z * (q[1] - c.y)]; }};
const SW = [0, 1, 2, 5, 6, 3, 4, 9, 10, 7, 8];
let lo = 1e9, hi = -1e9, move = 0, prev: any = {{}};
for (let f = 0; f < 1044; f++) {{
  const t = f / 60, cur: any = {{ h: pts(heroPose(t)).map((q) => scr(q, t)) }};
  [0, 1].forEach((i) => {{ const p = pairPose(i, t); if (t < BEAT.give) cur["p" + i] = pts(p.pose).map((q) => scr(q, t)); }});
  for (const k in cur) for (const q of cur[k]) {{ lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); }}
  const r = rockAt(t); if (r.vis && t > BEAT.across) {{ const c = scr([r.x, r.y], t); lo = Math.min(lo, c[0] - ROCK.r - 2.5); hi = Math.max(hi, c[0] + ROCK.r + 2.5); }}
  for (const k in cur) if (prev[k]) {{
    const m = (perm: number[]) => Math.max(...cur[k].map((q: number[], i: number) => Math.hypot(q[0] - prev[k][perm[i]][0], q[1] - prev[k][perm[i]][1])));
    move = Math.max(move, Math.min(m([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]), m(SW)));
  }}
  prev = cur;
}}
const last = joints(heroPose(1043 / 60));
console.log(JSON.stringify({{ lo, hi, move, feet: [last.lF.ft[0], last.lB.ft[0]], edge: EDGE_L, held: rockAt(BEAT.release).x, wedged: [rockAt(15.0).x, rockAt(15.5).y], cam: [camAt(0).z, camAt(3.0).z] }}));
""")
        self.assertGreaterEqual(res["lo"], 100, res)
        self.assertLessEqual(res["hi"], 880, res)
        self.assertLessEqual(res["move"], 24, res)  # px per 60 fps frame, any joint (a facing turn compared limb-for-limb mirrored)
        self.assertTrue(all(x < res["edge"] + 10 for x in res["feet"]), res)  # still on the left bank: no completed crossing
        self.assertLess(abs(res["held"] - 245), 3)
        self.assertEqual([round(v) for v in res["wedged"]], [737, 1270])
        self.assertEqual(res["cam"], [1.24, 1])

    def test_pinned_to_9_am_dec_12_only(self):
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual(pins["20261212-04"]["fixture"], "config/fixtures/trust-boulder-who-would-you-trust.json")
        self.assertEqual([k for k, v in pins.items() if v.get("fixture", "").endswith("trust-boulder-who-would-you-trust.json")], ["20261212-04"])

    def test_both_palms_stay_on_the_stone_from_the_catch_to_the_release(self):
        # Codex QA (e556719): the resolved hand tips, not the targets, must sit on the rock's near face (inside the drawn
        # outline) on every frame of the hold, incl. the F108-236 catch and the F610-650 warning (a head turn + call)
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ heroPose, rockAt, ROCK_PTS, BEAT }} from "{D}/TrustBoulder.tsx";
import {{ joints }} from "{(ROOT / 'src/templates/viral/rig').as_posix()}";
const sd = (t: number, p: number[]) => {{
  const k = rockAt(t), sp = (k.spin * Math.PI) / 180;
  const P = ROCK_PTS.map(([x, y]) => [k.x + x * Math.cos(sp) - y * Math.sin(sp), k.y + x * Math.sin(sp) + y * Math.cos(sp)]);
  let d = 1e9, inside = false;
  for (let i = 0; i < P.length; i++) {{ const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1];
    const u = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey)));
    d = Math.min(d, Math.hypot(p[0] - a[0] - u * ex, p[1] - a[1] - u * ey));
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + ((p[1] - a[1]) * ex) / ey) inside = !inside; }}
  return inside ? -d : d;
}};
let worst = -1e9, first = -1;
for (let f = Math.ceil(BEAT.catch * 60); f < Math.floor(BEAT.release * 60); f++) {{
  const t = f / 60, j = joints(heroPose(t));
  worst = Math.max(worst, sd(t, j.aF.h), sd(t, j.aB.h));
}}
console.log(JSON.stringify({{ worst, catchF: Math.ceil(BEAT.catch * 60) }}));
""")
        self.assertLessEqual(res["catchF"], 108, res)
        self.assertLess(res["worst"], -4, res)  # both palms at least 4 px inside the stone's outline on every held frame

    def test_end_question_is_in_screen_space_inside_the_hud_band_and_column(self):
        src = (ROOT / RACE_DIR / "TrustBoulder.tsx").read_text()
        m = re.search(r"<rect x=\{(\d+)\} y=\{(\d+)\} width=\{(\d+)\} height=\{(\d+)\}[^>]*rgba\(4,5,8", src)
        x, y, w, h = map(int, m.groups())
        self.assertGreaterEqual(x, 100); self.assertLessEqual(x + w, 880)
        self.assertGreaterEqual(y, 220); self.assertLessEqual(y + h, 360)
        self.assertIn('fit(PROMPT, 56, 40, 680)', src)  # one line, <= 60 px, <= 680 px wide

    def test_the_3d_rock_is_a_baked_transparent_layer_frame_for_frame_with_the_scene(self):
        # owner Dec 11 7:57 PM PKT "3D use krwo": one lit mesh baked in the isolated R&D bench; production plays the file
        src = (ROOT / RACE_DIR / "TrustBoulder.tsx").read_text()
        self.assertIn("ROCK_3D = true", src)
        self.assertNotRegex(src, r"from\s+[\"'](three|@remotion/three|@react-three/fiber)[\"']")
        webm = ROOT / "public/race/trust-rock-3d.webm"
        self.assertTrue(webm.exists())
        if not shutil.which("ffprobe"):
            self.skipTest("ffprobe not installed")
        out = subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-select_streams", "v:0", "-show_entries",
                              "stream=codec_name,width,height,r_frame_rate,nb_read_frames:stream_tags=alpha_mode", "-of", "json", str(webm)],
                             capture_output=True, text=True, check=True).stdout
        s = json.loads(out)["streams"][0]
        tags = {k.lower(): v for k, v in s.get("tags", {}).items()}
        self.assertEqual((s["codec_name"], s["width"], s["height"], s["r_frame_rate"], int(s["nb_read_frames"]), tags.get("alpha_mode")),
                         ("vp9", 600, 600, "60/1", 1044, "1"))


class HeavyPhonkPoolTests(unittest.TestCase):
    """Owner via Gemini, Dec 11 10:19 / 11:18 PM PKT: a NEW pool of heavy super-slowed dark phonk / Brazilian funk
    instrumentals (ElevenLabs Music, Starter = commercial) replaces race-track-1..8 on Snake Pit, Trust Boulder, Life and
    every later build."""
    POOL = [f"phonk-heavy-{i}.mp3" for i in range(1, 5)]

    def test_pool_is_cached_licensed_instrumental_and_loops_by_the_same_rule(self):
        man = {x["file"]: x for x in json.loads((ROOT / "public/audio/race-tracks.json").read_text())["tracks"]}
        for f in self.POOL:
            self.assertTrue((ROOT / "public/audio" / f).exists(), f)
            x = man[f]
            self.assertTrue(x["licence"].startswith("commercial:"), f)
            self.assertTrue(x["instrumental"], f)
            self.assertEqual(x["style"], "heavy-phonk")
            self.assertGreaterEqual(x["usable_s"], 46.0, f)  # one pass covers a 45.7 s reference (Life) with no loop
            self.assertTrue(rs.is_cached_track(f), f)

    @unittest.skipUnless(shutil.which("ffmpeg"), "needs ffmpeg to decode the tracks")
    def test_usable_s_matches_the_decoded_audio(self):
        import numpy as np
        SR, WIN = 44100, 2205
        man = {x["file"]: x for x in json.loads((ROOT / "public/audio/race-tracks.json").read_text())["tracks"]}
        for f in self.POOL:
            raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / "public/audio" / f), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                                 capture_output=True, check=True).stdout
            a = np.frombuffer(raw, dtype=np.float32).astype(np.float64)
            w = a[: len(a) // WIN * WIN].reshape(-1, WIN)
            db = 20 * np.log10(np.sqrt((w ** 2).mean(axis=1)) + 1e-12)
            loud = np.where(db > rs.USABLE_DB)[0]
            self.assertAlmostEqual((loud[-1] + 1) * WIN / SR, man[f]["usable_s"], delta=0.051, msg=f)
            self.assertGreater(db[:2].mean(), -30, f)  # music from 0.00 s (no silent lead-in)

    def test_snake_pit_plays_a_new_pool_track_in_one_pass(self):
        v = json.loads((ROOT / "config/fixtures/snake-pit-who-reaches-rim.json").read_text())
        self.assertEqual(v["audio"], "phonk-heavy-1.mp3")
        self.assertEqual(v["race"]["music"]["track"], "phonk-heavy-1.mp3")
        self.assertNotRegex(v["audio"], r"^race-track-")
        self.assertGreaterEqual(v["race"]["music"]["loop_s"], v["race"]["seconds"])  # no loop seam inside the video
        self.assertEqual(rs.music_loop_failures(v), [])


class OneBarTests(unittest.TestCase):
    """365 Days on One Bar (MBghiGJ6Gso, 49.983 s) — Gemini Dec 12 10:26 PM PKT [SCRIPT APPROVED FOR CLAUDE CODE: ONE BAR] + Codex
    Dec 12 6:32 AM measurements / 6:32 PM opener addendum: three loaded pulls from frame 0, counters tick only on a chin crossing
    the bar, Adam by 0.30 s with "Same bar. Three different habits.", the heavy phonk pool, full 3D, gore-free, no blackout."""
    FIX = ROOT / "config/fixtures/one-bar-who-keeps-showing-up.json"

    def test_the_fixture_matches_the_reference_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["race"]["layout"], v["race"]["seconds"], v["reference"]), ("one-bar", 49.9, {"id": "MBghiGJ6Gso", "seconds": 49.983}))
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v) + rs.music_pool_failures(v), [])
        self.assertEqual(upload_meta.validate_race(v["upload_meta"]), [])
        self.assertEqual((v["race"]["end_prompt"], v["upload_meta"]["title"]), ("KEEP SHOWING UP.", "Who Keeps Showing Up? #shorts"))
        self.assertEqual([r["name"] for r in v["race"]["racers"]], ["MOTIVATION", "DISCIPLINE", "OBSESSION"])  # source order, left → right
        self.assertEqual([r["name"] for r in v["race"]["racers"] if r.get("winner")], ["DISCIPLINE"])  # the hero

    def test_adam_opens_by_0_30_s_without_overlaps_or_dead_air(self):
        v = json.loads(self.FIX.read_text())
        vo = v["race"]["voiceover"]
        self.assertEqual({l["voice"] for l in vo}, {"pNInz6obpgDQGcFmaJgB"})
        self.assertTrue(all(l["licence"] == "commercial:starter" and (ROOT / "public/voiceovers" / l["file"]).exists() for l in vo))
        self.assertLessEqual(vo[0]["at"], 0.30)
        self.assertEqual(vo[0]["text"], "Same bar. Three different habits.")  # an action line, not a roll call (Codex 6:32 PM addendum)
        self.assertTrue(all(a["at"] + a["dur"] + 0.3 <= b["at"] + 1e-9 for a, b in zip(vo, vo[1:])))
        self.assertLessEqual(max(b["at"] - (a["at"] + a["dur"]) for a, b in zip(vo, vo[1:])), 1.7)
        scene = read(f"{RACE_DIR}/OneBar.tsx")
        self.assertEqual(json.loads(scene.split("export const VO_WINDOWS: [number, number][] = ")[1].split(";")[0]),
                         [[l["at"], round(l["at"] + l["dur"], 2)] for l in vo])

    def test_music_is_the_heavy_phonk_pool_in_one_pass(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["audio"], v["race"]["music"]["track"]), ("phonk-heavy-1.mp3", "phonk-heavy-1.mp3"))
        self.assertNotIn(v["audio"], rs.RETIRED_TRACKS)
        self.assertGreaterEqual(v["race"]["music"]["loop_s"], v["race"]["seconds"])

    def test_layout_is_registered_and_pinned_to_one_slot(self):
        self.assertIn('"one-bar": oneBar', read(f"{RACE_DIR}/RaceStudio.tsx"))
        self.assertIn('"one-bar": FIXED_WIDE', read(f"{RACE_DIR}/spec.ts"))
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual([k for k, v in pins.items() if v.get("fixture", "").endswith("one-bar-who-keeps-showing-up.json")], ["20261213-04"])

    def test_counters_tick_only_when_a_chin_crosses_the_bar(self):
        # Gemini lock: live rep counters ticking only on valid chin-over-bar crossings; never during a rest, a failed pull, a
        # regrip or a day card (Codex 1:49 PM). Every 60 fps frame: +1 exactly when that racer's chin rises past the bar top.
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ countOf, chinAt, BAR_TOP, END, DAYS, CARDS, crossings }} from "{D}/OneBar.tsx";
let bad: any[] = [], ticks = [0, 0, 0], inCard = 0;
for (let f = 1; f < Math.round(END * 60); f++) {{
  const t = f / 60, t0 = (f - 1) / 60;
  if (DAYS.some((d) => d.at > t0 && d.at <= t)) continue; // a new day's total appears as its card lifts
  for (let i = 0; i < 3; i++) {{
    const dc = countOf(i, t) - countOf(i, t0), up = chinAt(i, t0) >= BAR_TOP && chinAt(i, t) < BAR_TOP;
    if (dc < 0 || dc > 1 || (dc === 1) !== up) bad.push([i, t]);
    ticks[i] += dc;
    if (dc && CARDS.some((c) => t > c.at - 0.25 && t < c.end)) inCard++;
  }}
}}
console.log(JSON.stringify({{ bad: bad.slice(0, 5), ticks, inCard, f0: [0, 1, 2].map((i) => countOf(i, 0)), end: [0, 1, 2].map((i) => countOf(i, END)) }}));
""")
        self.assertEqual(res["bad"], [], res)
        self.assertEqual(res["inCard"], 0, res)
        self.assertEqual(res["f0"], [2, 2, 4], res)  # counters already live at frame 0
        self.assertEqual(res["ticks"][0], 6, res)  # MOTIVATION quits on day one at 8
        self.assertTrue(res["end"][2] > res["end"][1] > res["end"][0], res)  # the source's rank pattern (OBSESSION most reps)

    def test_figures_stay_in_the_column_grip_the_bar_and_never_pop(self):
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ bodyAt, END, BAR, GROUND }} from "{D}/OneBar.tsx";
const K = ["head", "shL", "shR", "elL", "elR", "haL", "haR", "hip", "knL", "knR", "ftL", "ftR"];
let lo = 1e9, hi = -1e9, move = 0, grip = 0, feet = 0, top = 1e9; const prev: any[] = [null, null, null];
for (let f = 0; f < Math.round(END * 60); f++) {{
  const t = f / 60;
  for (let i = 0; i < 3; i++) {{
    const b: any = bodyAt(i, t), ps = K.map((k) => b[k]);
    for (const q of ps) {{ lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); }}
    top = Math.min(top, b.head[1]);
    if (b.grip[0]) grip = Math.max(grip, Math.abs(b.haL[1] - BAR)); if (b.grip[1]) grip = Math.max(grip, Math.abs(b.haR[1] - BAR));
    feet = Math.max(feet, b.ftL[1] - GROUND, b.ftR[1] - GROUND);
    if (prev[i]) move = Math.max(move, ...ps.map((q: number[], k: number) => Math.hypot(q[0] - prev[i][k][0], q[1] - prev[i][k][1])));
    prev[i] = ps;
  }}
}}
console.log(JSON.stringify({{ lo, hi, move, grip, feet, top }}));
""")
        self.assertGreaterEqual(res["lo"], 100, res)
        self.assertLessEqual(res["hi"], 880, res)
        self.assertLessEqual(res["move"], 48, res)  # px per 60 fps frame at rig scale 1.65: the jumps onto the bar are the fastest moves
        self.assertLessEqual(res["grip"], 0.5, res)  # a gripping hand sits on the bar (grounded contact, no floating)
        self.assertLessEqual(res["feet"], 0.5, res)  # feet never sink into the ground
        self.assertGreaterEqual(res["top"], 430, res)  # action stays below the HUD band (y ≥ 430)

    def test_overlays_fit_the_safe_zones(self):
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ LANES, CARD, BUBBLES, BUBBLE_Y, GROUND, BAR_TOP }} from "{D}/OneBar.tsx";
import {{ measure }} from "{D}/fx.tsx";
const cards = LANES.map((x) => [x - CARD.w / 2, x + CARD.w / 2]);
console.log(JSON.stringify({{ cards, gaps: cards.slice(1).map((c, i) => c[0] - cards[i][1]), bub: BUBBLES.map((b) => measure(b.text, 40) + 48),
  bubbleY: BUBBLE_Y, ground: GROUND, cardBottom: CARD.y + CARD.h, barTop: BAR_TOP }}));
""")
        self.assertGreaterEqual(min(res["gaps"]), 20, res)
        self.assertGreaterEqual(res["cards"][0][0], 100, res)
        self.assertLessEqual(res["cards"][2][1], 880, res)
        self.assertLessEqual(max(res["bub"]), 772, res)
        self.assertGreater(res["bubbleY"], res["ground"], res)  # bubbles sit on the floor band, never over a figure
        self.assertLessEqual(res["bubbleY"] + 68, 1560, res)

    def test_day_cards_clear_before_the_new_day_and_the_payoff_names_the_steady_winner(self):
        # Codex QA (Dec 13, 1:52 AM): the card fades out in the 0.3 s BEFORE each day boundary, so the header and totals never
        # change under a visible card; the closing comparison tags DISCIPLINE "STEADY ALL YEAR" (last, gold) and OBSESSION
        # "MOST REPS" without touching the scores.
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ cardK, CARDS, DAYS, dayAt, countOf, TAGS, tagBox, COMPARE, CARD, GROUND, BUBBLES, LANES, PROMPT_AT }} from "{D}/OneBar.tsx";
const bad: any[] = [];
for (const c of CARDS) {{
  const f = Math.round(c.end * 60);
  if (cardK(f / 60) !== 0) bad.push(["card on at the boundary", c.end, cardK(f / 60)]);
  if (cardK((f - 18) / 60) < 0.99) bad.push(["card not full 0.3 s before", c.end]);
}}
for (let f = 1; f < 50 * 60; f++) {{
  const t = f / 60, t0 = (f - 1) / 60;
  if (dayAt(t) !== dayAt(t0) && cardK(t) > 0) bad.push(["day changes under a card", t]);
  for (let i = 0; i < 3; i++) if (countOf(i, t) !== countOf(i, t0) && cardK(t) > 0.5) bad.push(["count changes under a card", i, t]);
}}
const boxes = TAGS.map(tagBox);
boxes.forEach((b, k) => {{
  if (b.x < 100 || b.x + b.w > 880) bad.push(["tag out of column", k]);
  if (b.w > CARD.w) bad.push(["tag wider than its card", k]);
  if (b.y < GROUND + 20 || b.y + b.h > 1560) bad.push(["tag not on the floor row inside the safe zone", k]);
  if (BUBBLES.some((u) => u.end > TAGS[k].at)) bad.push(["tag shares the row with a bubble", k]);
}});
if (boxes[0].x - (boxes[1].x + boxes[1].w) < 20 && boxes[1].x - (boxes[0].x + boxes[0].w) < 20) bad.push(["tags touch"]);
const dis = TAGS.find((g) => g.i === 1)!, obs = TAGS.find((g) => g.i === 2)!;
console.log(JSON.stringify({{ bad, dis: dis.lines.join(" "), obs: obs.lines.join(" "), last: dis.at > obs.at && COMPARE[1][0] > COMPARE[2][0],
  before: dis.at < PROMPT_AT - 1.5 }}));
""")
        self.assertEqual(res["bad"], [], res)
        self.assertEqual((res["dis"], res["obs"]), ("STEADY ALL YEAR", "MOST REPS"), res)
        self.assertTrue(res["last"] and res["before"], res)

    def test_the_whole_scene_is_the_baked_full_3d_layer(self):
        scene = read(f"{RACE_DIR}/OneBar.tsx")
        self.assertIn('export const SCENE_3D = "race/one-bar-3d.mp4"', scene)
        self.assertIn("<OffthreadVideo src={staticFile(SCENE_3D)}", scene)
        for flat in ("<Racer", "<Stickman", "<line", "<circle"):
            self.assertNotIn(flat, scene)
        three = read("rnd/tooling-benchmark/OneBar3D.tsx")
        self.assertIn("bodyAt", three.split('} from "../../src/templates/race/OneBar";')[0])
        self.assertIn('id="rnd-one-bar"', read("rnd/tooling-benchmark/Root.tsx"))
        for gore in ("blood", "wound", "sever"):
            self.assertNotIn(gore, three.lower().replace("no blood anywhere", ""))
        layer = ROOT / "public/race/one-bar-3d.mp4"
        self.assertTrue(layer.exists())
        if shutil.which("ffprobe"):
            out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                                  "stream=width,height,r_frame_rate,nb_read_packets", "-of", "json", str(layer)], capture_output=True, text=True, check=True)
            st = json.loads(out.stdout)["streams"][0]
            self.assertEqual((st["width"], st["height"], st["r_frame_rate"], int(st["nb_read_packets"])), (1080, 1920, "60/1", 2994))


class CaveTests(unittest.TestCase):
    """Who Escapes the Cave? (Ap66pvG1avI, 59.693 s) — Gemini Dec 13 10:50 / 11:26 AM PKT clearance, Codex 11:05 AM brief +
    Adam script and Codex 11:34 AM decoded-frame corrections (no boulder rule; the rescue earns the exit; ULTRA INSTINCT climbs
    UP into OBSESSION's passage and they clash; new 53–58 s lines; new title + topic hashtags), owner standing lock 10:27 AM
    (equal starting rules, an earned win): four identical passages, Adam by 0.30 s, each rename on screen before Adam says it,
    phonk-heavy-2 looped once, full 3D, gore-free."""
    FIX = ROOT / "config/fixtures/cave-who-gets-out-of-the-dark.json"
    SCRIPT = ["Four ways through the dark.", "Same cave. No clear exit.", "Motivation stumbles.", "Then gets back up.",
              "That's Determination now.", "Determination keeps moving.", "Ego pushes on alone.", "Ego turns into Obsession.",
              "Obsession presses ahead.", "Instinct spots what's coming.", "Ultra Instinct.", "Discipline keeps looking for a way.",
              "Discipline goes down. Determination turns to help.", "Now they're back on their feet.", "Two head for the opening together.",
              "They make it out together.", "Ultra Instinct still hasn't found a way out.", "Ultra Instinct climbs into Obsession's passage.",
              "They clash beside the opening. Finding it isn't the same as leaving.", "Who would you help?"]

    def test_the_fixture_matches_the_reference_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["race"]["layout"], v["reference"]), ("cave", {"id": "Ap66pvG1avI", "seconds": 59.693}))
        self.assertLessEqual(abs(v["race"]["seconds"] - 59.693), 3.0)
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v) + rs.music_pool_failures(v), [])
        self.assertEqual([r["name"] for r in v["race"]["racers"]], ["MOTIVATION", "DISCIPLINE", "EGO", "INSTINCT"])  # source order, top → bottom
        self.assertEqual(v["race"]["end_prompt"], "WHO WOULD YOU HELP?")

    def test_metadata_follows_the_owner_variety_lock(self):
        m = json.loads(self.FIX.read_text())["upload_meta"]
        self.assertEqual(upload_meta.validate_race(m), [])
        self.assertEqual(m["title"], "The Cave: Two Got Out Together #shorts")  # not a "Who ...?" title after "Who Keeps Showing Up?"
        self.assertEqual(m["tags"], ["shorts", "teamwork", "persistence"])
        self.assertTrue(m["description"].endswith("#shorts #teamwork #persistence"))
        self.assertNotIn("#stickman", m["description"])
        bad = dict(m, tags=["shorts", "teamwork"])
        self.assertTrue(upload_meta.validate_race(bad))  # the tags must match the description's own hashtags

    def test_adam_speaks_the_script_from_frame_zero_without_overlaps_or_dead_air(self):
        v = json.loads(self.FIX.read_text())
        vo = v["race"]["voiceover"]
        self.assertEqual([l["text"] for l in vo], self.SCRIPT)
        self.assertEqual({l["voice"] for l in vo}, {"pNInz6obpgDQGcFmaJgB"})
        self.assertTrue(all(l["licence"] == "commercial:starter" and (ROOT / "public/voiceovers" / l["file"]).exists() for l in vo))
        self.assertLessEqual(vo[0]["at"], 0.30)
        self.assertTrue(all(a["at"] + a["dur"] + 0.3 <= b["at"] + 1e-9 for a, b in zip(vo, vo[1:])))
        self.assertLessEqual(max(b["at"] - (a["at"] + a["dur"]) for a, b in zip(vo, vo[1:])), 2.4)  # no dead air > 2.5 s
        scene = read(f"{RACE_DIR}/Cave.tsx")
        self.assertEqual(json.loads(scene.split("export const VO_WINDOWS: [number, number][] = ")[1].split(";")[0]),
                         [[l["at"], round(l["at"] + l["dur"], 2)] for l in vo])

    def test_music_is_a_heavy_pool_track_looped_once(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["audio"], v["race"]["music"]["track"]), ("phonk-heavy-2.mp3", "phonk-heavy-2.mp3"))
        self.assertLess(v["race"]["music"]["loop_s"], v["race"]["seconds"])
        short = json.loads(json.dumps(v)); short["race"]["music"].pop("loop_s")
        self.assertTrue(rs.music_pool_failures(short))  # without a valid loop a 62 s video on a 48 s track is still refused

    def test_layout_is_registered_and_pinned_to_one_slot(self):
        self.assertIn('"cave": cave', read(f"{RACE_DIR}/RaceStudio.tsx"))
        self.assertIn('"cave": FIXED_WIDE', read(f"{RACE_DIR}/spec.ts"))
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual([k for k, v in pins.items() if v.get("fixture", "").endswith("cave-who-gets-out-of-the-dark.json")], ["20261213-16"])
        video, res, _ = gen.fixture_video(pins["20261213-16"], "20261213-16")
        self.assertTrue(gen.passed(res), res)

    def test_equal_rules_earned_outcomes_renames_and_continuity(self):
        D = (ROOT / RACE_DIR).as_posix()
        v = json.loads(self.FIX.read_text())
        vo = v["race"]["voiceover"]
        said = {name: next(l["at"] for l in vo if name.lower() in l["text"].lower()) for name in ("Determination", "Obsession", "Ultra Instinct")}
        cue = {key: next(l["at"] for l in vo if key in l["text"]) for key in ("back on their feet", "make it out", "found a way out", "climbs into", "They clash")}
        res = run_bundled(f"""
import {{ FIGS, END, BEAT, exitLight, labelOf, statusAt, G, MOUTH_X }} from "{D}/Cave.tsx";
import {{ joints }} from "{D}/../viral/rig.tsx";
const N = Math.round(END * 60);
let pops: any[] = [], left: any[] = [], early: any[] = [];
const js = (p: any) => {{ const j = joints(p); return [j.head, j.sh, j.hip, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft]; }};
for (let i = 0; i < 4; i++) {{
  let prev: any = null;
  for (let f = 0; f < N; f++) {{
    const t = f / 60, fig = FIGS[i](t);
    if (fig.hide) {{ prev = null; continue; }}
    const cur = js(fig.pose);
    if (prev) {{ const m = Math.max(...cur.map((q: any, n: number) => Math.hypot(q[0] - prev[n][0], q[1] - prev[n][1]))); if (m > 32) pops.push([i, t, m]); }}
    if (cur.some((q: any) => q[0] < 95)) left.push([i, t]);
    prev = cur;
  }}
}}
for (let f = 0; f < N; f++) {{ const t = f / 60; if (exitLight(1, t) > 0.01 && Math.max(...js(FIGS[1](t).pose).map((q: any) => q[0])) < MOUTH_X - 20) early.push(t); }}
const hipX = (i: number, t: number) => joints(FIGS[i](t).pose).hip[0];
console.log(JSON.stringify({{ pops: pops.slice(0, 5), left: left.slice(0, 5), early: early.slice(0, 3),
  f0: [0, 1, 2, 3].map((k) => exitLight(k, 0)), mouth: MOUTH_X, uiMax: Math.max(...Array.from({{ length: N }}, (_, f) => f / 60).filter((t) => t < BEAT.climb[0]).map((t) => Math.max(...js(FIGS[3](t).pose).map((q: any) => q[0])))),
  crossed: [0, 1].map((i) => Math.min(...js(FIGS[i](BEAT.outTag).pose).map((q: any) => q[0]))), upAt: BEAT.disRise[1],
  lit: [0, 1, 2, 3].map((k) => exitLight(k, END)), obsAt: hipX(2, BEAT.found), obsLate: hipX(2, 57.5), detTurn: hipX(0, BEAT.hear),
  disDown: joints(FIGS[1](40.5).pose).head[1] - G(1), disUpHead: joints(FIGS[1](BEAT.disRise[1]).pose).head[1] - G(1),
  outHide: [FIGS[0](BEAT.fade[1] + 0.01).hide, FIGS[1](BEAT.fade[1] + 0.01).hide, !!FIGS[2](END - 0.01).hide],
  uiLane: [FIGS[3](40.0).lane, FIGS[3](BEAT.approach[0]).lane], uiFoot: (() => {{ const j = joints(FIGS[3](53.0).pose); return Math.max(j.lF.ft[1], j.lB.ft[1]) - G(2); }})(),
  names: [labelOf(0, 13), labelOf(2, 25), labelOf(3, 32), labelOf(0, 12.0), labelOf(2, 22.0), labelOf(3, 31.0)],
  status: [statusAt(1, BEAT.outTag)?.text, statusAt(3, BEAT.noWay)?.text, statusAt(3, BEAT.leftTag)?.text, statusAt(2, END)?.text, statusAt(0, BEAT.help)?.text],
  at: {{ out: BEAT.outTag, noWay: BEAT.noWay, climbed: BEAT.climb[1], clash: BEAT.clash }},
  switch: [BEAT.ignite[1], BEAT.egoTf, BEAT.ui] }}));
""")
        self.assertEqual(res["pops"], [], res)
        self.assertEqual(res["left"], [], res)
        # equal start: every exit identical and dark at frame 0, the doorway threshold inside the x ≤ 880 column
        self.assertEqual(res["f0"], [0, 0, 0, 0])
        self.assertLessEqual(res["mouth"], 880)
        # Codex 12:40: no obstacle in the bottom lane — it searches its open passage and simply never reaches its doorway
        self.assertLess(res["uiMax"], res["mouth"])
        # both bodies are fully across the threshold before OUT TOGETHER
        self.assertTrue(all(x > res["mouth"] for x in res["crossed"]), res["crossed"])
        # one rule on mute: an exit lights only when someone reaches it — OBSESSION's when it gets there, DISCIPLINE's only
        # when the two of them arrive together; DETERMINATION turned back short of its own; INSTINCT never found its own
        self.assertEqual(res["early"], [], res)
        self.assertEqual([round(x, 2) for x in res["lit"]], [0, 1, 0.75, 0])
        self.assertGreater(res["obsAt"], 700)
        self.assertGreater(res["detTurn"], 700)  # it was a few steps from its own exit when it turned back to help
        self.assertGreater(res["disDown"], -60)  # DISCIPLINE is down (head near the floor) …
        self.assertLess(res["disUpHead"], -140)  # … and upright again on its own (no invented handshake)
        self.assertEqual(res["outHide"], [True, True, False])  # the two leave; OBSESSION never does
        self.assertGreater(res["obsLate"], 680)  # still beside its lit exit at the end
        self.assertEqual(res["uiLane"], [3, 2])  # ULTRA INSTINCT climbs UP into OBSESSION's passage
        self.assertLessEqual(abs(res["uiFoot"]), 2)
        self.assertEqual(res["status"], ["OUT TOGETHER", "NO WAY YET", "LEFT HIS PASSAGE", "FOUND THE EXIT", "WENT TO HELP"])
        # Adam describes what is already on screen
        self.assertLessEqual(res["upAt"], cue["back on their feet"])
        self.assertLess(res["at"]["out"], cue["make it out"])
        self.assertLess(res["at"]["noWay"], cue["found a way out"])
        self.assertLess(res["at"]["climbed"], cue["climbs into"])
        self.assertLess(res["at"]["clash"], cue["They clash"])
        # renames: on screen by Codex's sampled times, never before, and always before Adam says the new name
        self.assertEqual(res["names"], ["DETERMINATION", "OBSESSION", "ULTRA INSTINCT", "MOTIVATION", "EGO", "INSTINCT"])
        for at, name in zip(res["switch"], ("Determination", "Obsession", "Ultra Instinct")):
            self.assertLess(at, said[name], name)

    def test_the_whole_scene_is_the_baked_full_3d_layer(self):
        scene = read(f"{RACE_DIR}/Cave.tsx")
        self.assertIn('export const SCENE_3D = "race/cave-3d.mp4"', scene)
        self.assertIn("<OffthreadVideo src={staticFile(SCENE_3D)}", scene)
        for flat in ("<Racer", "<Stickman", "<circle"):
            self.assertNotIn(flat, scene)
        three = read("rnd/tooling-benchmark/Cave3D.tsx")
        self.assertIn('id="rnd-cave"', read("rnd/tooling-benchmark/Root.tsx"))
        for gore in ("blood", "wound", "sever", "boulder", "rubble"):
            self.assertNotIn(gore, three.lower() + scene.lower().replace("no boulder", ""))
        layer = ROOT / "public/race/cave-3d.mp4"
        self.assertTrue(layer.exists())
        if shutil.which("ffprobe"):
            out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                                  "stream=width,height,r_frame_rate,nb_read_packets", "-of", "json", str(layer)], capture_output=True, text=True, check=True)
            st = json.loads(out.stdout)["streams"][0]
            self.assertEqual((st["width"], st["height"], st["r_frame_rate"], int(st["nb_read_packets"])), (1080, 1920, "60/1", round(62.5 * 60)))


class StudyHatersTests(unittest.TestCase):
    """Study with Haters (vWl3W1dCtuc, 47.600 s) — Gemini Dec 13 10:50 AM PKT clearance + Codex Dec 13 11:05 AM measured brief and
    VO script + the owner's Dec 13 10:27 AM standing lock (equal starting rules, an earned win visible on mute): four identical
    desks / piles / crowds / throw schedules from frame 0, Adam by 0.30 s, the heavy phonk pool, full 3D, gore-free."""
    FIX = ROOT / "config/fixtures/study-who-studies-through-noise.json"

    def test_the_fixture_matches_the_reference_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["race"]["layout"], v["race"]["seconds"], v["reference"]), ("study-haters", 47.6, {"id": "vWl3W1dCtuc", "seconds": 47.6}))
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v) + rs.music_pool_failures(v), [])
        self.assertEqual(upload_meta.validate_race(v["upload_meta"]), [])
        self.assertEqual((v["race"]["end_prompt"], v["upload_meta"]["title"]), ("WHO KEPT THE FOCUS?", "Four Desks vs Distractions #shorts"))
        self.assertEqual(v["upload_meta"]["tags"], ["shorts", "studymotivation", "focus"])  # owner 11:29 AM lock: topic hashtags, not the fixed stamp
        self.assertEqual([r["name"] for r in v["race"]["racers"]], ["MOTIVATION", "DISCIPLINE", "OBSESSION", "ANGER"])  # source order, top → bottom
        self.assertEqual([r["name"] for r in v["race"]["racers"] if r.get("winner")], ["DISCIPLINE"])

    def test_adam_opens_by_0_30_s_reads_codex_script_once_and_never_overlaps(self):
        v = json.loads(self.FIX.read_text())
        vo = v["race"]["voiceover"]
        self.assertEqual({l["voice"] for l in vo}, {"pNInz6obpgDQGcFmaJgB"})
        self.assertTrue(all(l["licence"] == "commercial:starter" and (ROOT / "public/voiceovers" / l["file"]).exists() for l in vo))
        self.assertLessEqual(vo[0]["at"], 0.30)
        self.assertEqual(vo[0]["text"], "They're throwing cards at all four desks.")  # Codex 12:40: open on the visible action
        self.assertEqual(vo[-1]["text"], "Same distractions. Who kept their focus?")
        self.assertEqual(len({l["text"] for l in vo}), len(vo))  # each line once
        self.assertTrue(all(a["at"] + a["dur"] + 0.3 <= b["at"] + 1e-9 for a, b in zip(vo, vo[1:])))
        self.assertLessEqual(max(b["at"] - (a["at"] + a["dur"]) for a, b in zip(vo, vo[1:])), 2.0)  # no dead air (Codex: no > 2.5 s gap)
        scene = read(f"{RACE_DIR}/Study.tsx")
        self.assertEqual(json.loads(scene.split("export const VO_WINDOWS: [number, number][] = ")[1].split(";")[0]),
                         [[l["at"], round(l["at"] + l["dur"], 2)] for l in vo])

    def test_music_is_phonk_heavy_1_to_4_in_one_pass(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["audio"], v["race"]["music"]["track"]), ("phonk-heavy-4.mp3", "phonk-heavy-4.mp3"))
        self.assertIn(v["audio"], [f"phonk-heavy-{i}.mp3" for i in range(1, 5)])
        self.assertGreaterEqual(v["race"]["music"]["loop_s"], v["race"]["seconds"])

    def test_layout_is_registered_and_pinned_to_one_slot(self):
        self.assertIn('"study-haters": studyHaters', read(f"{RACE_DIR}/RaceStudio.tsx"))
        self.assertIn('"study-haters": FIXED_WIDE', read(f"{RACE_DIR}/spec.ts"))
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual([k for k, v in pins.items() if v.get("fixture", "").endswith("study-who-studies-through-noise.json")], ["20261213-10"])

    def test_equal_start_and_an_earned_visible_win(self):
        # owner lock Dec 13 10:27 AM: same desk, pile, crowd and throws in every lane at frame 0; DISCIPLINE's stack is built only
        # from its own finished books, and only that stack (not a special tool) turns the same throws away
        v = json.loads(self.FIX.read_text())
        vo = {l["text"]: l["at"] for l in v["race"]["voiceover"]}
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ booksAt, throwsAll, LANE_OFFSET, stackN, DIS_DONE, GRADES, EGO_AT, HIT_AT, MOT_OUT, studentAt, FLOORS }} from "{D}/Study.tsx";
const T = throwsAll();
const start = [0, 1, 2, 3].map((i) => booksAt(i, 0).length);
const sched = T.map((th, i) => th.map((x) => +(x.release - LANE_OFFSET * i).toFixed(4)));
const same = sched.every((s) => JSON.stringify(s) === JSON.stringify(sched[0]));
const blocked = T.map((th) => th.filter((x) => x.blocked).map((x) => x.hit));
const firstBlock = Math.min(...blocked[1]);
const hitBack = T[1].filter((x) => !x.blocked && Math.abs(x.hit - HIT_AT) < 0.01).length;
const motGone = studentAt(0, MOT_OUT[1] + 0.1).alpha;
console.log(JSON.stringify({{ start, same, n: T.map((x) => x.length), otherBlocks: blocked[0].length + blocked[2].length + blocked[3].length, firstBlock,
  stackAtBlock: stackN(firstBlock), finalStack: stackN(47), done: DIS_DONE, grades: GRADES, egoAt: EGO_AT, hitBack, motGone }}));
""")
        self.assertEqual(res["start"], [10, 10, 10, 10], res)  # 9-book pile + the open book on every desk
        self.assertTrue(res["same"], res)  # one throw schedule, only a 0.12 s lane offset
        self.assertEqual(len(set(res["n"])), 1, res)
        self.assertEqual(res["otherBlocks"], 0, res)
        self.assertGreaterEqual(res["stackAtBlock"], 5, res)
        self.assertEqual(res["finalStack"], 10, res)
        self.assertEqual(res["hitBack"], 1, res)  # the card that hits DISCIPLINE's back at 10.74 s, the same throw the others get
        self.assertEqual(res["motGone"], 0, res)
        g = {x["i"]: x["at"] for x in res["grades"]}
        self.assertLessEqual(g[0], 23.0)  # F clearly present at 23 s (Codex)
        self.assertLessEqual(g[1], 25.5)  # DISCIPLINE's A+ clear by 25.5 s (Codex 11:34)
        self.assertTrue(27.5 < g[2] <= 28.5)  # OBSESSION's A+: absent at 27.5, clear at 28.5
        marks = {x["i"]: x["mark"] for x in res["grades"]}
        self.assertEqual((marks[0], marks[1], marks[2], marks[3]), ("F", "A+", "A+", "D"))  # identical marks, no exclusive grade
        self.assertTrue(res["done"][-1] < g[1] < vo["Discipline finishes. The stack shows the work."] + 0.5)
        self.assertTrue(34.0 - 0.1 <= res["egoAt"] <= 34.0)  # EGO stable by 34.0 s
        self.assertGreater(vo["Anger turns into Ego."], res["egoAt"])  # never announced before the badge
        self.assertGreater(vo["Anger sees the grade: a D."], g[3])

    def test_figures_stay_in_the_column_above_the_floor_and_never_pop(self):
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ studentAt, haterAt, END, FLOORS, laneTop }} from "{D}/Study.tsx";
const K = ["head", "shN", "shF", "elN", "elF", "haN", "haF", "hip", "knN", "knF", "ftN", "ftF"];
let lo = 1e9, hi = -1e9, move = 0, feet = 0, top = 1e9; const prev: any = {{}};
for (let f = 0; f < Math.round(END * 60); f++) {{
  const t = f / 60;
  for (let i = 0; i < 4; i++) {{
    const bs = [studentAt(i, t), ...[0, 1, 2, 3, 4].map((j) => haterAt(i, j, t))];
    bs.forEach((b: any, n: number) => {{
      if (b.alpha < 0.05) {{ prev[i + "-" + n] = null; return; }}
      const ps = K.map((k) => b[k]);
      if (b.alpha > 0.95) for (const q of ps) {{ lo = Math.min(lo, q[0]); hi = Math.max(hi, q[0]); }}
      top = Math.min(top, b.head[1] - 15 - laneTop(i) + 430);
      feet = Math.max(feet, b.ftN[1] - FLOORS[i], b.ftF[1] - FLOORS[i]);
      const p = prev[i + "-" + n];
      if (p) move = Math.max(move, ...ps.map((q: number[], k: number) => Math.hypot(q[0] - p[k][0], q[1] - p[k][1])));
      prev[i + "-" + n] = ps;
    }});
  }}
}}
console.log(JSON.stringify({{ lo, hi, move, feet, top }}));
""")
        self.assertGreaterEqual(res["lo"], 100, res)
        self.assertLessEqual(res["hi"], 880, res)
        self.assertLessEqual(res["feet"], 0.5, res)
        self.assertLessEqual(res["move"], 70, res)  # px per 60 fps frame: a throw / fling release is the fastest move

    def test_the_whole_scene_is_the_baked_full_3d_layer(self):
        scene = read(f"{RACE_DIR}/Study.tsx")
        self.assertIn('export const SCENE_3D = "race/study-haters-3d.mp4"', scene)
        self.assertIn("<OffthreadVideo src={staticFile(SCENE_3D)}", scene)
        for flat in ("<Racer", "<Stickman", "<line ", "<polyline"):
            self.assertNotIn(flat, scene)
        three = read("rnd/tooling-benchmark/Study3D.tsx")
        self.assertIn("studentAt", three.split('} from "../../src/templates/race/Study";')[0])
        self.assertIn('id="rnd-study-haters"', read("rnd/tooling-benchmark/Root.tsx"))
        for gore in ("blood", "wound"):
            self.assertNotIn(gore, three.lower())
        layer = ROOT / "public/race/study-haters-3d.mp4"
        self.assertTrue(layer.exists())
        if shutil.which("ffprobe"):
            out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                                  "stream=width,height,r_frame_rate,nb_read_packets", "-of", "json", str(layer)], capture_output=True, text=True, check=True)
            st = json.loads(out.stdout)["streams"][0]
            self.assertEqual((st["width"], st["height"], st["r_frame_rate"], int(st["nb_read_packets"])), (1080, 1920, "60/1", 2856))


class FireTests(unittest.TestCase):
    """Fire (pA3OAR7Aee8, 48.500 s) — Gemini Dec 13 pre-clearance ("zero idle") + Codex Dec 13 11:34 AM measured brief, Adam
    drafts and metadata, the owner's Dec 13 10:27 AM / 11:29 AM locks (equal starting rules, an earned win visible on mute,
    varied titles + topic hashtags): four identical burning hallways, every lane gets the same pinned-worker chance, Adam by
    0.30 s, phonk-heavy-3 looped once, full 3D, gore-free."""
    FIX = ROOT / "config/fixtures/fire-fastest-out-vs-most-saved.json"

    def test_the_fixture_matches_the_reference_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["race"]["layout"], v["reference"]), ("fire", {"id": "pA3OAR7Aee8", "seconds": 48.5}))
        self.assertLessEqual(abs(v["race"]["seconds"] - 48.5), 3.0)
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v) + rs.music_pool_failures(v), [])
        self.assertEqual([r["name"] for r in v["race"]["racers"]], ["MADNESS", "OBSESSION", "DISCIPLINE", "MOTIVATION"])  # source order
        self.assertEqual(v["race"]["end_prompt"], "SPEED OR PURPOSE?")

    def test_metadata_follows_the_owner_variety_lock(self):
        m = json.loads(self.FIX.read_text())["upload_meta"]
        self.assertEqual(upload_meta.validate_race(m), [])
        # owner lock Dec 13 7:45 PM PKT: zero #shorts anywhere, a clean title, fresh topic hashtags, 3–5 story keywords
        self.assertEqual(m["title"], "Fastest Out vs Most Saved")  # not a "Who ...?" start
        self.assertEqual(m["description"], "Being first out and getting others out aren't the same win. #purpose #teamwork #mindsetshift")
        self.assertEqual(m["tags"], ["purpose", "teamwork", "mindset shift", "fire escape", "helping others"])
        self.assertNotIn("shorts", json.dumps(m).lower())
        for bad in (dict(m, title=m["title"] + " #shorts"), dict(m, tags=["shorts"] + m["tags"][:3]),
                    dict(m, description="Same win. #motivation #discipline #mindset"), dict(m, tags=["purpose", "teamwork"])):
            self.assertTrue(upload_meta.validate_race(bad), bad)
        self.assertEqual(upload_meta.validate_race_clean(m), [])
        # the sidecar actually emitted for the upload (upload_meta.write, as write-upload-meta.py runs it) is the clean one
        with tempfile.TemporaryDirectory() as d:
            side = json.loads(upload_meta.write(json.loads(self.FIX.read_text()), d).read_text())
        self.assertEqual(side, m)
        self.assertEqual(upload_meta.validate_race_clean(side), [])
        # the release gate on this slot never falls through to the legacy #shorts rules, even for a fully legacy shape
        pin = json.loads(read("config/slot-pins.json"))["20261213-22"]
        video, res, _ = gen.fixture_video(pin, "20261213-22")
        self.assertTrue(gen.passed(res), res)
        legacy = dict(m, title=m["title"] + " #shorts", description="Being first out and getting others out aren't the same win.\n"
                      "Speed or purpose? #shorts #purpose #teamwork", tags=["shorts", "purpose", "teamwork"])
        self.assertEqual(upload_meta.validate_race(legacy), [])  # what the legacy branch would still accept
        fix = json.loads(self.FIX.read_text())
        for bad in (legacy, dict(m, title=m["title"] + " #shorts"), dict(m, tags=m["tags"][:4] + ["shorts"]),
                    dict(m, description=m["description"] + " #shorts")):
            with tempfile.TemporaryDirectory() as d:
                root = Path(d); (root / "fx.json").write_text(json.dumps(dict(fix, upload_meta=bad)))
                with mock.patch.object(gen, "ROOT", root):
                    _, res, _ = gen.fixture_video({"fixture": "fx.json"}, "20261213-22")
            self.assertTrue(res["honest_metadata"], bad)
            self.assertFalse(gen.passed(res), bad)

    def test_adam_speaks_from_frame_zero_without_overlaps_or_dead_air(self):
        vo = json.loads(self.FIX.read_text())["race"]["voiceover"]
        self.assertEqual(len(vo), 20)
        self.assertEqual((vo[0]["text"], vo[-1]["text"]), ("Four runners. The halls are already burning.", "Speed or purpose?"))
        self.assertEqual({l["voice"] for l in vo}, {"pNInz6obpgDQGcFmaJgB"})
        self.assertTrue(all(l["licence"] == "commercial:starter" and (ROOT / "public/voiceovers" / l["file"]).exists() for l in vo))
        self.assertLessEqual(vo[0]["at"], 0.30)
        self.assertTrue(all(a["at"] + a["dur"] + 0.3 <= b["at"] + 1e-9 for a, b in zip(vo, vo[1:])))
        self.assertLessEqual(max(b["at"] - (a["at"] + a["dur"]) for a, b in zip(vo, vo[1:])), 2.4)
        self.assertLessEqual(vo[-1]["at"] + vo[-1]["dur"], 51.0)
        scene = read(f"{RACE_DIR}/Fire.tsx")
        self.assertEqual(json.loads(scene.split("export const VO_WINDOWS: [number, number][] = ")[1].split(";")[0]),
                         [[l["at"], round(l["at"] + l["dur"], 2)] for l in vo])

    def test_music_is_a_heavy_pool_track_looped_once(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["audio"], v["race"]["music"]["track"]), ("phonk-heavy-3.mp3", "phonk-heavy-3.mp3"))
        self.assertLess(v["race"]["music"]["loop_s"], v["race"]["seconds"])

    def test_layout_is_registered_and_pinned_to_one_slot(self):
        self.assertIn('"fire": fire', read(f"{RACE_DIR}/RaceStudio.tsx"))
        self.assertIn('"fire": FIXED_WIDE', read(f"{RACE_DIR}/spec.ts"))
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual([k for k, v in pins.items() if v.get("fixture", "").endswith("fire-fastest-out-vs-most-saved.json")], ["20261213-22"])
        video, res, _ = gen.fixture_video(pins["20261213-22"], "20261213-22")
        self.assertTrue(gen.passed(res), res)

    def test_equal_start_earned_outcomes_renames_and_continuity(self):
        D = (ROOT / RACE_DIR).as_posix()
        vo = json.loads(self.FIX.read_text())["race"]["voiceover"]
        said = {key: next(l["at"] for l in vo if key in l["text"]) for key in
                ("into Mania", "becomes Purpose", "gets out first", "is second", "third, with one saved", "room for six", "levers the beam")}
        res = run_bundled(f"""
import {{ FIGS, PINNED, END, BEAT, G, X_EXIT, SLAB, SLAB_FAR, camX, labelOf, tagOf, crowd, crowdAll, saveTimes }} from "{D}/Fire.tsx";
import {{ joints }} from "{D}/../viral/rig.tsx";
const N = Math.round(END * 60);
let pops: any[] = [], left: any[] = [];
const js = (p: any) => {{ const j = joints(p); return [j.head, j.sh, j.hip, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft]; }};
for (let i = 0; i < 4; i++) {{
  let prev: any = null;
  for (let f = 0; f < N; f++) {{
    const t = f / 60, fig = FIGS[i](t);
    if (fig.hide) {{ prev = null; continue; }}
    const cur = js(fig.pose).map((q: any) => [q[0] - camX(i, t), q[1]]);
    if (prev) {{ const m = Math.max(...cur.map((q: any, n: number) => Math.hypot(q[0] - prev[n][0], q[1] - prev[n][1]))); if (m > 32) pops.push([i, t, m]); }}
    if (cur.some((q: any) => q[0] < 95 || q[0] > 985)) left.push([i, t]);
    prev = cur;
  }}
}}
const hip = (i: number, t: number) => joints(FIGS[i](t).pose).hip;
console.log(JSON.stringify({{ pops: pops.slice(0, 5), left: left.slice(0, 5),
  f0: [0, 1, 2, 3].map((k) => [Math.round(hip(k, 0)[0]), Math.round(hip(k, 0)[1] - G(k)), crowd(k, 0).length, camX(k, 0)]),
  out: [0, 1, 2].map((k) => [hip(k, END - 0.01)[0] > X_EXIT, hip(k, END - 0.01)[0]]),
  purposeStays: hip(3, END - 0.01)[0] < X_EXIT,
  tags: [tagOf(0, END - 0.01), tagOf(1, END - 0.01), tagOf(2, END - 0.01), tagOf(3, END - 0.01)],
  names: [labelOf(1, BEAT.mania - 0.05), labelOf(1, BEAT.mania + 0.05), labelOf(1, BEAT.obsBack + 0.05), labelOf(3, BEAT.purpose - 0.05), labelOf(3, BEAT.purpose + 0.05)],
  at: {{ mania: BEAT.mania, purpose: BEAT.purpose, maniaOut: BEAT.maniaOut, madOut: BEAT.madOut, disOut: BEAT.disOut, six: BEAT.saves[5], lever: BEAT.lever[0] }},
  order: [BEAT.maniaOut, BEAT.madOut, BEAT.disOut],
  p4: (() => {{ // PURPOSE's tally: the pinned man + the five P4 workers established at frame 0, counted once each, only when
    // the whole body is past the held slab's far edge (independent recount from the poses, frame by frame)
    const trail = (q: any) => {{ const j = joints(q.pose); return Math.min(...[j.head, j.sh, j.hip, j.aF.e, j.aF.h, j.aB.e, j.aB.h, j.lF.k, j.lF.ft, j.lB.k, j.lB.ft].map((p: any) => p[0])) - 8; }};
    const seen: number[] = [];
    for (let f = 1; f < N; f++) {{ const t = f / 60; if (t > 9 && t < saveTimes()[1]) seen.push(Math.min(...crowd(3, t).map((q: any) => joints(q.pose).hip[0] - camX(3, t)))); }}
    const s = saveTimes();
    return {{ n: crowd(3, 20).length, s, minScreen: Math.min(...seen), targets: BEAT.saves,
      tags: s.map((x: number) => [tagOf(3, x - 1 / 60) ?? "", tagOf(3, x)]),
      // at every counter frame exactly that many of the six are wholly past the far edge, and one frame earlier one fewer
      past: s.map((x: number) => [x - 1 / 60, x].map((tt: number) => [PINNED[3](tt), ...[1, 2, 3, 4, 5].map((i) => crowdAll(3, i, tt))].filter((q: any) => !q || q.hide || trail(q) >= SLAB_FAR).length)) /* gone = already out the exit */ }}; }})(),
  carry: [joints(PINNED[2](BEAT.disOut).pose).hip[0] > X_EXIT, joints(FIGS[2](BEAT.disOut).pose).hip[0] > X_EXIT] }}));
""")
        self.assertEqual(res["pops"], [], res)
        self.assertEqual(res["left"], [], res)
        # equal start: same x, same footing, same crowd of five, same camera in all four hallways at frame 0
        self.assertEqual(len({(r[0], r[2], r[3]) for r in res["f0"]}), 1, res["f0"])
        self.assertTrue(all(abs(r[1] - res["f0"][0][1]) <= 8 for r in res["f0"]), res["f0"])  # same footing (gait bob only)
        self.assertEqual(res["f0"][0][2], 6)  # the same six workers beside every runner at frame 0
        # arrival order on screen: MANIA 1ST, MADNESS 2ND, DISCIPLINE 3RD with one saved; PURPOSE stays and holds the way open
        self.assertEqual(res["order"], sorted(res["order"]))
        self.assertTrue(all(o[0] for o in res["out"]), res["out"])
        self.assertTrue(res["purposeStays"])
        self.assertEqual(res["tags"], ["2ND", "1ST", "3RD · 1 SAVED", "6 SAVED"])
        self.assertEqual(res["names"], ["OBSESSION", "MANIA", "OBSESSION", "MOTIVATION", "PURPOSE"])
        # Codex 6:10 PM QA: six distinct, established people make up PURPOSE's six — no new bodies, each crosses once, in
        # step with the counter; DISCIPLINE's tag only once both it and the man on its back are past the threshold
        p4 = res["p4"]
        self.assertEqual(p4["n"], 5)
        self.assertEqual(len(p4["s"]), 6)
        self.assertTrue(all(abs(a - b) <= 0.5 for a, b in zip(p4["s"], p4["targets"])), p4)
        self.assertEqual(p4["tags"], [["" if n == 0 else f"{n} SAVED", f"{n + 1} SAVED"] for n in range(6)])
        self.assertEqual(p4["past"], [[n, n + 1] for n in range(6)])  # counted on the clearance frame, never while underneath
        self.assertGreater(p4["minScreen"], 60)
        self.assertLess(p4["s"][5], next(l["at"] for l in vo if "six" in l["text"]))  # the sixth is out before Adam says "six"
        self.assertEqual(res["carry"], [True, True])
        # Adam describes what is already on screen
        a = res["at"]
        self.assertLessEqual(a["mania"], said["into Mania"])
        self.assertLessEqual(a["purpose"], said["becomes Purpose"])
        self.assertLessEqual(a["maniaOut"], said["gets out first"])
        self.assertLessEqual(a["madOut"], said["is second"])
        self.assertLessEqual(a["disOut"], said["third, with one saved"])
        self.assertLessEqual(a["six"], said["room for six"])
        self.assertLessEqual(a["lever"], said["levers the beam"])

    def test_the_whole_scene_is_the_baked_full_3d_layer(self):
        scene = read(f"{RACE_DIR}/Fire.tsx")
        self.assertIn('export const SCENE_3D = "race/fire-3d.mp4"', scene)
        self.assertIn("<OffthreadVideo src={staticFile(SCENE_3D)}", scene)
        for flat in ("<Racer", "<Stickman", "<circle"):
            self.assertNotIn(flat, scene)
        self.assertIn('id="rnd-fire"', read("rnd/tooling-benchmark/Root.tsx"))
        three = read("rnd/tooling-benchmark/Fire3D.tsx")
        for gore in ("blood", "wound", "sever", "burnt body", "corpse"):
            self.assertNotIn(gore, three.lower() + scene.lower())
        layer = ROOT / "public/race/fire-3d.mp4"
        self.assertTrue(layer.exists())
        if shutil.which("ffprobe"):
            out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                                  "stream=width,height,r_frame_rate,nb_read_packets", "-of", "json", str(layer)], capture_output=True, text=True, check=True)
            st = json.loads(out.stdout)["streams"][0]
            self.assertEqual((st["width"], st["height"], st["r_frame_rate"], int(st["nb_read_packets"])), (1080, 1920, "60/1", round(51.5 * 60)))

class IceBathTests(unittest.TestCase):
    """Motivation vs Ego vs Discipline vs Obsession: 365 Days Ice Bath (FwABIobAVzE, 52.067 s) — Gemini Dec 13 10:50 AM / 4:15 PM PKT
    [SCRIPT APPROVED FOR CLAUDE CODE: ICE BATH], Codex Dec 13 11:34 AM PKT measured brief + Adam draft, Claude storyboard 4:25 PM,
    owner locks Dec 13 (equal start, an earned win visible on mute, topic hashtags, phonk only, full 3D, hero good / others bad):
    four identical tubs and one clock rule, live day cards instead of blackouts, weather on every lane, NO SHOW / OUT / GAVE UP,
    Adam by 0.30 s, phonk-heavy-1 looped once, a stylized habit metaphor (no exposure advice). Codex QA Dec 13 on 1054f3e: the source's
    states 1-to-1 (OBSESSION never climbs out and ends STOPPED, EGO GAVE UP at 0.0 on Day 365, cards in their own windows)."""
    FIX = ROOT / "config/fixtures/ice-bath-same-start-different-habits.json"
    SCRIPT = ["Same four tubs. The clock starts together.", "Motivation gets out first.", "Ego follows.", "Discipline stops, and plans to come back.",
              "Obsession stays.", "Thirty days later.", "Motivation doesn't get in this time.", "Ego is back out. Discipline and Obsession keep going.",
              "Discipline builds on the last day.", "A hundred days later.", "Rain arrives; Motivation sits it out.", "Ego quits sooner again.",
              "Discipline is still showing up.", "Obsession stays longer.", "One year later.", "Snow falls. Two tubs are empty.",
              "Discipline and Obsession are still here.", "Discipline steps out.", "Obsession pushes too far.",
              "Consistency isn't staying in at any cost."]

    def test_the_fixture_matches_the_reference_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["race"]["layout"], v["reference"]), ("ice-bath", {"id": "FwABIobAVzE", "seconds": 52.067}))
        self.assertLessEqual(abs(v["race"]["seconds"] - 52.067), 3.0)
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v) + rs.music_pool_failures(v), [])
        self.assertEqual([r["name"] for r in v["race"]["racers"]], ["MOTIVATION", "EGO", "DISCIPLINE", "OBSESSION"])  # source order, left → right
        self.assertEqual(v["race"]["end_prompt"], "WHICH HABIT LASTED?")

    def test_metadata_follows_the_owner_variety_lock(self):
        m = json.loads(self.FIX.read_text())["upload_meta"]
        self.assertEqual(upload_meta.validate_race(m), [])
        self.assertEqual(m["title"], "Same Start, Different Habits")  # owner lock Dec 13 7:45 PM: zero #shorts anywhere
        self.assertFalse(m["title"].startswith("Who"))
        self.assertEqual(m["tags"], ["habits", "consistency", "selfimprovement", "routine"])
        self.assertEqual(m["description"], "Four routines start on Day 1. By Day 365, only one is still standing. #habits #consistency #selfimprovement")
        self.assertNotIn("shorts", json.dumps(m).lower())
        self.assertNotIn("#stickman", m["description"])
        for claim in ("health", "immune", "recovery", "minutes", "degrees", "burn fat", "doctor"):
            self.assertNotIn(claim, json.dumps(m).lower())  # a habit metaphor, never cold-exposure advice

    def test_adam_speaks_the_script_from_frame_zero_without_overlaps_or_dead_air(self):
        v = json.loads(self.FIX.read_text())
        vo = v["race"]["voiceover"]
        self.assertEqual([l["text"] for l in vo], self.SCRIPT)
        self.assertEqual({l["voice"] for l in vo}, {"pNInz6obpgDQGcFmaJgB"})
        self.assertTrue(all(l["licence"] == "commercial:starter" and (ROOT / "public/voiceovers" / l["file"]).exists() for l in vo))
        self.assertLessEqual(vo[0]["at"], 0.30)
        self.assertTrue(all(a["at"] + a["dur"] + 0.3 <= b["at"] + 1e-9 for a, b in zip(vo, vo[1:])))
        self.assertLessEqual(max(b["at"] - (a["at"] + a["dur"]) for a, b in zip(vo, vo[1:])), 2.4)  # no dead air > 2.5 s
        scene = read(f"{RACE_DIR}/IceBath.tsx")
        self.assertEqual(json.loads(scene.split("export const VO_WINDOWS: [number, number][] = ")[1].split(";")[0]),
                         [[l["at"], round(l["at"] + l["dur"], 2)] for l in vo])

    def test_music_is_a_heavy_pool_track_looped_once(self):
        v = json.loads(self.FIX.read_text())
        self.assertEqual((v["audio"], v["race"]["music"]["track"]), ("phonk-heavy-1.mp3", "phonk-heavy-1.mp3"))
        self.assertLess(v["race"]["music"]["loop_s"], v["race"]["seconds"])
        short = json.loads(json.dumps(v)); short["race"]["music"].pop("loop_s")
        self.assertTrue(rs.music_pool_failures(short))

    def test_layout_is_registered_and_pinned_to_one_slot(self):
        self.assertIn('"ice-bath": iceBath', read(f"{RACE_DIR}/RaceStudio.tsx"))
        self.assertIn('"ice-bath": FIXED_WIDE', read(f"{RACE_DIR}/spec.ts"))
        pins = json.loads((ROOT / "config/slot-pins.json").read_text())
        self.assertEqual([k for k, v in pins.items() if v.get("fixture", "").endswith("ice-bath-same-start-different-habits.json")], ["20261214-04"])
        video, res, _ = gen.fixture_video(pins["20261214-04"], "20261214-04")
        self.assertTrue(gen.passed(res), res)

    def test_equal_rules_one_clock_source_states_and_continuity(self):
        """Codex QA on 1054f3e: OBSESSION never climbs out (still in at every card, then the Day 365 slump: STOPPED, held above the
        water); EGO comes on Day 365 but won't get in (GAVE UP at 0.0, not NO SHOW); each card owns its window and sits above the
        pills; no trophy for staying in."""
        D = (ROOT / RACE_DIR).as_posix()
        v = json.loads(self.FIX.read_text())
        cue = {k: next(l["at"] for l in v["race"]["voiceover"] if k in l["text"]) for k in
               ("Motivation gets out", "Ego follows", "Discipline stops", "Obsession stays.", "doesn't get in", "Ego is back out", "builds on",
                "Rain arrives", "quits sooner", "Obsession stays longer", "Two tubs", "Discipline steps out", "pushes too far", "at any cost")}
        res = run_bundled(f"""
import {{ END, DAYS, PLAN, CARD_LEN, CARD_TEXT, LANES, TUB, CLOCK, PILL, DAYCARD, DECLINE_AT, HELP, SLUMP, TAGS, bodyAt, cardAt, clockAt, freezeAt, inWater, segAt, pillY, pillRect, pillAnchors, project, rainK, snowK, hudDay }} from "{D}/IceBath.tsx";
const N = Math.round(END * 60);
const J = ["head", "shL", "shR", "elL", "elR", "haL", "haR", "hip", "knL", "knR", "ftL", "ftR"] as const;
let pops: any[] = [], out: any[] = [], wall: any[] = [], pillHit: any[] = [], underWater: any[] = [], oOut: any[] = [], cardLeak: any[] = [], cardHit: any[] = [];
for (let i = 0; i < 4; i++) {{
  let prev: any = null;
  for (let f = 0; f < N; f++) {{
    const t = f / 60, b = bodyAt(i, t);
    if (b.vis < 0.05) {{ prev = null; continue; }}
    const cur = J.map((k) => project(b[k]));
    if (prev) {{ const m = Math.max(...cur.map((q: any, n: number) => Math.hypot(q.x - prev[n].x, q.y - prev[n].y))); if (m > 40) pops.push([i, t, Math.round(m)]); }}
    if (cur.some((q: any) => q.x < 100 || q.x > 880)) out.push([i, t]);
    const s = segAt(i, t).k;
    if (s === "sit" || s === "exit" || s === "enter" || s === "slump") for (const k of ["knL", "knR", "ftL", "ftR"] as const) {{ const p = b[k]; if (p[1] > TUB.rim + 6 && Math.hypot(p[0] - LANES[i], p[2]) > TUB.r) wall.push([i, t, k]); }}
    if (i === 3 && s !== "sit" && s !== "slump") oOut.push([t, s]);
    if (i === 3 && s === "slump" && (b.head[1] > TUB.water - 10 || b.shL[1] > TUB.water - 10)) underWater.push(t);
    prev = cur;
  }}
}}
for (let f = 0; f < N; f += 2) {{ const t = f / 60; const ys = [0, 1, 2, 3].map((i) => pillY(i, t)); if (ys.some((y) => y < PILL.minY - 0.01)) pillHit.push(t);
  const c = cardAt(t); if (c.k > 0) {{ if (t < DAYS[c.d].card || t >= DAYS[c.d].card + CARD_LEN) cardLeak.push(t);
    for (let i = 0; i < 4; i++) {{ const b = bodyAt(i, t); if (b.vis > 0.05 && project(b.head).y - 40 < DAYCARD.y + DAYCARD.h) cardHit.push([i, t]); }} }} }}
// OBSESSION's arms during and after the slump: every point along both arms is above the rim or inside the tub wall (never through
// the staves); DISCIPLINE's reaching arm and the contact on OBSESSION's back are never under any name pill
let armWall: any[] = [], pillOverArm: any[] = [], pillOverBody: any[] = []; const anchorYs = new Set<number>();
const along = (a: any, b: any) => [0, 0.25, 0.5, 0.75, 1].map((u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]);
for (let f = Math.floor((freezeAt(3, 3)! - SLUMP - 0.2) * 60); f < N; f++) {{
  const t = f / 60, o = bodyAt(3, t);
  for (const [s, e, h] of [[o.shL, o.elL, o.haL], [o.shR, o.elR, o.haR]] as any) for (const p of [...along(s, e), ...along(e, h)])
    if (p[1] > TUB.rim - 2 && Math.hypot(p[0] - LANES[3], p[2]) > TUB.r - 2) armWall.push([t, p.map(Math.round)]);
  if (t >= HELP) {{ const d = bodyAt(2, t);
    for (const [a, b] of [[d.shR, d.elR], [d.elR, d.haR]] as any) for (const p of along(a, b)) {{ const q = project(p as any);
      for (let i = 0; i < 4; i++) {{ const r = pillRect(i, t); for (const an of pillAnchors(i, t)) if (an.a > 0.02 && q.x > r.x - 6 && q.x < r.x + r.w + 6 && q.y > an.y - 6 && q.y < an.y + r.h + 6) pillOverArm.push([i, t]); }} }} }}
  // OBSESSION's own pill never crosses its head or arms while it slumps and swaps anchors (no travelling path), and each anchor
  // holds still
  {{ const r = pillRect(3, t), hq = project(o.head), hr = 23 * 1.9 * hq.k;
    for (const an of pillAnchors(3, t)) {{ if (an.a <= 0.02) continue;
      const hit = (x: number, y: number, m: number) => x > r.x - m && x < r.x + r.w + m && y > an.y - m && y < an.y + r.h + m;
      if (hit(hq.x, hq.y, hr)) pillOverBody.push([t, "head", Math.round(an.y)]);
      for (const [s, e, h] of [[o.shL, o.elL, o.haL], [o.shR, o.elR, o.haR]] as any) for (const p of [...along(s, e), ...along(e, h)]) {{ const q = project(p as any); if (hit(q.x, q.y, 4)) pillOverBody.push([t, "arm", Math.round(an.y)]); }}
      anchorYs.add(Math.round(an.y)); }} }}
}}
const quiet = DAYS.slice(1).map((d) => [0.5, 0.3, 0.1, 0.01].map((x) => cardAt(d.card - x).k));
const st = (i: number, t: number) => clockAt(i, t).status;
console.log(JSON.stringify({{ pops: pops.slice(0, 6), out: out.slice(0, 6), wall: wall.slice(0, 6), pillHit: pillHit.slice(0, 3), underWater: underWater.slice(0, 3),
  oOut: oOut.slice(0, 3), armWall: armWall.slice(0, 3), pillOverArm: pillOverArm.slice(0, 3), pillOverBody: pillOverBody.slice(0, 3), anchorYs: [...anchorYs], cardLeak: cardLeak.slice(0, 3), cardHit: cardHit.slice(0, 3), quiet, cardBox: [DAYCARD.y, DAYCARD.y + DAYCARD.h, PILL.minY],
  f0: [0, 1, 2, 3].map((i) => [clockAt(i, 0).value, clockAt(i, 0).running, inWater(i, 0)]),
  freeze: [0, 1, 2].map((i) => DAYS.map((_, d) => {{ const f = freezeAt(i, d); if (f === null) return null; const b = bodyAt(i, f + 1 / 120); return [clockAt(i, f - 0.02).running, clockAt(i, f + 0.02).value, clockAt(i, d + 1 < DAYS.length ? DAYS[d + 1].card + 0.9 : END - 0.05).value, b.hip[1] < TUB.rim, inWater(i, f + 0.02)]; }})),
  oCards: DAYS.slice(1).map((d) => [inWater(3, d.card - 0.05), clockAt(3, d.card - 0.05).running, clockAt(3, d.card + 0.5).value, clockAt(3, d.card + 0.5).status, inWater(3, d.card + CARD_LEN + 0.5), clockAt(3, d.start + 0.5).running]),
  slump: (() => {{ const f = freezeAt(3, 3) as number; return [f, clockAt(3, f - 0.03).running, clockAt(3, f + 0.03).value, clockAt(3, END - 0.05).value, st(3, f + 0.03), st(3, END - 0.05), segAt(3, f - SLUMP / 2).k]; }})(),
  ego365: [segAt(1, 37.6).k, segAt(1, 40.0).k, inWater(1, 40.3), clockAt(1, 39.5).value, st(1, 39.5), clockAt(1, DECLINE_AT + 0.05).value, st(1, DECLINE_AT + 0.05), st(1, END - 0.05), bodyAt(1, 39.5).vis],
  help: [HELP, segAt(2, HELP + 0.5).k, (() => {{ const b = bodyAt(2, HELP + 2), o = bodyAt(3, HELP + 2); return Math.round(Math.hypot(b.haR[0] - o.neck[0], b.haR[1] - o.neck[1], b.haR[2] - o.neck[2])); }})()],
  status: [[st(0, 3.0), st(1, 5.0), st(2, 6.0), st(3, 12.7)], [st(0, 15.5), st(1, 17.0), st(2, 22.0), st(3, 23.5)], [st(0, 27), st(1, 28), st(2, 34.2), st(3, 36.5)], [st(0, 47), st(1, 47), st(2, 47), st(3, 49)]],
  starts: DAYS.map((d) => [d.start, [0, 1, 2, 3].map((i) => segAt(i, d.start + 0.01).k)]),
  plan: PLAN, freezes: [0, 1, 2, 3].map((i) => DAYS.map((_, d) => freezeAt(i, d))), cards: DAYS.map((d) => d.card), cardLen: CARD_LEN, tags: TAGS, cardText: CARD_TEXT,
  weather: [rainK(20), rainK(30), snowK(30), snowK(45), rainK(45)], hud: [hudDay(DAYS[1].card + 0.5), hudDay(DAYS[1].card + CARD_LEN + 0.01)],
  clockBoxes: LANES.map((x) => [x - CLOCK.w / 2, x + CLOCK.w / 2]) }}));
""")
        self.assertEqual(res["pops"], [], res["pops"])
        self.assertEqual(res["out"], [], res["out"])  # every character stays inside the x 100–880 column
        self.assertEqual(res["wall"], [], res["wall"])  # legs never poke through a tub wall
        self.assertEqual(res["pillHit"], [])
        # equal start: all four in identical tubs, every clock at 0.0 and running from frame 0
        self.assertEqual(res["f0"], [["0.0", True, True]] * 4)
        for row in res["starts"][1:]:  # a new day starts with everyone who came in the water (EGO on Day 365 stands outside)
            self.assertTrue(all(k in ("sit", "hidden", "decline") for k in row[1]), row)
        # one clock rule for the ones who climb out: runs in the water, freezes as the hips clear the rim, holds until the next card
        for i, days in enumerate(res["freeze"]):
            for d, fz in enumerate(days):
                if fz is None:
                    continue
                running_before, at_freeze, later, hips_over_rim, still_in = fz
                self.assertTrue(running_before and hips_over_rim and not still_in, (i, d, fz))
                if d < 3:
                    self.assertEqual(at_freeze, later, (i, d))
                self.assertEqual(float(at_freeze), res["plan"][i][d]["c"])
        # OBSESSION never climbs out: in the water with its clock running right up to each card, the clock stops under the card
        # (no status), it is still in the water after the card and starts again with the others
        self.assertEqual(res["oOut"], [], res["oOut"])
        for row in res["oCards"]:
            self.assertEqual((row[0], row[1], row[3], row[4], row[5]), (True, True, "", True, True), row)
        # Day 365: the slump stops its clock (STOPPED) and holds; it stays above the water; no trophy for staying in
        f, running, at_f, at_end, s_f, s_end, mid = res["slump"]
        self.assertTrue(running and mid == "slump")
        self.assertEqual((at_f, at_end, s_f, s_end), ("9.4", "9.4", "STOPPED", "STOPPED"))
        self.assertEqual(res["underWater"], [])
        self.assertEqual(res["armWall"], [], res["armWall"])  # forearms rest on top of the rim, never through the staves
        self.assertEqual(res["pillOverArm"], [], res["pillOverArm"])  # nothing hides DISCIPLINE's hand on OBSESSION's back
        self.assertEqual(res["pillOverBody"], [], res["pillOverBody"])  # OBSESSION's pill never crosses its own head or arms
        self.assertEqual(len(res["anchorYs"]), 2, res["anchorYs"])  # two fixed spots (above-head, tub front), no path between
        self.assertEqual(res["tags"], [{"i": 2, "text": "EVERY DAY"}])
        # EGO comes on Day 365, never gets in: 0.0, GAVE UP from DECLINE_AT, distinct from MOTIVATION's NO SHOW
        self.assertEqual(res["ego365"], ["in", "decline", False, "0.0", "", "0.0", "GAVE UP", "GAVE UP", 1])
        # DISCIPLINE notices: it walks over after the slump and rests a hand on OBSESSION's back
        self.assertGreater(res["help"][0], f)
        self.assertEqual(res["help"][1], "help")
        self.assertLess(res["help"][2], 70)
        self.assertEqual(res["status"], [["GAVE UP", "GAVE UP", "OUT", ""], ["NO SHOW", "GAVE UP", "OUT", ""],
                                         ["NO SHOW", "GAVE UP", "OUT", ""], ["NO SHOW", "GAVE UP", "OUT", "STOPPED"]])
        self.assertEqual(res["hud"], [0, 1])  # the header / clocks switch only once the card has cleared
        # each card owns its own window: nothing of any card in the half-second before the next one, never another card's text,
        # and the card sits in the band between the HUD and the highest name pill, clear of every head
        self.assertEqual(res["cardLeak"], [])
        self.assertTrue(all(k == 0 for row in res["quiet"] for k in row), res["quiet"])
        self.assertTrue(res["cardBox"][0] >= 360 and res["cardBox"][1] <= res["cardBox"][2] - 6, res["cardBox"])
        self.assertEqual(res["cardHit"], [])
        self.assertEqual(res["cardText"][1:], ["30 DAYS LATER", "100 DAYS LATER", "365 DAYS LATER"])
        P = res["plan"]
        # the earned outcome, on mute: DISCIPLINE shows up all four days and builds a little each time; EGO quits sooner each time
        # and finally won't get in; MOTIVATION never comes back; OBSESSION never gets out and finally pushes too far
        T2 = [p["c"] for p in P[2]]
        self.assertTrue(all(p["k"] == "OUT" for p in P[2]) and T2 == sorted(T2) and len(set(T2)) == 4)
        self.assertEqual([p["k"] for p in P[0]], ["GAVE UP", "NO SHOW", "NO SHOW", "NO SHOW"])
        self.assertTrue(P[1][0]["c"] > P[1][1]["c"] > P[1][2]["c"] and P[1][3]["k"] == "DECLINE")
        self.assertEqual([p["k"] for p in P[3]], ["STAY", "STAY", "STAY", "STOPPED"])
        # weather changes for every lane at once (one shared sky): rain on Day 100 only, snow from Day 365
        self.assertEqual([round(x, 2) for x in res["weather"]], [0, 1, 0, 1, 0])
        self.assertTrue(all(b[1] + 20 <= a[0] for b, a in zip(res["clockBoxes"], res["clockBoxes"][1:])))  # ≥ 20 px between cards
        self.assertTrue(res["clockBoxes"][0][0] >= 100 and res["clockBoxes"][-1][1] <= 880)
        # Adam describes what is already on screen
        F = res["freezes"]
        for key, at in (("Motivation gets out", F[0][0]), ("Ego follows", F[1][0]), ("Discipline stops", F[2][0]), ("Ego is back out", F[1][1]),
                        ("builds on", F[2][1]), ("quits sooner", F[1][2]), ("Discipline steps out", F[2][3]), ("pushes too far", F[3][3])):
            self.assertLess(at, cue[key], key)
        self.assertLess(cue["Obsession stays."], res["cards"][1] - 1.0)
        self.assertLess(cue["Obsession stays longer"], res["cards"][3] - 1.0)
        self.assertGreater(cue["at any cost"], F[3][3])
        self.assertGreaterEqual(cue["doesn't get in"], res["cards"][1] + res["cardLen"])
        self.assertGreaterEqual(cue["Rain arrives"], res["cards"][2] + res["cardLen"])
        self.assertGreaterEqual(cue["Two tubs"], res["cards"][3] + res["cardLen"])

    def test_the_whole_scene_is_the_baked_full_3d_layer(self):
        scene = read(f"{RACE_DIR}/IceBath.tsx")
        self.assertIn('export const SCENE_3D = "race/ice-bath-3d.mp4"', scene)
        self.assertIn("<OffthreadVideo src={staticFile(SCENE_3D)}", scene)
        for flat in ("<Racer", "<Stickman", "<circle"):
            self.assertNotIn(flat, scene)
        three = read("rnd/tooling-benchmark/IceBath3D.tsx")
        self.assertIn('id="rnd-ice-bath"', read("rnd/tooling-benchmark/Root.tsx"))
        for bad in ("blood", "wound", "hypotherm", "faint", "drown"):
            self.assertNotIn(bad, three.lower() + scene.lower())
        layer = ROOT / "public/race/ice-bath-3d.mp4"
        self.assertTrue(layer.exists())
        if shutil.which("ffprobe"):
            out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                                  "stream=width,height,r_frame_rate,nb_read_packets", "-of", "json", str(layer)], capture_output=True, text=True, check=True)
            st = json.loads(out.stdout)["streams"][0]
            self.assertEqual((st["width"], st["height"], st["r_frame_rate"], int(st["nb_read_packets"])), (1080, 1920, "60/1", round(54.9 * 60)))


class ComfortClimbTests(unittest.TestCase):
    """Comfort Climb (-xJKW_K_KDA, 37.014 s → 40.000 s) — owner + Gemini pre-approval Dec 14 6:15 PM PKT, Codex's measured
    [READY FOR CLAUDE CODE: COMFORT CLIMB] map: exactly two actors (HERO, COMFORT), the source trap order with policy-safe physical
    substitutes that wait on the upper treads from frame 0 and stay on the stairs once rejected, elastic cords with both endpoints
    on something, a clean Hero insert with Comfort fully off screen, Adam by 0.30 s, one-line end stamp, #shorts-free metadata."""
    FIX = ROOT / "config/fixtures/comfort-climb-what-keeps-you-climbing.json"
    SCRIPT = ["Comfort makes the first offer.", "He keeps climbing.", "The screen wants his attention.", "Now something pulls him back.",
              "His next step stays forward.", "A shortcut takes its place.", "Then comes one more screen.", "The doubts block his way.",
              "One obstacle gives way.", "He keeps his foot moving.", "The easy exit opens.", "He chooses the stairs.",
              "Another offer waits ahead.", "The landing is close now.", "It rolls away.", "Comfort blocks the way.",
              "Discipline steps past him.", "Keep moving up."]

    def test_the_fixture_matches_the_measured_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text(encoding="utf-8"))
        self.assertEqual((v["race"]["layout"], v["reference"]), ("comfort-climb", {"id": "-xJKW_K_KDA", "seconds": 37.014}))
        self.assertEqual(v["race"]["seconds"], 40.0)
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v) + rs.music_pool_failures(v), [])
        self.assertEqual([r["name"] for r in v["race"]["racers"]], ["COMFORT", "DISCIPLINE"])  # two actors, never a third
        self.assertEqual((v["race"]["end_prompt"], v["race"]["header"]), ("KEEP MOVING UP", ""))  # one-line stamp, no permanent header
        self.assertEqual(v["race"]["music"]["track"], "phonk-heavy-4.mp3")

    def test_metadata_is_codexs_shorts_free_set(self):
        v = json.loads(self.FIX.read_text(encoding="utf-8"))
        m = v["upload_meta"]
        self.assertEqual(upload_meta.validate_race_clean(m), [])
        self.assertEqual((m["title"], m["tags"], m["pinned_comment"]), ("What Keeps You Climbing?", ["focus", "followthrough", "consistency"], "What would make you pause on that staircase?"))
        self.assertEqual(m["description"], "Comfort keeps making offers. Discipline keeps climbing. #focus #followthrough #consistency")
        self.assertNotIn("shorts", json.dumps(v).lower())

    def test_adam_speaks_the_script_from_frame_zero_without_overlaps_or_dead_air(self):
        vo = json.loads(self.FIX.read_text(encoding="utf-8"))["race"]["voiceover"]
        self.assertEqual([l["text"] for l in vo], self.SCRIPT)
        self.assertEqual({l["voice"] for l in vo}, {"pNInz6obpgDQGcFmaJgB"})
        self.assertTrue(all(l["licence"] == "commercial:starter" and l["model"] == "eleven_v4" and (ROOT / "public/voiceovers" / l["file"]).exists() for l in vo))
        self.assertLessEqual(vo[0]["at"], 0.30)
        self.assertTrue(all(a["at"] + a["dur"] + 0.3 <= b["at"] + 1e-9 for a, b in zip(vo, vo[1:])))
        self.assertLessEqual(max(b["at"] - (a["at"] + a["dur"]) for a, b in zip(vo, vo[1:])), 2.4)
        self.assertLessEqual(vo[-1]["at"] + vo[-1]["dur"], 40.0 - 0.5 + 1e-9)
        scene = read(f"{RACE_DIR}/ComfortClimb.tsx")
        self.assertEqual(json.loads(scene.split("export const VO_WINDOWS: [number, number][] = ")[1].split(";")[0]),
                         [[l["at"], round(l["at"] + l["dur"], 3)] for l in vo])

    def test_layout_is_registered_and_fixture_passes_independently_of_schedule(self):
        self.assertIn('"comfort-climb": comfortClimb', read(f"{RACE_DIR}/RaceStudio.tsx"))
        self.assertIn('"comfort-climb": FIXED_WIDE', read(f"{RACE_DIR}/spec.ts"))
        video, res, _ = gen.fixture_video({"fixture": "config/fixtures/comfort-climb-what-keeps-you-climbing.json"}, "20991231-04")
        self.assertTrue(gen.passed(res), res)

    def test_only_the_original_and_approved_recovery_slots_use_comfort_climb(self):
        pins = json.loads((ROOT / "config/slot-pins.json").read_text(encoding="utf-8"))
        # The original Dec 15 run skipped daily. Dec 16 at 15:00 PKT is its one recovery.
        approved = {"20261215-16", "20261216-10"}
        self.assertEqual({k for k, v in pins.items() if "comfort-climb" in json.dumps(v)}, approved)
        for slot in sorted(approved):
            with self.subTest(slot=slot):
                self.assertEqual(pins[slot]["fixture"], self.FIX.relative_to(ROOT).as_posix())
                video, res, _ = gen.fixture_video(pins[slot], slot)
                self.assertTrue(gen.passed(res), res)
                self.assertEqual(video["race"]["layout"], "comfort-climb")
                self.assertEqual(video["audio"], "phonk-heavy-4.mp3")

    def test_choreography_props_cords_and_overlays_hold_every_frame(self):
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import * as C from "{D}/ComfortClimb.tsx";
const N = Math.round(C.END * 60), J = ["head", "shL", "shR", "elL", "elR", "haL", "haR", "hip", "knL", "knR", "ftL", "ftR"] as const;
const on = (p: any) => p.x > 0 && p.x < 1080 && p.y > 0 && p.y < 1920;
const R: any = {{ pops: [], heroOut: [], comfortClipped: [], insertLeak: [], pierce: [], hover: [], propJump: [], propGone: [], cordBad: [], tagOut: [], tagCallout: [], tagTag: [], tagHead: [], tagSign: [], sfxLoud: [] }};
let prev: any = null;
const lastProp = C.PROPS.map((_: any, i: number) => C.propAt(i, 0).p);
for (let f = 0; f < N; f++) {{
  const t = f / 60, b = C.bodies(t), cam = C.camAt(t);
  const cur = b.map((x: any) => J.map((k) => C.project(x[k], t)));
  if (prev) cur.forEach((list: any, w: number) => list.forEach((q: any, n: number) => {{ const p = prev[w][n]; if (on(p) && on(q)) {{ const d = Math.hypot(q.x - p.x, q.y - p.y); if (d > 40) R.pops.push([t, w, J[n], Math.round(d)]); }} }}));
  prev = cur;
  if (cur[0].some((q: any) => q.x < 100 || q.x > 880 || q.y < 430)) R.heroOut.push(t);
  const ramp = (t > C.INSERT[0] && t < C.INSERT[1]) || (t > C.INSERT[2] && t < C.INSERT[3]);
  const cin = cur[1].filter(on).length;
  if (!ramp && cin > 0 && cin < J.length) R.comfortClipped.push(t);
  if (!ramp && cin === J.length && cur[1].some((q: any) => q.x < 100 || q.x > 880 || q.y < 430)) R.comfortClipped.push(t);
  if (t >= C.INSERT[1] && t <= C.INSERT[2] && cin > 0) R.insertLeak.push(t);
  for (const x of b) for (const k of ["ftL", "ftR"] as const) {{
    const p = x[k], kk = Math.floor(p[0] / C.RUN), top = kk > C.LAST ? C.treadTop(C.LAST + 1) : C.treadTop(Math.max(0, kk));
    if (p[1] > top + 1) R.pierce.push([t, k, Math.round(p[1] - top)]);
  }}
  const hs = C.heroS(t);
  if (Math.abs(hs - Math.round(hs)) < 1e-6) for (const k of ["ftL", "ftR"] as const) {{ const p = b[0][k], kk = Math.floor(p[0] / C.RUN); if (kk <= C.LAST + 1 && Math.abs(p[1] - C.treadTop(Math.min(kk, C.LAST + 1))) > 1) R.hover.push([t, k]); }}
  C.PROPS.forEach((_: any, i: number) => {{ const s = C.propAt(i, t), q = lastProp[i]; const d = Math.hypot(s.p[0] - q[0], s.p[1] - q[1], s.p[2] - q[2]); if (d > 45) R.propJump.push([t, s.kind, Math.round(d)]); lastProp[i] = s.p; }});
  for (const c of C.cords(t)) if (![...c.a, ...c.b].every(Number.isFinite)) R.cordBad.push(t);
  for (const who of [0, 1] as const) {{
    if (C.tagVisible(t, who) <= 0) continue;
    const r = C.tagRect(t, who);
    const overlaps = (p: any, rx: number, ry: number) =>
      r.x < p.x + rx * p.k && r.x + r.w > p.x - rx * p.k && r.y < p.y + ry * p.k && r.y + r.h > p.y - ry * p.k;
    for (const actor of b) if (overlaps(C.project(actor.head, t), C.HEAD_RADIUS, C.HEAD_RADIUS)) R.tagHead.push([t, who]);
    const door = C.propAt(6, t);
    if (door.open === 1 && overlaps(C.project([door.p[0], door.p[1] - 266, door.p[2] + 2], t), 56, 20)) R.tagSign.push([t, who]);
    if (r.x < 100 - 1e-6 || r.x + r.w > 880 + 1e-6 || r.y < 452 - 1e-6) R.tagOut.push([t, who]);
    const cb = C.CALLOUT_BOX; if (C.CALLOUTS.some((c: any) => t >= c.t0 && t < c.t1) && r.y + r.h + 10 > cb.y) R.tagCallout.push([t, who]);
  }}
  if (C.tagVisible(t, 0) > 0.05 && C.tagVisible(t, 1) > 0.05) {{ const a = C.tagRect(t, 0), b = C.tagRect(t, 1);
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) R.tagTag.push(+t.toFixed(3)); }}
}}
// every offer waits on the upper treads from frame 0 (dim), and stays where it was rejected to the end
const staged = C.PROPS.map((d: any, i: number) => d.send - 0.4 > 0 ? C.propAt(i, 0).staged : true);
const kept = C.PROPS.map((d: any, i: number) => {{ const a = C.propAt(i, d.r1 + 0.8).p, z = C.propAt(i, C.END - 1 / 60).p; return Math.hypot(a[0] - z[0], a[1] - z[1], a[2] - z[2]) < 1; }});
for (const s of C.SFX_AT) {{ const tt = s.at / 60; if (C.VO_WINDOWS.some(([a, b]: any) => tt > a - 0.1 && tt < b + 0.1) && s.volume > 0.22 + 1e-9) R.sfxLoud.push([tt, s.name]); }}
// frame 0: Hero is already climbing and the first offer is already moving
const h0 = C.bodies(0)[0], h6 = C.bodies(0.1)[0], st0 = C.propAt(0, 0).p, st6 = C.propAt(0, 0.1).p;
const f0 = {{ hero: Math.hypot(h6.ftR[0] - h0.ftR[0], h6.ftR[1] - h0.ftR[1]) + Math.hypot(h6.ftL[0] - h0.ftL[0], h6.ftL[1] - h0.ftL[1]), offer: Math.hypot(st6[0] - st0[0], st6[1] - st0[1]) }};
const words = C.CALLOUTS.map((c: any) => c.text.split(" ").length);
console.log(JSON.stringify({{ ...Object.fromEntries(Object.entries(R).map(([k, v]: any) => [k, v.slice(0, 6).concat(v.length > 6 ? [["…", v.length]] : [])])),
  counts: Object.fromEntries(Object.entries(R).map(([k, v]: any) => [k, v.length])), staged, kept, f0, words, bodies: C.bodies(5).length, labels: C.LABELS,
  landing: [C.heroS(C.LANDING_AT), C.LAST + 1, C.LANDING_AT, C.PROMPT_AT],
  // The leg crosses the sign. Count only fully visible frames, excluding the callout fades.
  // The strap finishes pulling the sign at 20.5 s, at the end of step 16.
  doubtGaps: Array.from({{length: 1230 - 1122 + 1}}, (_, i) => (1122 + i) / 60).filter(t => {{
    const active = C.CALLOUTS.find(c => t >= c.t0 && t < c.t1);
    return active?.text !== "SELF DOUBT" || t < active.t0 + 0.15 || t > active.t1 - 0.2;
  }}),
  stamp: [C.PROMPT, C.STAMP_Y], callouts: C.CALLOUTS.map((c: any) => c.text) }}));
""")
        step, lip, contact, reveal = res["landing"]
        self.assertEqual(res["doubtGaps"], [], "SELF DOUBT must remain readable at 18.70–20.50 s")
        self.assertEqual(step, lip)
        self.assertLess(contact, reveal)
        self.assertEqual(res["counts"], {k: 0 for k in res["counts"]}, {k: v for k, v in res.items() if k in res["counts"] and v})
        self.assertEqual(res["bodies"], 2)
        self.assertEqual(res["labels"], ["DISCIPLINE", "COMFORT"])
        self.assertTrue(all(res["staged"]), res["staged"])
        self.assertTrue(all(res["kept"]), res["kept"])
        self.assertGreater(res["f0"]["hero"], 2)
        self.assertGreater(res["f0"]["offer"], 2)
        self.assertTrue(all(2 <= w <= 3 for w in res["words"]), res["callouts"])
        self.assertEqual(res["callouts"], ["TAKE A SEAT", "STILL CLIMBING", "KEEP MOVING", "SELF DOUBT", "NOT TODAY", "MAKE ROOM"])
        self.assertEqual(res["stamp"], ["KEEP MOVING UP", [310, 360]])

    def test_the_scene_has_no_banned_props_or_extra_people(self):
        src = read(f"{RACE_DIR}/ComfortClimb.tsx") + (ROOT / "rnd/tooling-benchmark/ComfortClimb3D.tsx").read_text(encoding="utf-8")
        code = re.sub(r"//[^\n]*|\{/\*.*?\*/\}", "", src).lower()  # the code itself, not the comments that name what is banned
        for banned in ("bottle", "beer", "wine", "cocktail", "casino", "slot", "jackpot", "sevens", "soda", "drink", "cup"):
            self.assertNotIn(banned, code, banned)
        self.assertIn("SignatureActor as Figure", src)
        self.assertEqual(src.count("<Figure "), 2)
        for actor in ("hero", "comfort"):
            self.assertIn(f"<Figure body={{{actor}}} rig={{cast.{actor}}}", src)

    def test_the_baked_layer_matches_the_runtime(self):
        layer = ROOT / "public/race/comfort-climb-3d.mp4"
        self.assertTrue(layer.exists())
        p = json.loads(subprocess.run(["ffprobe", "-v", "error", "-count_frames", "-show_entries", "stream=width,height,r_frame_rate,nb_read_frames", "-of", "json", str(layer)], capture_output=True, text=True).stdout)["streams"][0]
        self.assertEqual((p["width"], p["height"], p["r_frame_rate"], p["nb_read_frames"]), (1080, 1920, "60/1", "2400"))


class FakeFriendTests(unittest.TestCase):
    """Fake Friend vs Real Friend (unihdJSBYCk, 62.254 s) — owner Dec 14 4:12 PM PKT Claude Code green light (this video ONLY), Codex
    Dec 14 measured map + two-actor script, Gemini 11:25 AM script lock and 4:32 PM Take 2 correction (laugh → slip → muddy landing →
    recovery, a bare muddy forearm in front of the friend's face, 7.60 "His friend can't stop laughing."). Ten matched takes, always
    FAKE then REAL, two actors max, full 3D, Adam by 0.30 s, #shorts-free metadata."""
    FIX = ROOT / "config/fixtures/fake-friend-beyond-the-easy-moments.json"
    SCRIPT = ["The mess is bad. Feeling alone is worse.", "He means well.", "His friend can't stop laughing.", "Now they're in it together.",
              "Then comes a message he can't undo.", "For a moment, he can lean on someone.", "But what about the morning after?",
              "He won't have to face that alone either.", "A tiny loss can feel huge.", "Especially when everyone else looks fine.",
              "No advice this time.", "Just someone willing to look silly too.", "Now he's dreading the comparison.",
              "He's already measuring himself against his friend.", "He expects to be the disappointment.", "Then the comparison loses its sting.",
              "The last moment isn't about bad luck.", "It's about who gets left outside.", "He could keep the comfortable spot.",
              "He chooses company over comfort."]

    def test_the_fixture_matches_the_reference_runtime_and_passes_its_checks(self):
        v = json.loads(self.FIX.read_text(encoding="utf-8"))
        self.assertEqual((v["race"]["layout"], v["reference"]), ("fake-friend", {"id": "unihdJSBYCk", "seconds": 62.254}))
        self.assertEqual(v["race"]["seconds"], 61.0)
        self.assertEqual(rs.runtime_failures(v) + rs.music_loop_failures(v) + rs.voiceover_failures(v) + rs.camera_key_failures(v) + rs.music_pool_failures(v), [])
        self.assertEqual([r["name"] for r in v["race"]["racers"]], ["FAKE FRIEND", "REAL FRIEND"])  # two labels, never a third actor
        self.assertEqual(v["race"]["end_prompt"], "WHO STAYS BESIDE YOU?")

    def test_metadata_is_the_locked_shorts_free_set(self):
        m = json.loads(self.FIX.read_text(encoding="utf-8"))["upload_meta"]
        self.assertEqual(upload_meta.validate_race_clean(m), [])
        self.assertEqual(m["title"], "Friendship Beyond the Easy Moments")
        self.assertEqual(m["tags"], ["friendship", "companionship", "loyalty", "shared moments"])
        self.assertEqual(m["pinned_comment"], "Which response felt most familiar?")
        self.assertNotIn("shorts", json.dumps(m).lower())

    def test_adam_speaks_the_locked_script_from_frame_zero_without_overlaps_or_dead_air(self):
        vo = json.loads(self.FIX.read_text(encoding="utf-8"))["race"]["voiceover"]
        self.assertEqual([l["text"] for l in vo], self.SCRIPT)
        self.assertNotIn("This one doesn't mind looking ridiculous.", [l["text"] for l in vo])  # retired by the 4:32 PM lock
        self.assertEqual([next(l["at"] for l in vo if l["text"].startswith(k)) for k in ("His friend", "Now they")], [7.60, 10.25])  # Gemini 4:32 PM lock
        self.assertEqual({l["voice"] for l in vo}, {"pNInz6obpgDQGcFmaJgB"})
        self.assertTrue(all(l["licence"] == "commercial:starter" and (ROOT / "public/voiceovers" / l["file"]).exists() for l in vo))
        self.assertLessEqual(vo[0]["at"], 0.30)
        self.assertTrue(all(a["at"] + a["dur"] + 0.3 <= b["at"] + 1e-9 for a, b in zip(vo, vo[1:])))
        self.assertLessEqual(max(b["at"] - (a["at"] + a["dur"]) for a, b in zip(vo, vo[1:])), 2.4)
        self.assertLessEqual(vo[-1]["at"] + vo[-1]["dur"], 61.0 - 0.5)
        scene = read(f"{RACE_DIR}/FakeFriend.tsx")
        self.assertEqual(json.loads(scene.split("export const VO_WINDOWS: [number, number][] = ")[1].split(";")[0]),
                         [[l["at"], round(l["at"] + l["dur"], 3)] for l in vo])
        # Gemini 5:32 PM / Codex 5:43 PM: no Take 2 speech at or after the 12.00 s cut (v4 keeps 10.25, its silent padding trimmed)
        take2 = [l for l in vo if 6.0 <= l["at"] < 12.0]
        self.assertTrue(take2 and all(l["at"] + l["dur"] <= 12.0 for l in take2), take2)

    def test_layout_is_registered_and_pinned_to_one_slot(self):
        self.assertIn('"fake-friend": fakeFriend', read(f"{RACE_DIR}/RaceStudio.tsx"))
        self.assertIn('"fake-friend": FIXED_WIDE', read(f"{RACE_DIR}/spec.ts"))
        pins = json.loads((ROOT / "config/slot-pins.json").read_text(encoding="utf-8"))
        keys = [k for k, v in pins.items() if v.get("fixture", "").endswith("fake-friend-beyond-the-easy-moments.json")]
        self.assertEqual(keys, ["20261215-04", "20261215-10"])  # 9 AM candidate + owner one-time 3 PM pin (Dec 15 12:48 PM PKT)
        video, res, _ = gen.fixture_video(pins[keys[0]], keys[0])
        self.assertTrue(gen.passed(res), res)

    def test_choreography_is_continuous_in_frame_and_matches_the_locked_takes(self):
        D = (ROOT / RACE_DIR).as_posix()
        res = run_bundled(f"""
import {{ UMB_R, carX, END, TAKES, B, GROUND, L, X, project, bodies, takeAt, cloth, cleanK, mudOn, scoops, papers, weights, WEIGHTS_DOWN, umbrella, pushZoom, PROMPT_AT, SFX_AT, VO_WINDOWS, tagRect, HUD, phoneBubble }} from "{D}/FakeFriend.tsx";
const N = Math.round(END * 60), J = ["head", "shL", "shR", "elL", "elR", "haL", "haR", "hip", "knL", "knR", "ftL", "ftR"] as const;
let pops: any[] = [], out: any[] = [], sink: any[] = [], hud: any[] = [], prev: any = null, prevTake = -1;
let gripGap = 0, wJump = 0, prevW: any = null, under: any[] = [];
let pierce: any[] = [], clothReal = 0, cleanReal = 0, reachMin = 1e9, scoopLeft: any[] = [], weightsMoved: any[] = [], umbFriend: any[] = [], tagHud: any[] = [];
for (let f = 0; f < N; f++) {{
  const t = f / 60, T = takeAt(t), b = bodies(t);
  const cur = b.flatMap((x: any) => J.map((k) => project(x[k])));
  if (prev && T.i === prevTake) {{ const m = Math.max(...cur.map((q: any, n: number) => Math.hypot(q.x - prev[n].x, q.y - prev[n].y))); if (m > 40) pops.push([t, Math.round(m)]); }}
  prev = cur; prevTake = T.i;
  if (pushZoom(t) === 1 && cur.some((q: any) => q.x < 100 || q.x > 880)) out.push(t);
  if (cur.some((q: any) => q.y < 430)) hud.push(t);
  for (const x of b) for (const k of ["ftL", "ftR"] as const) if (x[k][1] > GROUND + 1) sink.push([t, k]);
  const hd = b[1].head;
  for (const k of ["haL", "haR", "elL", "elR"] as const) {{ const p = b[0][k]; if (Math.hypot(p[0] - hd[0], p[1] - hd[1], p[2] - hd[2]) < L.head) pierce.push([t, k]); }}
  if (T.kind === "mud" && T.real) {{ if (cloth(t, b[0])) clothReal++; if (cleanK(t) > 0) cleanReal++; if (T.u > B.reach[1] && T.u < B.reach[2]) reachMin = Math.min(reachMin, Math.abs(b[0].haR[0] - hd[0]) + Math.abs(b[0].haR[1] - hd[1])); }}
  const sc = scoops(t, b); if (sc && T.u > B.drop[1] + 0.01 && !("landed" in sc.scoop[1])) scoopLeft.push(t);
  const w = weights(t, b as any); if (w && T.u > B.carry[2] && T.u < B.lift[0] && (w[0] !== WEIGHTS_DOWN[0] || w[1] !== WEIGHTS_DOWN[1])) weightsMoved.push(t);
  if (w && T.u >= B.lift[0]) gripGap = Math.max(gripGap, Math.hypot(w[0][0] - b[0].haL[0], w[0][1] - b[0].haL[1]), Math.hypot(w[1][0] - b[1].haL[0], w[1][1] - b[1].haL[1]));
  if (w && prevW) wJump = Math.max(wJump, ...[0, 1].map((n) => Math.hypot(w[n][0] - prevW[n][0], w[n][1] - prevW[n][1])));
  prevW = w;
  for (const x of b) for (const k of J) if (x[k][1] > GROUND + 1) under.push([+t.toFixed(3), k]);
  const u = umbrella(t, b[0]); if (u && u.open > 0.5 && u.flying === 0 && Math.abs(u.grip[0] - b[1].head[0]) < 150) umbFriend.push(t);
  if (f % 6 === 0 && t < PROMPT_AT - 0.2) {{ const r = tagRect(t); if (r.y < HUD.y + HUD.h + 20) tagHud.push(t); }}
}}
const at = (t: number) => {{ const p = papers(t, bodies(t)); return p ? p.map((x: any) => [x.mark, Math.round(x.flip * 100) / 100]) : null; }};
const sfxIn = SFX_AT.filter((s: any) => VO_WINDOWS.some(([a, b]: any) => s.at / 30 > a - 0.1 && s.at / 30 < b + 0.1) && s.volume > 0.22);
const flyAt = umbrella(PROMPT_AT, bodies(PROMPT_AT)[0]);
// Codex QA Dec 15: the FAKE FRIEND tag never covers the companion's page in FAKE grades (every frame: >= 25 px clear, top >= 430, no jump)
let tagClear = 1e9, tagTop = 1e9, tagJump = 0, tagLiftMax = 0, prevTy: number | null = null;
for (let f = Math.round(36.5 * 60); f < Math.round(42.5 * 60); f++) {{ const t = f / 60, pp = papers(t, bodies(t) as any)!, q = pp[0].p, fl = Math.PI * (1 - pp[0].flip);
  const cs = [-1, 1].flatMap((a) => [-1, 1].map((b) => project([q[0] + a * 48 * Math.cos(fl), q[1] + b * 64, q[2] - a * 48 * Math.sin(fl)] as any)));
  const r = tagRect(t), px0 = Math.min(...cs.map((c) => c.x)), px1 = Math.max(...cs.map((c) => c.x)), py0 = Math.min(...cs.map((c) => c.y));
  if (r.x < px1 && px0 < r.x + r.w) tagClear = Math.min(tagClear, py0 - (r.y + r.h));
  tagTop = Math.min(tagTop, r.y); if (prevTy !== null) tagJump = Math.max(tagJump, Math.abs(r.y - prevTy)); prevTy = r.y; }}
const tagRaise = tagRect(38.5).y - tagRect(41.5).y;
// Codex QA Dec 15: IT'S OVER reads at phone width — the bubble shows at 12.9 / 19.6, >= 44 px type, inside the frame, clear of tag and HUD
let bubbleBad = 0; const bubbleAt = [12.9, 19.6].map((tt) => {{ const r = phoneBubble(tt); return !!r && r.k > 0.9 && r.size >= 44; }});
for (let f = 12 * 60; f < 24 * 60; f++) {{ const t = f / 60, r = phoneBubble(t); if (!r) continue; const g = tagRect(t);
  const hit = (a: any, b: any) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  if (r.x < 100 || r.x + r.w > 1040 || r.y < HUD.y + HUD.h + 20 || hit(r, g) || hit(r, HUD)) bubbleBad++; }}
const umbGone = [59.1, 59.2, 59.4, 60.9].map((tt) => {{ const u = umbrella(tt, bodies(tt)[0]); if (!u) return true; const p = project(u.grip), r = UMB_R * p.k; return p.x - r > 1080 || p.y + r < 0 || p.x + r < 0; }});
console.log(JSON.stringify({{ takes: TAKES.map((x: any) => [x.t0, x.kind, x.real]), pops, out: out.length, hud: hud.length, sink: sink.length, pierce, clothReal, cleanReal, reachMin,
  scoopLeft: scoopLeft.length, weightsMoved: weightsMoved.length, umbFriend: umbFriend.length, tagHud: tagHud.length, sfxIn: sfxIn.length,
  tagClear, tagTop, tagJump, tagRaise, bubbleAt, bubbleBad, fakeGrades: at(39.0), realGrades: at(47.0), flyY: flyAt ? project(flyAt.grip).y : null, flyX: flyAt ? project(flyAt.grip).x : null, umbGone,
  push: [pushZoom(4.4), pushZoom(5.2), pushZoom(6.1)], seat: project(bodies(10.2)[0].hip).y, gripGap, wJump, under: under.slice(0, 6), nUnder: under.length,
  car0: [carX(0), carX(6)], armDown: Math.hypot(bodies(11.95)[0].haR[0] - bodies(11.95)[1].head[0], bodies(11.95)[0].haR[1] - bodies(11.95)[1].head[1]) }}));
""")
        self.assertEqual(res["takes"], [[0, "mud", False], [6, "mud", True], [12, "break", False], [18.25, "break", True], [24.5, "scoop", False],
                                        [30.5, "scoop", True], [36.5, "grades", False], [42.5, "grades", True], [48.5, "rain", False], [55, "rain", True]])
        self.assertEqual(res["pops"], [])  # continuous inside every take (only the matched resets cut)
        self.assertEqual((res["out"], res["hud"], res["sink"]), (0, 0, 0))  # x 100–880, action under the HUD, feet on the pavement
        self.assertEqual(res["pierce"], [])  # every contact stays in front of / beside the friend's head, never through it
        self.assertEqual((res["clothReal"], res["cleanReal"]), (0, 0))  # REAL / MUD: no cloth, no clean-face wipe
        self.assertLess(res["reachMin"], 2 * L_HEAD_PX)  # the bare muddy forearm is up at the friend's face region 11.25–11.75
        self.assertEqual((res["scoopLeft"], res["weightsMoved"], res["umbFriend"]), (0, 0, 0))
        self.assertEqual(res["tagHud"], 0)
        self.assertEqual(res["sfxIn"], 0)
        self.assertEqual(res["fakeGrades"], [["A", 1], ["F", 1]])
        self.assertEqual(res["realGrades"], [["F", 1], ["F", 1]])
        self.assertEqual(res["push"], [1, 1.35, 1])  # the only push-in: FAKE / MUD 4.5–6.0
        self.assertGreater(res["seat"], 1100)  # REAL / MUD: he is down on the pavement after the back-fall
        # Codex QA Dec 14 6:26 PM PKT: no joint ever below the pavement (grounded fall, legs clear); the car is in frame on F0 at the
        # same spot at both mud resets; the forearm is released before the 12.00 cut; each weight stays in a hand from the lift
        self.assertEqual(res["nUnder"], 0, res["under"])
        self.assertEqual(res["car0"][0], res["car0"][1])
        self.assertGreater(res["armDown"], 4 * L_HEAD_PX)
        self.assertLess(res["gripGap"], 1)
        self.assertLess(res["wJump"], 40)
        self.assertTrue(res["flyY"] < 220 or res["flyX"] > 1080, res)  # the umbrella has cleared the frame before the prompt
        self.assertGreaterEqual(res["tagClear"], 25)  # Codex QA Dec 15: FAKE FRIEND pill clear of the raised A
        self.assertGreaterEqual(res["tagTop"], 430)
        self.assertLess(res["tagJump"], 8)
        self.assertTrue(90 <= res["tagRaise"] <= 110, res["tagRaise"])
        self.assertEqual(res["bubbleAt"], [True, True]); self.assertEqual(res["bubbleBad"], 0)
        self.assertEqual(res["umbGone"], [True] * 4)  # Codex QA Dec 15: the whole umbrella (incl. hook/shaft) is off the canvas from 59.10

    def test_the_whole_scene_is_the_baked_full_3d_layer(self):
        scene = read(f"{RACE_DIR}/FakeFriend.tsx")
        self.assertIn('export const SCENE_3D = "race/fake-friend-3d.mp4"', scene)
        self.assertIn("<OffthreadVideo src={staticFile(SCENE_3D)}", scene)
        self.assertIn('id="rnd-fake-friend"', read("rnd/tooling-benchmark/Root.tsx"))
        three = read("rnd/tooling-benchmark/FakeFriend3D.tsx")
        for bad in ("blood", "punch", "strike", "kneel", "roll in"):
            self.assertNotIn(bad, three.lower())
        layer = ROOT / "public/race/fake-friend-3d.mp4"
        if not layer.exists():
            self.skipTest("baked layer not checked out")
        if shutil.which("ffprobe"):
            out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries",
                                  "stream=width,height,r_frame_rate,nb_read_packets", "-of", "json", str(layer)], capture_output=True, text=True, check=True)
            st = json.loads(out.stdout)["streams"][0]
            self.assertEqual((st["width"], st["height"], st["r_frame_rate"], int(st["nb_read_packets"])), (1080, 1920, "60/1", 3660))


L_HEAD_PX = 23 * 1.9
