"""Race & elimination studio (user, 2026-12-03): zero-voice multi-competitor stickman race videos — casting, beat schedule,
checks, rotation, 4-hour slots and the SEO sidecar fields.

The daily workflow runs every 4 hours (cron "0 */4 * * *") and makes ONE video per slot (slot key YYYYMMDD-HH, HH = the
4-hour block in UTC). Each video: one of 4 layouts (never the same layout twice in a row, least-recently-used first), a
cast drawn from the trait libraries below (a cast is never repeated; the winner trait doesn't come back within the last
7 videos — the barbell's mystery ??? is exempt), jittered beats, a rotated palette and its own synth track.
"""
import json
import random
import re
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LAYOUTS = ["pullup-bar-endurance", "rope-climb-race", "barbell-elimination", "mountain-climb-race"]
SHORT = {"pullup-bar-endurance": "pullup", "rope-climb-race": "rope", "barbell-elimination": "barbell", "mountain-climb-race": "mountain"}
SECONDS = (25.0, 35.0)
WINNER_WINDOW = 7  # the "7-video cooldown": a winner trait doesn't headline again within the last 7 videos
TWIST_GAP = 6.0  # seconds: the longest stretch without a plot twist
SLOT_HOURS = 4
PALETTES = ["warm-amber", "cool-cyan", "crimson", "emerald", "silver-blue"]
RACE_TAGS = ["shorts", "motivation", "discipline", "mindset", "stickman"]
RACE_HASHTAGS = "#shorts #motivation #discipline #mindset #stickman"

COLORS = {  # glowing, colour-coded — every trait has its own hue
    "FEAR": "168, 120, 255", "EGO": "255, 196, 70", "ANGER": "255, 72, 86", "DOUBT": "150, 172, 205", "EXCUSES": "255, 150, 90",
    "LAZINESS": "120, 200, 190", "PRIDE": "255, 100, 200", "ENVY": "120, 230, 120", "PANIC": "255, 232, 92", "COMFORT": "255, 172, 196",
    "DISTRACTION": "90, 222, 255", "OVERTHINKING": "140, 140, 255", "STRESS": "205, 118, 255", "NERVES": "182, 206, 255",
    "REGRET": "176, 152, 140", "IMPATIENCE": "255, 118, 58", "JEALOUSY": "100, 212, 150", "GREED": "212, 222, 80",
    "HYPE": "255, 90, 170", "SHORTCUT": "160, 255, 90", "TALENT": "255, 214, 120", "LUCK": "120, 255, 200", "SPEED": "255, 240, 140",
    "RUSH": "255, 124, 124", "QUICK FIX": "176, 255, 130", "FLEX": "255, 176, 92",
    "OBSESSION": "255, 140, 50", "INTENSITY": "255, 104, 68", "ADRENALINE": "255, 80, 124", "PERFECTION": "232, 202, 255", "OVERDRIVE": "255, 164, 36",
    "MOTIVATION": "255, 110, 199", "INSPIRATION": "255, 150, 232", "EXCITEMENT": "255, 202, 104", "MOOD": "192, 162, 255", "WILLPOWER": "255, 222, 146",
    "DISCIPLINE": "90, 170, 255", "CONSISTENCY": "80, 222, 255", "PATIENCE": "130, 240, 200", "FOCUS": "202, 236, 255", "GRIT": "172, 192, 212",
    "HABIT": "110, 200, 255", "ROUTINE": "142, 212, 255", "PERSISTENCE": "100, 190, 240", "RESILIENCE": "120, 232, 255",
    "DAY 1": "236, 236, 236", "BEGINNER": "236, 236, 236", "NEW YOU": "236, 236, 236", "???": "205, 212, 255",
}
ALTS = ["255, 72, 86", "90, 170, 255", "160, 255, 90", "255, 196, 70", "168, 120, 255", "255, 110, 199", "80, 222, 255", "255, 140, 50"]
TRAITS = {
    "loser": ["FEAR", "EGO", "ANGER", "DOUBT", "EXCUSES", "LAZINESS", "PRIDE", "ENVY", "PANIC", "COMFORT", "DISTRACTION", "OVERTHINKING",
              "STRESS", "NERVES", "REGRET", "IMPATIENCE", "JEALOUSY", "GREED"],
    "surge": ["EGO", "SHORTCUT", "HYPE", "TALENT", "LUCK", "SPEED", "RUSH", "QUICK FIX", "FLEX", "GREED"],
    "burnout": ["OBSESSION", "INTENSITY", "ADRENALINE", "PERFECTION", "OVERDRIVE"],
    "quitter": ["MOTIVATION", "INSPIRATION", "EXCITEMENT", "MOOD", "HYPE", "WILLPOWER"],
    "winner": ["DISCIPLINE", "CONSISTENCY", "PATIENCE", "FOCUS", "GRIT", "HABIT", "ROUTINE", "PERSISTENCE", "RESILIENCE"],
    "rookie": ["DAY 1", "BEGINNER", "NEW YOU"],
}
CALLOUTS = {
    "barbell": ["{N} FOLDS", "{N} CRACKS", "{N} DROPS IT", "{N} GIVES IN", "{N} BREAKS"],
    "quitter": ["{N} LETS GO", "{N} FADES", "{N} QUITS"],
    "burnout": ["BURNED OUT", "{N} BURNS OUT", "OUT OF FUEL"],
    "surge": ["{N} SLIPS", "{N} SNAPS", "{N} FALLS"],
    "falsepeak": ["FALSE PEAK"],
    "storm": ["STORM HITS", "{N} TURNS BACK"],
    "stall": ["OUT OF GAS", "{N} STALLS"],
}
BUBBLES = {
    "quit_early": ["I'll start tomorrow", "Maybe Monday", "Too tired today", "Not today"],
    "quit_late": ["He was lucky", "Must be genetics", "Easy for him", "Just lucky"],
    "surge": ["Watch this", "Easy way up", "Too slow", "Catch me"],
    "falsepeak": ["Made it!", "Too easy", "Top already?"],
    "rookie": ["We made it", "Thanks, coach", "Never quitting"],
    "react": ["NO WAY", "WHO IS THAT?", "IMPOSSIBLE", "WAIT, WHAT?"],  # the beaten racers react to the winner ("HOW?!" first)
}
HEADERS = {
    "barbell-elimination": ["LAST ONE HOLDING WINS", "WHO HOLDS IT LONGEST?", "LAST ONE STANDING WINS"],
    "pullup-bar-endurance": ["WHO LETS GO FIRST?", "LAST ONE ON THE BAR WINS", "WHO'S STILL HANGING ON?"],
    "rope-climb-race": ["WHO REACHES THE TOP?", "FIRST ONE TO THE FLAG WINS", "WHO GETS TO THE TOP?"],
    "mountain-climb-race": ["WHO REACHES THE SUMMIT?", "FIRST TO THE SUMMIT WINS", "WHO MAKES IT TO THE TOP?"],
}
PROMPTS = {
    # one clean line each (≥ 60 px inside the 800 px column), so the last frame reads instantly and loops into frame 0
    "barbell-elimination": ["WHO IS ??? COMMENT.", "NAME THE ???", "GUESS WHO ??? IS."],
    "other": ["WHICH ONE ARE YOU?", "WHO DID YOU BET ON?", "COMMENT YOUR PICK.", "PICK YOUR RACER."],
}
TITLES = {  # curiosity / bet titles (Title Case names), under 65 characters with " #shorts"
    "barbell-elimination": ["{A} vs {B} vs {C} vs ???", "Who Holds {TO} KG the Longest?", "{A}, {B} or {C}: Who Drops It First?"],
    "pullup-bar-endurance": ["{Q} vs {B} vs {W}: Who Lets Go First?", "{Q} vs {W}: Day 1 to Day 365", "Who Is Still Hanging on Day 365?"],
    "rope-climb-race": ["{S1} vs {S2} vs {W}: Who Reaches the Top?", "{S1} vs {W}: Who Gets to the Flag?", "Who Reaches the Top First?"],
    "mountain-climb-race": ["{F} vs {W}: Who Makes the Summit?", "{F} vs {T} vs {W}: The Summit Race", "Who Reaches the Summit First?"],
}
HOOKS = {
    "barbell-elimination": "{A}, {B} and {C} hold {FROM} KG overhead while the weight climbs to {TO}.",
    "pullup-bar-endurance": "{Q}, {B} and {W} hang on the same bar from Day 1 to Day 365.",
    "rope-climb-race": "{S1} and {S2} race up the ropes first, but the fastest start isn't the winner.",
    "mountain-climb-race": "{F} hits a false peak while the storm picks off the climbers one by one.",
}
CTAS = ["Who did you pick?", "Who did you bet on?", "Which one are you?", "Did you guess the winner?"]
PINS = ["Who did you pick before the end?", "Which one did you bet on?", "Who did you think would win?",
        "Which one are you right now?", "Did you guess right? Who did you pick?"]
COUNTERS = [(60, 240), (60, 240), (50, 220), (70, 260)]
# atmosphere across the time jumps (user, 2026-12-03): dark spotlight (Day 1 → 30) → angled rain (Day 100) →
# snow + embers (Day 365) → a warm golden spotlight on the winner (GoldenSpot at the finish)
WEATHER = [("clear", "rain", "snow")]

# ── text measuring (same Inter metrics as the Remotion text fit) ─────────────────────────────────────────────────────
_M = json.loads((ROOT / "src" / "templates" / "viral" / "inter-metrics.json").read_text(encoding="utf-8"))


def text_width(s, size, tracking=1):
    return sum(_M["widths"].get(c, _M["fallback"]) for c in s) * size + tracking * max(0, len(s) - 1)


def fits_lines(text, size, maxw=784, lines=2):
    words, rows, cur = text.split(), [], ""
    for w in words:
        nxt = (cur + " " + w).strip()
        if text_width(nxt, size) <= maxw:
            cur = nxt
        else:
            if not cur or text_width(w, size) > maxw:
                return False
            rows.append(cur)
            cur = w
    rows.append(cur)
    return len(rows) <= lines


def title_case(name):
    return "???" if name == "???" else " ".join(w if w.isdigit() else w.capitalize() for w in name.split())


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


# ── slots ────────────────────────────────────────────────────────────────────────────────────────────────────────────
def slot_key(now):
    """YYYYMMDD-HH of the 4-hour block (UTC) that `now` falls in: 00, 04, 08, 12, 16 or 20."""
    return f"{now:%Y%m%d}-{now.hour // SLOT_HOURS * SLOT_HOURS:02d}"


def slot_date(slot):
    return f"{slot[:4]}-{slot[4:6]}-{slot[6:8]}"


# ── casting + beats ──────────────────────────────────────────────────────────────────────────────────────────────────
def _distinct_colors(names):
    out = []
    for n in names:
        c = COLORS.get(n, ALTS[len(out) % len(ALTS)])
        rgb = [int(x) for x in c.split(",")]
        if any(sum((a - b) ** 2 for a, b in zip(rgb, [int(x) for x in o.split(",")])) ** 0.5 < 70 for o in out) and n != "???":
            c = next(a for a in ALTS if all(sum((p - q) ** 2 for p, q in zip([int(x) for x in a.split(",")], [int(x) for x in o.split(",")])) ** 0.5 >= 70 for o in out))
        out.append(c)
    return out


def _callout(rnd, kind, name, avoid=()):
    opts = [c.replace("{N}", name) for c in CALLOUTS[kind]]
    ok = [c for c in opts if len(c.split()) <= 3]
    fresh = [c for c in ok if c.replace(name, "{N}") not in avoid]
    return rnd.choice(fresh or ok or ["FALLS"])


def _j(rnd, x, a=0.3):
    return round(x + rnd.uniform(-a, a), 1)


def build_race(layout, rnd, recent_winners, used_casts):
    """One cast + beat schedule for `layout`; returns (spec, names dict for titles) or None if no fresh cast was found."""
    for _ in range(80):
        if layout == "barbell-elimination":
            losers = rnd.sample(TRAITS["loser"], 3)
            racers = [{"name": n, "role": "loser"} for n in losers] + [{"name": "???", "role": "steady", "winner": True, "mystery": True}]
            rnd.shuffle(racers)
            outs = [_j(rnd, 5.6), _j(rnd, 11.0), _j(rnd, 16.4)]
            order = rnd.sample(losers, 3)
            used_calls = []
            for n in order:  # in fail order, each with its own callout
                x = next(r for r in racers if r["name"] == n)
                x["out"] = outs[order.index(n)]
                x["callout"] = _callout(rnd, "barbell", n, used_calls)
                used_calls.append(x["callout"].replace(n, "{N}"))
            fin = _j(rnd, 21.4, 0.2)
            wi = next(i for i, x in enumerate(racers) if x.get("winner"))  # the two lifters beside ??? react to it
            for k, i in enumerate(sorted((i for i in range(4) if i != wi), key=lambda i: (abs(i - wi), i))[:2]):
                racers[i]["bubbles"] = [{"at": round(fin + 0.3 + 0.7 * k, 1), "text": "HOW?!" if k == 0 else rnd.choice(BUBBLES["react"])}]
            frm, to = rnd.choice(COUNTERS)
            spec = {"counter": {"from": frm, "to": to, "unit": "KG"}, "finish": fin}
            names = {"A": order[0], "B": order[1], "C": order[2], "W": "???", "FROM": frm, "TO": to}
        elif layout == "pullup-bar-endurance":
            q = rnd.choice(TRAITS["quitter"]); b = rnd.choice(TRAITS["burnout"]); w = rnd.choice([n for n in TRAITS["winner"] if n not in recent_winners] or TRAITS["winner"])
            c30, c100, c365 = _j(rnd, 5.4, 0.2), _j(rnd, 12.4, 0.2), _j(rnd, 19.4, 0.2)
            fin = round(c365 + 3.0, 1)
            wx = rnd.choice(WEATHER)
            racers = [
                {"name": q, "role": "quitter", "out": _j(rnd, c30 + 2.8, 0.2), "bubbles": []},
                {"name": b, "role": "burnout", "out": _j(rnd, c100 + 3.2, 0.2)},
                {"name": w, "role": "steady", "winner": True},
            ]
            racers[0]["callout"] = _callout(rnd, "quitter", q)
            racers[1]["callout"] = _callout(rnd, "burnout", b)
            racers[1]["bubbles"] = [{"at": round(fin + 0.3, 1), "text": "HOW?!"}]  # the burnout watches the steady one win
            racers[0]["bubbles"] = [{"at": round(racers[0]["out"] + 1.4, 1), "text": rnd.choice(BUBBLES["quit_early"])},
                                    {"at": round(fin + 1.2, 1), "text": rnd.choice(BUBBLES["quit_late"])}]
            rnd.shuffle(racers)
            spec = {"events": [{"at": c30, "card": "30 DAYS LATER", "day": 30, "weather": wx[0]}, {"at": c100, "card": "100 DAYS LATER", "day": 100, "weather": wx[1]},
                               {"at": c365, "card": "365 DAYS LATER", "day": 365, "weather": wx[2]}], "finish": fin}
            names = {"Q": q, "B": b, "W": w}
        elif layout == "rope-climb-race":
            s1, s2 = rnd.sample(TRAITS["surge"], 2); b = rnd.choice(TRAITS["burnout"]); k = rnd.choice(TRAITS["rookie"])
            w = rnd.choice([n for n in TRAITS["winner"] if n not in recent_winners] or TRAITS["winner"])
            fin = _j(rnd, 20.2, 0.2)
            S1 = {"name": s1, "role": "surge", "out": _j(rnd, 5.6), "callout": _callout(rnd, "surge", s1), "bubbles": [{"at": 2.2, "text": rnd.choice(BUBBLES["surge"])}]}
            S2 = {"name": s2, "role": "surge", "out": _j(rnd, 10.6), "callout": _callout(rnd, "surge", s2, [S1["callout"].replace(s1, "{N}")])}
            B = {"name": b, "role": "burnout", "out": _j(rnd, 15.6), "callout": _callout(rnd, "burnout", b)}
            W = {"name": w, "role": "steady", "winner": True}
            K = {"name": k, "role": "rookie", "bubbles": [{"at": round(fin + 3.2, 1), "text": rnd.choice(BUBBLES["rookie"])}]}
            rest = [S1, S2, B]
            rnd.shuffle(rest)
            racers = [rest[0], rest[1], W, K, rest[2]] if rnd.random() < 0.5 else [rest[0], K, W, rest[1], rest[2]]
            spec = {"finish": fin}
            names = {"S1": s1, "S2": s2, "W": w, "K": k}
        else:  # mountain-climb-race
            f, t = rnd.sample(TRAITS["surge"], 2); st = rnd.choice([n for n in TRAITS["loser"] if n not in (f, t)])
            w = rnd.choice([n for n in TRAITS["winner"] if n not in recent_winners] or TRAITS["winner"])
            fp = _j(rnd, 5.0)
            F = {"name": f, "role": "falsepeak", "out": round(fp + 1.4, 1), "callout": "FALSE PEAK", "bubbles": [{"at": round(fp + 0.1, 1), "text": rnd.choice(BUBBLES["falsepeak"])}]}
            ST = {"name": st, "role": "storm", "out": _j(rnd, 11.0, 0.2), "callout": _callout(rnd, "storm", st)}
            T = {"name": t, "role": "surge", "out": _j(rnd, 15.6, 0.2), "callout": _callout(rnd, "stall", t)}
            T["bubbles"] = [{"at": round(T["out"] + 5.2, 1), "text": "HOW?!"}]  # ≈ the finish: the stalled climber sees the comeback
            W = {"name": w, "role": "comeback", "winner": True}
            three = [ST, T, W]
            rnd.shuffle(three)
            racers = three + [F]  # the false-peak climber takes the right-hand route over the false peak
            spec = {"false_peak": fp, "finish": _j(rnd, 20.4, 0.2), "weather": "storm"}
            names = {"F": f, "T": t, "W": w, "S": st}
        names_all = [x["name"] for x in racers]
        if len(set(names_all)) != len(names_all):
            continue
        key = f"{layout}:{'+'.join(sorted(names_all))}"
        winner = next(x["name"] for x in racers if x.get("winner"))
        if key in used_casts or (winner != "???" and winner in recent_winners):
            continue
        for x, c in zip(racers, _distinct_colors(names_all)):
            x["color"] = c
        spec.update({"layout": layout, "racers": racers, "header": rnd.choice(HEADERS[layout]),
                     "end_prompt": rnd.choice(PROMPTS["barbell-elimination" if layout == "barbell-elimination" else "other"])})
        spec["prompt_at"] = round(spec["finish"] + {"barbell-elimination": 1.6, "pullup-bar-endurance": 3.4, "rope-climb-race": 4.2, "mountain-climb-race": 2.6}[layout], 1)
        spec["seconds"] = round(spec["prompt_at"] + 2.9, 1)
        return spec, names, key, winner
    return None


def seo(layout, names, rnd):
    fmt = {k: (title_case(v) if isinstance(v, str) else v) for k, v in names.items()}
    titles = [t.format(**fmt) for t in TITLES[layout]]
    fitting = [t for t in titles if len(t) + len(" #shorts") < 65]
    title = rnd.choice(fitting[:2] or fitting or [titles[-1]])
    hook = HOOKS[layout].format(**fmt)
    return title, hook, rnd.choice(CTAS), rnd.choice(PINS)


# ── checks (the race part of the compliance gate) ────────────────────────────────────────────────────────────────────
def check(video, used, safety):
    """Returns {rule: [failures]} for a race video. `used` = history entries before this video; `safety(text)` → list."""
    r, f = video["race"], {k: [] for k in ("structure", "inauthentic_content", "advertiser_friendly", "safe_zone_text_fit", "honest_metadata")}
    lay = r.get("layout")
    if lay not in LAYOUTS:
        f["structure"].append(f"unknown layout {lay}")
        return f
    need = {"barbell-elimination": (4, 4), "pullup-bar-endurance": (3, 3), "rope-climb-race": (4, 5), "mountain-climb-race": (3, 4)}[lay]
    racers = r.get("racers", [])
    if not need[0] <= len(racers) <= need[1]:
        f["structure"].append(f"{lay} needs {need[0]}–{need[1]} racers (got {len(racers)})")
    if sum(1 for x in racers if x.get("winner")) != 1:
        f["structure"].append("exactly one winner")
    outs = sorted(x["out"] for x in racers if x.get("out") is not None)
    if any(b - a < 4.0 for a, b in zip(outs, outs[1:])):
        f["structure"].append(f"eliminations must be ≥ 4 s apart so each close-up lands cleanly ({outs})")
    if outs and (outs[0] < 2.0 or outs[-1] + 3.1 > r["finish"]):
        f["structure"].append("first fail after 2 s, last fail ≥ 3.1 s before the finish (camera: fail → pan → wide → winner)")
    if not (r["finish"] < r["prompt_at"] < r["seconds"]):
        f["structure"].append("finish < debate prompt < end")
    if not SECONDS[0] <= r["seconds"] <= SECONDS[1]:
        f["structure"].append(f"runtime {r['seconds']} s outside {SECONDS[0]:.0f}–{SECONDS[1]:.0f} s")
    if video.get("voice") != "none":
        f["structure"].append("race videos have no voiceover (voice: none)")
    # plot-twist pacing (user, 2026-12-03): a twist (fail, time jump, false peak, finish, prompt) at least every 6 s
    twists = sorted([x["out"] for x in racers if "out" in x] + [e["at"] for e in r.get("events", [])] + [r["finish"], r["prompt_at"]]
                    + ([r["false_peak"]] if r.get("false_peak") else []))
    gap = max(b - a for a, b in zip([0.0] + twists, twists))
    if gap > TWIST_GAP + 1e-9:
        f["structure"].append(f"{gap:.1f} s without a twist (max {TWIST_GAP:.0f} s)")
    # fake-out: never a smooth leader-wins race — someone surges / burns out / false-peaks early, or the mystery ??? wins
    if not any(x.get("role") in ("surge", "burnout", "falsepeak") for x in racers) and not any(x.get("mystery") and x.get("winner") for x in racers):
        f["structure"].append("no fake-out (an early leader who surges then crashes, or a ??? winner)")
    # variety (inauthentic / repetitious content)
    races = [h for h in used if h.get("format") == "race"]
    key = f"{lay}:{'+'.join(sorted(x['name'] for x in racers))}"
    if any(h.get("key") == key for h in races):
        f["inauthentic_content"].append(f"cast {key} was already used")
    if races and races[-1].get("layout") == lay:
        f["inauthentic_content"].append(f"layout {lay} repeats the previous video")
    w = next((x["name"] for x in racers if x.get("winner")), None)
    if w and w != "???" and w in [h.get("winner") for h in races[-WINNER_WINDOW:]]:
        f["inauthentic_content"].append(f"winner {w} headlined within the last {WINNER_WINDOW} videos")
    # advertiser-friendly
    txt = " ".join([r["header"], r["end_prompt"], video.get("seo_title", ""), video.get("hook", ""), video.get("pinned_comment", "")]
                   + [x["name"] for x in racers] + [x.get("callout", "") for x in racers] + [b["text"] for x in racers for b in x.get("bubbles", [])])
    f["advertiser_friendly"] += safety(txt)
    # text fit inside the 800 px safe column (Inter ExtraBold, same sizes as the HUD)
    if not fits_lines(r["header"], 42):
        f["safe_zone_text_fit"].append(f"bet header “{r['header']}” needs > 2 lines")
    if not fits_lines(r["end_prompt"], 60, lines=1):
        f["safe_zone_text_fit"].append(f"end prompt “{r['end_prompt']}” is not one line at 60 px")
    for x in racers:
        if len(x["name"]) > 13:
            f["safe_zone_text_fit"].append(f"name {x['name']} too long for its tag (≤ 13)")
        if x.get("callout") and (len(x["callout"].split()) > 3 or not fits_lines(x["callout"], 64)):
            f["safe_zone_text_fit"].append(f"callout “{x['callout']}” must be 2–3 words that fit")
        for b in x.get("bubbles", []):
            if len(b["text"].split()) > 3 or text_width(b["text"], 30, 0.5) > 360:
                f["safe_zone_text_fit"].append(f"bubble “{b['text']}” must be ≤ 3 short words")
    return f
