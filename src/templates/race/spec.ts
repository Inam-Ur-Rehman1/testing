// Multi-competitor race & elimination studio (user, 2026-12-03): zero voiceover, driving synth music + SFX, colour-coded
// stickmen, live counters, dynamic close-up camera on every fail, a debate prompt on the final frame — no brand end card.
import type { VideoSpec } from "../../types";

export const RACE_LAYOUTS = ["pullup-bar-endurance", "rope-climb-race", "barbell-elimination", "mountain-climb-race", "escape-chase", "smart-vs-hard", "the-mine",
  "build-with-haters", "timing-gates", "puck-target", "stone-roll", "stair-climb", "street-montage", "shredder-lanes", "snake-pit", "trust-boulder", "life-boulder", "crushing-room", "one-bar", "cave", "study-haters", "fire", "ice-bath", "fake-friend", "comfort-climb", "pushup-500", "work-smart", "axe-sharpening", "underground-escape", "cg-20-second-rule", "cg-deep-foundation", "cg-the-tiny-crack", "cg-biosphere-stress-wood", "cg-heavy-reps", "escalator-vs-stairs", "cg-drop-the-rope", "cg-who-clapped-when-you-fell", "lift-the-gate", "cg-office-two-coins", "cg-zeigarnik-start", "cg-nobody-checks-claude", "cg-parkinsons-timer", "cg-phone-only-rings-claude", "cg-parents-fighting-claude", "cg-always-sorry-first-claude", "cg-first-year-without-him-claude", "cg-stopped-asking-help-claude", "cg-talking-to-future-self-claude", "cg-losing-someone-claude", "cg-one-page-by-eight-claude", "cg-early-to-the-gate-claude", "cg-choosing-carefully-claude", "cg-not-a-runner-claude", "cg-simple-until-the-hotel-claude", "cg-none-of-my-business-claude", "cg-one-clear-sentence-claude", "cg-four-hours-left-claude", "cg-six-times-claude", "cg-long-story-short-claude", "cg-hour-away-claude", "cg-empty-page-claude", "cg-moon-light-claude", "cg-never-left-claude", "cg-pretend-you-hate-me-claude", "cg-same-river-claude"] as const;
// moving races: the camera follows the race, labels ride above the heads; stationary challenges: the Zone A scoreboard
export type RaceLayout = (typeof RACE_LAYOUTS)[number];
export const MOVING: readonly RaceLayout[] = ["rope-climb-race", "mountain-climb-race", "escape-chase", "smart-vs-hard", "the-mine", "build-with-haters"];
export const isMoving = (r: { layout: RaceLayout }) => MOVING.includes(r.layout);

export type RaceRole = "steady" | "surge" | "burnout" | "quitter" | "rookie" | "comeback" | "falsepeak" | "storm" | "caught" | "smart" | "rival" | "breaker" | "hater" | "builder";
export type RaceRacer = {
  name: string; // "FEAR" — colour-coded label: above the head (moving races) or in the Zone A scoreboard (stationary)
  color: string; // "r, g, b"
  out?: number; // seconds: the fail beat (cracks, drops, falls, burns out) — absent for finishers
  slip?: number; // seconds (v3): a setback that is NOT an elimination — the leader slips, a pickaxe cracks, a roller pops out;
  //                it gets the same close-up + callout as a fail, then the racer recovers and races on
  callout?: string; // 2–3 words shown on the close-up of the fail or the slip ("FEAR FOLDS", "PICK CRACKS")
  winner?: boolean;
  mystery?: boolean; // dark silhouette with a ??? tag (barbell)
  role?: RaceRole;
  bubbles?: { at: number; text: string }[]; // tiny 2–3 word speech bubbles
};
export type RaceEvent = { at: number; card: string; weather?: Weather; day?: number }; // time-jump title card
export type Weather = "clear" | "rain" | "snow" | "storm" | "dawn";
export type Hazard = "fire" | "flood" | "toxic" | "sand"; // escape-chase: what chases the runners (2026-12-04)
// smart-vs-hard (v3, user 2026-12-07, "break repetition"): 4 physically believable scenarios — sharpen the dull axe on a grindstone,
// chisel the same square stone into a wheel, lay planks across the canyon, slide log rollers under 600 KG. The materials lie in
// BOTH lanes from frame 0 (HARD ignores them).
export type Task = "axe" | "wheel" | "bridge" | "rollers";
export type Ore = "diamond" | "gold" | "emerald" | "ruby"; // the-mine: what glows behind the rock (the variant)
export type RaceSpec = {
  layout: RaceLayout;
  seconds: number; // 18–26 s (Creative Director, user 2026-12-04)
  header: string; // the bet, on screen from frame 0
  racers: RaceRacer[];
  counter?: { from: number; to: number; unit: string }; // barbell KG
  events?: RaceEvent[]; // pull-up: 30 / 100 / 365 DAYS LATER
  finish: number; // seconds: the winner's moment (last one holding / reaches the top)
  prompt_at: number; // seconds: the debate prompt appears and holds to the last frame
  end_prompt: string; // "WHICH ONE ARE YOU?"
  false_peak?: number; // mountain: seconds when the leader hits the false peak
  weather?: Weather; // base weather
  resets?: RaceReset[]; // attention resets between the beats (the generator keeps a reset at least every 4 s)
  music?: { seed?: number; track?: string; loop_s?: number; official?: boolean }; // loop_s: where the cached track's music ends (its silent tail is skipped when a > 30 s video plays it twice); track = a cached ElevenLabs file in public/audio (race-track-N.mp3); none → procedural synth
  trim?: [number, number, number]; // reference-led pins only: tighten one low-action stretch — scene seconds [from, to] play `cut` s faster (eased), everything after moves earlier (owner, Dec 10 2026)
  camera_keys?: [number, number, number, number][]; // reference-led pins only (owner via Gemini/Codex, Dec 10 2026): source-verified push-ins as [t s, z, scene x, scene y] keys, eased; z 1 at (540, 850) = the wide shot. Auto-rotation never has them (1× fixed)
  open_hit?: number; // volume of the frame-0 deep hit (default OPEN_HIT.volume 0.9)
  accent?: string[]; // dark-lamp dialogues: subtitle words shown in warm amber once spoken
  scene?: "fog-boat" | "unfinished-bridge" | "dead-bus" | "stepwell" | "snow-lamp" | "water-tower" | "lighthouse" | "railway-end"; // set "convo" only: which of the owner's 8 "Two Person Convo Scenes" backgrounds (Outdoor.tsx)
  set?: "option7" | "playroom" | "alone" | "printer" | "gate" | "kitchen" | "runner" | "hotel" | "arcade" | "diner" | "deadline" | "family" | "convo"; // "convo" (#18+, owner VISUAL SPLIT Dec 23 2026, 12:35 PM PKT): the same seated stickman pair cross-legged in one of the 8 owner backgrounds (race.scene), a lantern between them, CoachFlow built into the scene; "family" (#17, Dec 23 2026): the family dining room after a birthday dinner, the Option 7 seating, a "The CoachFlow Family" house sign, a portrait gallery and a sideboard with cake and balloons, one of which pops at the end; "deadline" (#16, Dec 23 2026): the hero's spotless study before a deadline, the Option 7 seating, a CoachFlow plan board, a crossed-out calendar and a monitor whose blank page fills at the end; "diner" (#15, Dec 23 2026): a late-night diner, the Option 7 seating, a CoachFlow menu board, a night window whose neon flips from OPEN to CLOSED at the end and the counter with a pie case; "arcade" (#14, Dec 23 2026): the hero's den at night, the Option 7 seating, a neon CoachFlow sign, a record shelf and the retro arcade cabinet that asks for player 2 at the end; "hotel" (#13, Dec 23 2026): a tired budget hotel room at night, the Option 7 seating at the room's little table, a CoachFlow welcome screen on the wall TV, a pool-tiled bathroom under a buzzing tube light that dies at the end, a floral bedspread; "runner" (#12, Dec 23 2026): the runner friend's flat before dawn, the Option 7 seating at the dining table, a CoachFlow race bib, medals, a rainy window and a front door whose bell rings at the end; "kitchen" (#11, Dec 23 2026): a small apartment kitchen at night, the Option 7 seating at the kitchen table, a CoachFlow chalkboard, a pot on the stove and a timer that rings at the end; "gate" (#10, Dec 23 2026): an airport gate before dawn, the Option 7 seating at a cafe table, a CoachFlow departures board and a plane at the window; "printer" (#9, Dec 22 2026): the friend's home office at midnight, the Option 7 seating with an inkjet on the filing cabinet and a wall clock; // "playroom" (#7, Dec 22 2026): a kid and his grown-up self standing in a dark playroom, a CoachFlow felt banner, the wishing star as a third voice; dark-lamp dialogues: the owner's Option 7 basement (Dec 21 2026, 2:46 PM PKT): seated side-on across a desk, green pendant, brass CoachFlow plaque
  cup?: "A" | "B"; // Option 7 / playroom: who sits next to the plain mug (that figure sips only while the other one speaks)
  sips?: number[]; // Option 7: seconds each sip starts (1–5, scripts/dark-lamp-fixture.py places them inside the other speaker's lines)
  master_trim_db?: number; // optional measured post-limiter trim for a reviewed fixture, between -1 and 1 dB
  voiceover?: { file: string; at: number; dur: number; gain?: number; speaker?: "A" | "B" | "C"; text?: string; words?: [string, number, number][]; acts?: string[]; caption?: string; caption_words?: [string, number, number][] }[]; // spoken lines (owner, Dec 10 2026: VO on reference-led builds): public/voiceovers/<file>, at / dur in seconds; the music ducks under each (duckGain in RaceStudio.tsx)
  sfx_pack?: { impact?: string; whoosh?: string; swap?: string[] }; // cached ElevenLabs SFX in public/sfx, layered on the impacts / push-ins when present
  hazard?: Hazard; // escape-chase only; default "fire"
  twist?: "underdog"; // the winner starts last while the others flash "TOO SLOW", then overtakes
  task?: Task; // smart-vs-hard: grindstone vs dull axe / the stone carved into a wheel / a plank bridge / log rollers
  load?: number; // smart-vs-hard: the KG stencilled on both loads
  tool_at?: number; // smart-vs-hard: seconds when SMART's tool snaps solid
  overtake?: number; // seconds when the winner passes the last rival (the late, decisive overtake)
  ore?: Ore; // the-mine only; default "diamond"
  stamp?: string; // v3: the 2–3 word punchline stamped in Zone C over the final 0.6 s ("KEEP SWINGING.")
  // the cut camera (owner direction, Dec 8 2026): set ONLY on the named rope preview (rope-intensity-rush-quick-fix-20261209-12,
  // PR #37). The generator never sets it, so every other race keeps the eased camera
  cam?: "cut";
};
// an attention reset: the camera pushes in on one racer (at = seconds, focus = racer index), holds, and pulls back out wide
export type RaceReset = { at: number; focus: number; z?: number };

// Timing (user, 2026-12-03: 60 fps): race videos render at 60 fps, but every beat, camera key and effect is authored in ticks
// of 1/30 s (fr = seconds → ticks). The studio reads a continuous tick clock (frame × TICK / fps), so 60 fps samples the same
// motion twice as often — smoother zooms and limbs, identical timing.
export const FPS = 60;
export const TICK = 30;
export const fr = (s: number) => Math.round(s * TICK);
export const raceOf = (v: VideoSpec) => (v as VideoSpec & { race: RaceSpec }).race;
export const isRace = (v: VideoSpec) => v.template === ("race" as VideoSpec["template"]) && !!raceOf(v);
export const raceFrames = (v: VideoSpec) => Math.round(raceOf(v).seconds * FPS);

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { const u = clamp(t); return u * u * (3 - 2 * u); };
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const rgba = (c: string, a: number) => `rgba(${c},${a})`;
export const shade = (c: string, k: number) => c.split(",").map((x) => Math.round(Number(x) * k)).join(", ");

// eliminations in time order
export const outs = (r: RaceSpec) => r.racers.map((x, i) => ({ i, at: x.out })).filter((o): o is { i: number; at: number } => o.at !== undefined).sort((a, b) => a.at - b.at);
export const winnerIndex = (r: RaceSpec) => Math.max(0, r.racers.findIndex((x) => x.winner));
export const isOut = (r: RaceSpec, i: number, f: number) => r.racers[i].out !== undefined && f >= fr(r.racers[i].out!);

// ── camera ───────────────────────────────────────────────────────────────────────────────────────────────────────────
// The layout says where each racer is (racerPos) and what the wide shot looks at; the camera eases between keyframes:
// wide → close-up on the racer about to fail → hold through the fail + callout → pan to the next survivor → wide …
// and for the finale: wide → close-up on the winner → back out wide for the debate prompt. Attention resets (r.resets) add a
// push-in on one racer between the beats (the opening tease on the fake-out lead, any 40 % / 80 % runtime reset).
// The subject is centred on Zone B (y 850, see zones.ts); at z = 1 the scene maps 1:1 onto the screen.
export type Focus = { x: number; y: number; l?: number; r?: number; b?: number; t?: number; pt?: number }; // pt = the top of its counter pill (cut camera only) // l / r = the body's real left / right edge (limbs), b / t = its lowest / highest point, when known
export type Cam = { x: number; y: number; z: number };
type Key = { f: number; target: "wide" | number; z: number };
export const CLOSE = 1.85, WIN_CLOSE = 1.55, TEASE_Z = 1.35, STAGE_MID = 850;
// Creative Director (user, 2026-12-04): on moving races the wide shot FOLLOWS the race (the layout's `wide` target tracks the
// pack, at a slight zoom), each fail gets a 1.30–1.35× push-in (+ a 3–5 px impact shake), then the camera pulls back to
// follow the winner; stationary challenges keep the deep ×1.85 close-up.
// `maxZ`: the tightest zoom any key or framing may use (escape's two decks: both lanes, the catwalk names and a bubble over
// them stay inside Zone B up to ×1.1)
// `tease`: the tightest zoom of an attention-reset push-in (escape: a light ×1.05 lean-in that keeps the whole catwalk in shot)
// `fixed`: one fixed-scale wide shot for the whole video — it pans with the race, never zooms and never cuts (owner, Dec 9:
// "no animated zoom in Testing", "fixed wide first"; escape-chase, PR #44)
export type CamStyle = { close: number; win: number; wideZ: number; maxZ?: number; tease?: number; fixed?: boolean };
// Owner live bug report via Gemini (Dec 10, 1:55 PM PKT: a rope auto-rotation Short still zoomed): EVERY layout is one
// fixed 1× wide shot now — it may pan with the race but never zooms and never cuts (the old push-in / close-up scales are
// gone from auto-rotation too)
export const FIXED_WIDE: CamStyle = { close: 1, win: 1, wideZ: 1, maxZ: 1, tease: 1, fixed: true };
export const CAM_STYLE: Record<RaceLayout, CamStyle> = {
  "barbell-elimination": FIXED_WIDE,
  "pullup-bar-endurance": FIXED_WIDE,
  "rope-climb-race": FIXED_WIDE,
  "mountain-climb-race": FIXED_WIDE,
  "escape-chase": FIXED_WIDE,
  "smart-vs-hard": FIXED_WIDE,
  "the-mine": FIXED_WIDE,
  "build-with-haters": FIXED_WIDE,
  "timing-gates": FIXED_WIDE,
  "puck-target": FIXED_WIDE,
  "stone-roll": FIXED_WIDE,
  // stair climb (owner 1-to-1 reference rule, Gemini-approved Dec 10): one staircase, one fixed 1× wide shot, never moves
  "stair-climb": FIXED_WIDE,
  "street-montage": FIXED_WIDE,
  // The Shredder (hFXSsazuXYw, Codex Dec 11 handoff): one fixed 1× global wide; only the upper lane pushes in, inside its own clip
  "shredder-lanes": FIXED_WIDE,
  // Snake Pit (6ihRQA-FeJA, Codex Dec 11 handoff): one fixed camera per shot (the solo flash-forward, then the four columns)
  "snake-pit": FIXED_WIDE,
  // Trust Boulder (O3aRzp5hKFw, Codex Dec 11 measured prep): one wide shot; the scene eases its own reframe to the wide by 3.0 s
  "trust-boulder": FIXED_WIDE,
  // Life Doesn't Get Easier (I_NoDX7v3ms, Codex Dec 11 measured prep): the studio stays 1:1; the scene runs its own follow camera
  "life-boulder": FIXED_WIDE,
  // Who Escapes The Crushing Room? (VRhF6urKiXs, Codex Dec 12): one fixed 1× wide; only DISCIPLINE's own panel view slides down
  "crushing-room": FIXED_WIDE,
  "one-bar": FIXED_WIDE,
  "cave": FIXED_WIDE,
  "fire": FIXED_WIDE,
  "study-haters": FIXED_WIDE,
  // Ice Bath (FwABIobAVzE, Codex Dec 13 11:34 AM brief): one fixed 1× wide, the 3D camera locked high so the water reads
  "ice-bath": FIXED_WIDE,
  "fake-friend": FIXED_WIDE,
  "comfort-climb": FIXED_WIDE,
  "pushup-500": FIXED_WIDE,
  "work-smart": FIXED_WIDE,
  "axe-sharpening": FIXED_WIDE,
  "escalator-vs-stairs": FIXED_WIDE,
  "cg-drop-the-rope": FIXED_WIDE,
  "cg-who-clapped-when-you-fell": FIXED_WIDE,
  "lift-the-gate": FIXED_WIDE,
  "underground-escape": FIXED_WIDE,
  "cg-20-second-rule": FIXED_WIDE,
  "cg-deep-foundation": FIXED_WIDE,
  "cg-the-tiny-crack": FIXED_WIDE,
  "cg-biosphere-stress-wood": FIXED_WIDE,
  "cg-zeigarnik-start": FIXED_WIDE,
  "cg-parkinsons-timer": FIXED_WIDE,
  "cg-office-two-coins": FIXED_WIDE,
  "cg-nobody-checks-claude": FIXED_WIDE,
  "cg-phone-only-rings-claude": FIXED_WIDE,
  "cg-parents-fighting-claude": FIXED_WIDE,
  "cg-always-sorry-first-claude": FIXED_WIDE,
  "cg-first-year-without-him-claude": FIXED_WIDE,
  "cg-talking-to-future-self-claude": FIXED_WIDE,
  "cg-losing-someone-claude": FIXED_WIDE,
  "cg-one-page-by-eight-claude": FIXED_WIDE,
  "cg-early-to-the-gate-claude": FIXED_WIDE,
  "cg-choosing-carefully-claude": FIXED_WIDE,
  "cg-not-a-runner-claude": FIXED_WIDE,
  "cg-simple-until-the-hotel-claude": FIXED_WIDE,
  "cg-none-of-my-business-claude": FIXED_WIDE,
  "cg-one-clear-sentence-claude": FIXED_WIDE,
  "cg-four-hours-left-claude": FIXED_WIDE,
  "cg-six-times-claude": FIXED_WIDE,
  "cg-long-story-short-claude": FIXED_WIDE,
  "cg-hour-away-claude": FIXED_WIDE,
  "cg-empty-page-claude": FIXED_WIDE,
  "cg-moon-light-claude": FIXED_WIDE,
  "cg-never-left-claude": FIXED_WIDE,
  "cg-pretend-you-hate-me-claude": FIXED_WIDE,
  "cg-same-river-claude": FIXED_WIDE,
  "cg-stopped-asking-help-claude": FIXED_WIDE,
  "cg-heavy-reps": FIXED_WIDE,
};
export const camStyle = (r: RaceSpec): CamStyle => CAM_STYLE[r.layout] ?? CAM_STYLE["barbell-elimination"];
// key offsets in ticks — scripts/race_studio.py (attention_moments) mirrors these numbers
export const KEY = { pre: 34, close: 8, hold: 24, pan: 44, wide: 66, finPre: 26, finClose: 4, finHold: 34, resetIn: 18, resetHold: 24, resetOut: 18 } as const;
// the setbacks the camera covers in time order: every fail (out) and every slip (v3), each with its racer
export const beats = (r: RaceSpec) => r.racers.flatMap((x, i) => [x.out, x.slip].filter((t): t is number => t !== undefined).map((at) => ({ i, at }))).sort((a, b) => a.at - b.at);
// a beat this close to the finish (the decisive late quit / slip) only gets its push-in: no pan, the finale follows
export const LATE = 3.1;
export const cameraKeys = (r: RaceSpec): Key[] => {
  const st = camStyle(r), W = st.wideZ;
  const keys: Key[] = [{ f: 0, target: "wide", z: W }];
  const bs = beats(r), fin = fr(r.finish);
  let pre = true; // the finale's pull-out before the winner push-in (skipped when the late beat is still on screen then)
  bs.forEach((o, k) => {
    const t = fr(o.at);
    const gone = (i: number) => r.racers[i].out !== undefined && r.racers[i].out! <= o.at;
    const alive = r.racers.map((_, i) => i).filter((i) => !gone(i));
    const next = bs[k + 1] ? bs[k + 1].i : alive.includes(winnerIndex(r)) ? winnerIndex(r) : alive[0];
    const late = o.at > r.finish - LATE, hold = late ? Math.min(t + KEY.hold, fin - 10) : t + KEY.hold;
    keys.push({ f: t - KEY.pre, target: "wide", z: W }, { f: t - KEY.close, target: o.i, z: st.close }, { f: hold, target: o.i, z: st.close });
    if (late) { if (t + KEY.hold > fin - KEY.finPre) pre = false; return; } // the late beat: pans straight on to the winner
    if (next !== undefined) keys.push({ f: t + KEY.pan, target: next, z: Math.max(W, st.close * 0.92) });
    keys.push({ f: t + KEY.wide, target: "wide", z: W });
  });
  for (const s of r.resets ?? []) {
    const t = fr(s.at), z = Math.min(s.z ?? TEASE_Z, st.tease ?? st.maxZ ?? Infinity), held = t + KEY.resetIn + KEY.resetHold;
    keys.push({ f: t, target: "wide", z: W }, { f: t + KEY.resetIn, target: s.focus, z }, { f: held, target: s.focus, z }, { f: held + KEY.resetOut, target: "wide", z: W });
  }
  const w = winnerIndex(r);
  // v3: the push-in on the winner holds through the 0.4 s celebration, then eases back out wide under the 0.6 s overlay, so
  // the last frame matches frame 0 (the loop cut)
  const pa = fr(r.prompt_at), end = fr(r.seconds);
  if (pre) keys.push({ f: fin - KEY.finPre, target: "wide", z: W });
  keys.push({ f: fin + KEY.finClose, target: w, z: st.win }, { f: Math.max(fin + KEY.finClose + 1, Math.min(fin + KEY.finHold, pa)), target: w, z: st.win },
    { f: Math.max(pa + 1, end - 4), target: "wide", z: W });
  // keep keys strictly increasing (the generator spaces beats and resets apart; this only guards odd specs)
  return keys.sort((a, b) => a.f - b.f).filter((k, i, a) => i === 0 || k.f > a[i - 1].f);
};

// The scene world (default: the 1080 × 1920 stage; the escape chase is wider, the climbs / the mine / the stairs are taller).
// v3 (user, 2026-12-07): full-bleed 9:16 — no letterbox, so the view covers the whole 1080 × 1920 screen and the camera may
// pan anywhere that keeps the full screen inside the world.
export type World = { w: number; h: number };
export const STAGE: World = { w: 1080, h: 1920 };
const EDGE = 12; // px a racer keeps from the frame edge when it is in shot
export const BODY_HALF = 100;
// every x in a joints object (points are [x, y] pairs, nested in limb groups) — a pose's real left / right reach
const jointAxis = (j: unknown, k: 0 | 1): number[] => {
  const out: number[] = [];
  const walk = (v: unknown) => { if (Array.isArray(v) && v.length === 2 && typeof v[0] === "number") out.push(v[k] as number); else if (v && typeof v === "object") Object.values(v as object).forEach(walk); };
  walk(j);
  return out.length ? out : [0];
};
export const jointXs = (j: unknown) => jointAxis(j, 0);
export const jointYs = (j: unknown) => jointAxis(j, 1);
const REST_HALF = 80; // the other racers' body half-width for the in-or-out-of-frame test (their limbs swing less wide) // half a stickman's width incl. a swung limb (scene px)
// moving-race push-in framing (Codex QA 2026-12-08): the camera x at zoom z that keeps the target racer(s) fully inside the
// x 100–880 column and the winner (xs) either fully inside that column too or fully off the frame (owner, 2026-12-08:
// "close-up hides ???") — never a limb under the side UI or half a silhouette at the edge. null when no x works at this zoom.
const frameNoCrop = (x0: number, z: number, tgt: [number, number][], xs: [number, number][], world: World, rest: [number, number][] = []): number | null => {
  const sx = (X: number, cx: number) => 540 + (X - cx) * z;
  const ok = (cx: number) => tgt.every(([l, r]) => sx(l, cx) >= 100 && sx(r, cx) <= 880) && cx >= 540 / z - 0.01 && cx <= world.w - 540 / z + 0.01;
  const clean = (cx: number) => xs.every(([l, r]) => { const a = sx(l, cx), b = sx(r, cx); return (a >= 100 && b <= 880) || b <= 0 || a >= 1080; })
    && rest.every(([l, r]) => { const a = sx(l, cx), b = sx(r, cx); return (a >= 0 && b <= 1080) || b <= 0 || a >= 1080; }); // others: in frame or out
  let x = clamp(x0, 540 / z, world.w - 540 / z);
  if (tgt.length) { const lo = Math.max(...tgt.map((b) => b[1])) - 340 / z, hi = Math.min(...tgt.map((b) => b[0])) + 440 / z; if (lo <= hi) x = clamp(x, lo, hi); }
  if (ok(x) && clean(x)) return x;
  // candidate slides: each body's edges brought just inside or just outside the column / frame
  const cands = [...tgt.flatMap(([l, r]) => [sx(l, x) - 100, sx(r, x) - 880]), ...xs.flatMap(([l, r]) => [sx(l, x) - 100, sx(r, x) - 880, sx(r, x), sx(l, x) - 1080]),
    ...rest.flatMap(([l, r]) => [sx(l, x), sx(r, x) - 1080, sx(r, x), sx(l, x) - 1080])].map((d) => x + d / z)
    .filter((cx) => ok(cx) && clean(cx)).sort((p, q) => Math.abs(p - x0) - Math.abs(q - x0));
  return cands.length ? cands[0] : tgt.length ? null : x;
};
// a racer's widest reach over ticks t0..t1 (its live l / r when the layout reports them, else ± half round its centre)
const reach = (pos: (i: number, f: number) => Focus, i: number, t0: number, t1: number, half: number): [number, number] => {
  let l = Infinity, r = -Infinity;
  for (let t = Math.max(0, t0); t <= t1; t += 2) { const p = pos(i, t); l = Math.min(l, p.l ?? p.x - half); r = Math.max(r, p.r ?? p.x + half); }
  return [l, r];
};
// the nearest camera (x, z) to (x, z) that keeps a pose spanning scene x l…r inside the screen column x 100–880 while the
// whole screen stays inside the world: zoom no wider than the pose allows (780 / width), and — beside a world edge, where
// sliding can't help — just tight enough to pull the body off the frame edge. Every bound is continuous in l, r, x and z.
export const guardPose = (l: number, r: number, x: number, z: number, world: World) => {
  const zHi = 780 / Math.max(1, r - l);
  const zLo = Math.max(1, l > 1 ? 100 / l : 2.2, world.w - r > 1 ? 100 / (world.w - r) : 2.2);
  const zc = Math.min(2.2, zLo > zHi ? zLo : clamp(z, zLo, zHi));
  const lo = Math.max(540 / zc, r - 340 / zc), hi = Math.min(world.w - 540 / zc, l + 440 / zc);
  return { x: lo <= hi ? clamp(x, lo, hi) : (lo + hi) / 2, z: zc };
};
// a reference-led pin's source-verified push-ins (camera_keys): eased between keys, the whole screen kept inside the 1080×1920
// scene (no black edges); null outside the keyed windows, where the fixed 1× wide shot holds
export const cameraKeyAt = (r: { camera_keys?: [number, number, number, number][] }, t: number): Cam | null => {
  const K = r.camera_keys ?? [];
  for (let i = 1; i < K.length; i++) {
    const a = K[i - 1], b = K[i];
    if (t < a[0] || t > b[0] || (a[1] === 1 && b[1] === 1)) continue;
    const u = b[0] > a[0] ? smooth((t - a[0]) / (b[0] - a[0])) : 1, z = a[1] + (b[1] - a[1]) * u;
    return { x: clamp(a[2] + (b[2] - a[2]) * u, 540 / z, 1080 - 540 / z), y: clamp(a[3] + (b[3] - a[3]) * u, STAGE_MID / z, 1920 - (1920 - STAGE_MID) / z), z };
  }
  return null;
};
export const cameraAt = (r: RaceSpec, f: number, pos: (i: number, f: number) => Focus, wide: (f: number) => Focus, world: World = STAGE): Cam => {
  if (camStyle(r).fixed) {
    // one fixed-scale shot: it follows the race's wide target and, on moving races, slides (never zooms) just enough that every
    // climber still in the race keeps its live pose inside x 100–880 — a fallen racer's pull fades out over 15 ticks, so the
    // pan stays continuous (owner bug report via Gemini, Dec 10: the rope auto-rotation is fixed 1× now)
    const w = wide(f), z = camStyle(r).wideZ;
    let x = clamp(w.x, 540 / z, world.w - 540 / z);
    if (isMoving(r)) {
      let dr = 0, dl = 0;
      r.racers.forEach((q, i) => {
        const k = q.out === undefined ? 1 : 1 - clamp((f - fr(q.out)) / 15), p = pos(i, f);
        if (k <= 0 || p.l === undefined || p.r === undefined) return;
        dr = Math.max(dr, k * Math.max(0, (p.r - x) * z + 540 - 880));
        dl = Math.max(dl, k * Math.max(0, 100 - ((p.l - x) * z + 540)));
      });
      x = clamp(x + (dr - dl) / z, 540 / z, world.w - 540 / z);
    }
    const k = cameraKeyAt(r, f / TICK);
    if (k) return k;
    return { x, y: w.y, z };
  }
  const keys = cameraKeys(r);
  // moving races (Codex QA + owner "close-up hides ???", 2026-12-08): each push-in KEY is framed once, at its own tick, so
  // the racer it is on sits fully inside x 100–880 and the winner is fully inside that column too or fully off the frame;
  // the camera then eases between keys as usual (no per-frame pops). Tighter zoom (≤ +0.40) or a little wider (≤ −0.12).
  const framed = new Map<Key, { x: number; z: number }>();
  const fit = (k: Key) => {
    if (k.target === "wide" || !isMoving(r) || k.z <= camStyle(r).wideZ + 0.01 || r.racers.length < 2) return null;
    if (!framed.has(k)) {
      // the shot's span: this key until the next one (a push-in key holds into its hold key) — one in-or-out decision for it
      const t = Math.max(0, k.f), nx = keys.find((q) => q.f > k.f), t1 = Math.min(nx ? nx.f : t + KEY.hold, t + KEY.hold + KEY.close);
      const X = pos(k.target, t).x, wi = winnerIndex(r);
      // the shot's own racer: its widest live reach over the shot (a slip's flung arms), so the frame-by-frame limb guard
      // in `at` rarely has to slide; a fall's reach is too wide for one frame, so then its centre ± a body
      const live = reach(pos, k.target, t - KEY.close, t1, BODY_HALF), box: [number, number] = live[1] - live[0] <= 600 ? live : [X - BODY_HALF, X + BODY_HALF];
      const W: [number, number][] = wi !== k.target ? [reach(pos, wi, t - KEY.close, t1, BODY_HALF)] : [];
      // the other racers still climbing: in frame or out (centre ± REST_HALF — their limbs swing less wide)
      const rest = r.racers.map((_, i) => i).filter((i) => i !== wi && i !== k.target && (r.racers[i].out === undefined || fr(r.racers[i].out!) > t1))
        .map((i): [number, number] => { const x = pos(i, t).x; return [x - REST_HALF, x + REST_HALF]; });
      const floor = Math.max(camStyle(r).wideZ, k.z - 0.12), tries = [k.z];
      const zMax = camStyle(r).maxZ ?? Infinity;
      for (let d = 0.02; d <= 0.401; d += 0.02) { if (k.z + d <= zMax + 1e-9) tries.push(k.z + d); if (k.z - d >= floor - 1e-9) tries.push(k.z - d); }
      // strictest first: the shot's racer + ??? + the others; then without the others; then the shot's racer alone
      let got: { x: number; z: number } | null = null;
      for (const [ws, rs] of [[W, rest], [W, []], [[], []]] as [[number, number][], [number, number][]][]) {
        for (const zc of tries) { const x = frameNoCrop(X, zc, [box], ws, world, rs); if (x !== null) { got = { x, z: zc }; break; } }
        if (got) break;
      }
      framed.set(k, got ?? { x: X, z: k.z });
    }
    return framed.get(k)!;
  };
  const at = (k: Key) => {
    if (k.target === "wide") return { ...wide(f), z: k.z };
    const p = pos(k.target, f), g = fit(k);
    if (!g) return { ...p, z: k.z };
    let x = p.x + (g.x - pos(k.target, Math.max(0, k.f)).x), z = g.z;
    // live limb guard (Codex QA 2026-12-08): when the layout reports the body's real edges (a falling racer's flung arm),
    // ease the zoom out and slide just enough that the whole pose stays inside x 100–880 — continuous, so no pops
    if (p.l !== undefined && p.r !== undefined) {
      z = Math.min(z, 780 / (p.r - p.l));
      const lo = p.r - 340 / z, hi = p.l + 440 / z;
      x = lo <= hi ? clamp(x, lo, hi) : (p.l + p.r) / 2 - 50 / z;
    }
    return { x, y: p.y, z };
  };
  if (r.cam === "cut") return cutCam(r, f, keys, pos, wide, world, fit);
  let a = keys[0], b = keys[0];
  for (let i = 0; i < keys.length; i++) { if (keys[i].f <= f) { a = keys[i]; b = keys[Math.min(keys.length - 1, i + 1)]; } }
  const u = b.f > a.f ? smooth((f - a.f) / (b.f - a.f)) : 0;
  const A = at(a), B = at(b);
  const breathe = a.target === "wide" && b.target === "wide" ? 1 + 0.018 * Math.sin(f / 70) : 1;
  const z = lerp(A.z, B.z, u) * breathe;
  let x = clamp(lerp(A.x, B.x, u), 540 / z, world.w - 540 / z);
  // moving races (Codex QA 2026-12-08): a push-in never CROPS the winner (the ??? the viewer tracks) at the frame edge. The
  // camera slides so the racer the shot is on stays fully inside x 100–880 and the winner is fully inside the column or
  // fully off the frame; when a slide can't do it the zoom tightens (≤ +0.40) or eases out a little (≤ 0.12).
  let zz = z;
  // final limb guard on the blended shot (Codex QA 2026-12-08, re-test of 8d86821): the racer a push-in is on keeps its
  // whole live pose (l / r = the animated limbs) inside x 100–880. The in-or-out choice for ??? and the other racers is made
  // ONCE per camera key (`fit`), never re-solved per frame — a per-frame search jumped to another zoom on isolated frames.
  // This guard is a pure clamp (continuous in the pose, the eased zoom and x) applied with the shot's share of the blend
  // (1 on a hold, easing 0 → 1 → 0 across its push-in / pull-out), so it never pops the camera.
  if (isMoving(r)) {
    const share = new Map<number, number>();
    if (a.target !== "wide") share.set(a.target, (share.get(a.target) ?? 0) + (1 - u));
    if (b.target !== "wide") share.set(b.target, (share.get(b.target) ?? 0) + u);
    for (const [i, s] of share) {
      const p = pos(i, f);
      if (p.l === undefined || p.r === undefined || s <= 0) continue;
      const g = guardPose(p.l, p.r, x, zz, world);
      zz = lerp(zz, g.z, s);
      x = clamp(lerp(x, g.x, s), 540 / zz, world.w - 540 / zz);
    }
  }
  const y = clamp(lerp(A.y, B.y, u), STAGE_MID / zz, world.h - (1920 - STAGE_MID) / zz);
  return { x, y, z: zz };
};
// the cut camera (owner direction, Dec 8 2026: "remove the animated zooms/push-ins" on the rope candidate in PR #37, INTENSITY
// was cut off across the first fall at 3.80–4.45 s): the same keys and timing, but a shot = a run of keys on the same target
// and zoom, entered with a direct cut (no easing between keys, no wide-shot breathing) and held at ONE zoom: the widest the
// limb guard needs over the whole shot, so the racer it is on stays inside x 100–880 with no scale change inside the shot.
// The camera still pans to follow (the wide shot follows the pack, a close-up follows its racer and slides just enough to
// keep the pose in the column).
// A FALL shot (its racer goes out inside it) ends while the faller is still fully inside x 100–880 — at most FALL_CUT ticks
// after the fall — and the next shot (the survivor the camera pans to) starts right there with a hard cut (Codex QA of
// 97487b3: at 5.650 / 10.550 s the frame held empty ropes while the headline still named a leader).
export const FALL_CUT = 12;
type Shot = { key: number; from: number; z: number };
const shotList = new WeakMap<RaceSpec, Shot[]>();
const cutCam = (r: RaceSpec, f: number, keys: Key[], pos: (i: number, f: number) => Focus, wide: (f: number) => Focus, world: World,
  fit: (k: Key) => { x: number; z: number } | null): Cam => {
  const clampY = (y: number, z: number) => clamp(y, STAGE_MID / z, world.h - (1920 - STAGE_MID) / z);
  // a climber still in the race (not out, or in the first 0.5 s of its fall) whose whole body is inside x 100–880 at (x, z)
  // (and, given the camera y, its top below the header band: Rope fades a climber that rises into the HUD)
  const inCol = (i: number, x: number, z: number, tt: number, y?: number) => {
    const q = pos(i, tt), o = r.racers[i].out;
    if (q.l === undefined || q.r === undefined || (o !== undefined && tt > fr(o) + 15)) return false;
    // Codex FIX on PR #41 (4.567 s): with the camera y given, a survivor counts only while its counter pill, not just its body,
    // is below the header band — so a fall shot hands off while a live climber's counter is still readable
    const top = q.pt ?? q.t;
    if (y !== undefined && top !== undefined && (top - y) * z + STAGE_MID < 430) return false;
    return (q.l - x) * z + 540 >= 100 && (q.r - x) * z + 540 <= 880;
  };
  // Codex QA of 3aefc66 (4.6–4.8 s): the camera rises just enough that every visible climber's feet stay above the caption
  // band (screen y ≤ 1270, Zone C starts at 1300) — a pan, never a zoom change
  const feetUp = (y: number, x: number, z: number, tt: number) => {
    let need = y;
    r.racers.forEach((_, i) => { const q = pos(i, tt); if (q.b !== undefined && inCol(i, x, z, tt)) need = Math.max(need, q.b - (1270 - STAGE_MID) / z); });
    return need;
  };
  // one shot's camera at tick tt: a wide shot follows the pack; a close-up follows its racer (offset by its framed key) and
  // slides just enough to keep the live pose in the column
  const camOf = (sh: Shot, tt: number): Cam => {
    const k = keys[sh.key], z = sh.z;
    if (k.target === "wide") { const w = wide(tt), x = clamp(w.x, 540 / z, world.w - 540 / z); return { x, y: clampY(feetUp(w.y, x, z, tt), z), z }; }
    const T = k.target, g = fit(k), p = pos(T, tt);
    let x = p.x + (g ? g.x - pos(T, Math.max(0, k.f)).x : 0);
    if (p.l !== undefined && p.r !== undefined) {
      const lo = p.r - 340 / z, hi = p.l + 440 / z;
      x = lo <= hi ? clamp(x, lo, hi) : (p.l + p.r) / 2 - 50 / z;
    }
    return { x: clamp(x, 540 / z, world.w - 540 / z), y: clampY(feetUp(p.y, clamp(x, 540 / z, world.w - 540 / z), z, tt), z), z };
  };
  // the shot's one zoom: the widest the limb guard needs from its start to its end
  const zoomOf = (s: number, from: number, end: number) => {
    const k = keys[s];
    if (k.target === "wide") return k.z;
    const T = k.target, g = fit(k), ref = pos(T, Math.max(0, k.f)).x;
    let z = g ? g.z : k.z;
    for (let tt = Math.max(0, from); tt <= Math.min(end, fr(r.seconds)) - 0.5; tt += 0.5) {
      const p = pos(T, tt);
      if (p.l !== undefined && p.r !== undefined) z = Math.min(z, guardPose(p.l, p.r, p.x + (g ? g.x - ref : 0), z, world).z);
    }
    return Math.max(camStyle(r).wideZ, z);
  };
  let shots = shotList.get(r);
  if (!shots) {
    shots = [];
    const runEnd = (s: number) => { let e = s + 1; while (e < keys.length && keys[e].target === keys[s].target && keys[e].z === keys[s].z) e++; return e; };
    let s = 0, from = -Infinity;
    while (s < keys.length) {
      const e = runEnd(s), end = e < keys.length ? keys[e].f : Infinity, sh: Shot = { key: s, from, z: zoomOf(s, from, end) };
      shots.push(sh);
      const T = keys[s].target, out = T === "wide" ? undefined : r.racers[T].out;
      if (T !== "wide" && out !== undefined && e < keys.length && keys[s].f <= fr(out) && fr(out) + FALL_CUT < end) {
        // the fall shot cuts on the first half-tick after the fall where the faller's pose would leave the column
        let cut = fr(out) + FALL_CUT;
        for (let tt = fr(out); tt < cut; tt += 0.5) {
          const p = pos(T, tt), c = camOf(sh, tt);
          if (p.l !== undefined && p.r !== undefined && ((p.l - c.x) * c.z + 540 < 100 || (p.r - c.x) * c.z + 540 > 880)) { cut = tt; break; }
          // Codex QA of 3aefc66 (9.433–9.483 s): also cut on the first frame after the fall with no surviving climber in view
          if (tt > fr(out) && !r.racers.some((x, i) => i !== T && (x.out === undefined || fr(x.out) > tt) && inCol(i, c.x, c.z, tt, c.y))) { cut = tt; break; }
        }
        const e2 = runEnd(e), end2 = e2 < keys.length ? keys[e2].f : Infinity;
        // a fall shot that would last < 0.3 s (no survivor in view right after the fall) is dropped: the shot before it runs
        // on and cuts straight to the survivor shot, so cuts stay ≥ 0.3 s apart and no frame holds empty ropes
        if (cut - sh.from < 9 && shots.length > 1) shots.pop();
        shots.push({ key: e, from: cut, z: zoomOf(e, cut, end2) }); // the next shot starts early, straight after the fall
        s = e2; from = end2;
        continue;
      }
      s = e; from = end;
    }
    shotList.set(r, shots);
  }
  let n = 0;
  for (let i = 0; i < shots.length; i++) if (shots[i].from <= f) n = i;
  return camOf(shots[n], f);
};
// the half-tick indices (f × 2) where the cut camera changes shot — a fade never spans one (hudLine)
export const cutFrames = (r: RaceSpec, pos: (i: number, f: number) => Focus, wide: (f: number) => Focus, world: World = STAGE): Set<number> => {
  const got = new Set<number>();
  if (r.cam !== "cut") return got;
  cameraAt(r, 0, pos, wide, world);
  for (const sh of shotList.get(r) ?? []) if (Number.isFinite(sh.from)) got.add(Math.round(sh.from * 2));
  return got;
};
// v3 follow camera (z = 1): the camera y that keeps every box (scene y top → bottom, pill included) inside Zone B (screen y
// 430–1280) when the pack fits, else the one that keeps the HIGHEST box clear of the header (the strict rule)
export const fitFollow = (boxes: { top: number; bottom: number }[]) => {
  if (!boxes.length) return STAGE_MID;
  const hi = Math.min(...boxes.map((b) => b.top)) + (STAGE_MID - 430), lo = Math.max(...boxes.map((b) => b.bottom)) - (1280 - STAGE_MID);
  return lo <= hi ? (lo + hi) / 2 : hi;
};
// a racer that drops out leaves the follow target over FOLLOW_FADE ticks instead of vanishing in one tick (Codex QA of PR #55,
// Dec 10: under the fixed 1× shot the mountain camera jumped ~45 px in one frame at the first fail). `fy(gone, at)` builds the
// target from every racer with !gone(i), each evaluated at tick at(i); a racer that just left is held at its out tick and
// blended away with a smoothstep
export const FOLLOW_FADE = 36;
export const followFade = (r: RaceSpec, f: number, fy: (gone: (i: number) => boolean, at: (i: number) => number) => number) => {
  const outT = (i: number) => (r.racers[i].out === undefined ? Infinity : fr(r.racers[i].out!));
  const now = fy((i) => f >= outT(i), () => f);
  const recent = r.racers.map((_, i) => i).filter((i) => f >= outT(i) && f < outT(i) + FOLLOW_FADE);
  if (!recent.length) return now;
  const k = Math.min(...recent.map((i) => smooth((f - outT(i)) / FOLLOW_FADE)));
  const held = fy((i) => f >= outT(i) && !recent.includes(i), (i) => (recent.includes(i) ? outT(i) : f));
  return held + (now - held) * k;
};
// a follow target eased over neighbouring ticks (± half, every `step`), so the tracking camera glides when a racer drops out
export const glide = (fn: (t: number) => Focus, f: number, half = 24, step = 6): Focus => {
  let x = 0, y = 0, n = 0;
  for (let d = -half; d <= half; d += step) { const p = fn(Math.max(0, f + d)); const wgt = half + step - Math.abs(d); x += p.x * wgt; y += p.y * wgt; n += wgt; }
  return { x: x / n, y: y / n };
};
// is the camera on a close-up of racer i right now (the fail beat)?
export const closeOn = (r: RaceSpec, f: number): number | null => {
  for (const o of beats(r)) { const t = fr(o.at); if (f >= t - KEY.close && f <= t + KEY.hold) return o.i; }
  return null;
};

// ── single-focus colour hierarchy (user, 2026-12-03) ─────────────────────────────────────────────────────────────────
// One racer carries a neon accent per beat, so the eye locks onto one subject: crimson while it strains and fails, gold for
// the winner from the finale push-in on, cyan for the active racer otherwise — the fake-out lead the opening tease is on,
// then the next racer to fail, then the winner. Everyone else keeps a muted version of their own colour.
export type Accent = "gold" | "cyan" | "crimson";
export const ACCENTS: Record<Accent, string> = { gold: "250, 204, 21", cyan: "56, 189, 248", crimson: "239, 68, 68" }; // #FACC15 #38BDF8 #EF4444
export const STRAIN = 75; // ticks of strain before a fail (trembling, red arms, sweat)
export const focusAt = (r: RaceSpec, f: number): { i: number; accent: Accent } => {
  const w = winnerIndex(r), os = outs(r);
  if (f >= fr(r.finish) - KEY.finPre) return { i: w, accent: "gold" };
  for (const o of os) { const t = fr(o.at); if (f >= t - STRAIN && f < t + KEY.hold + 6) return { i: o.i, accent: "crimson" }; }
  for (const x of r.racers) { if (x.slip === undefined) continue; const t = fr(x.slip); if (f >= t - 30 && f < t + KEY.hold + 6) return { i: r.racers.indexOf(x), accent: "crimson" }; }
  for (const s of r.resets ?? []) { const t = fr(s.at); if (f >= t && f < t + KEY.resetIn + KEY.resetHold + KEY.resetOut) return { i: s.focus, accent: "cyan" }; }
  const first = r.resets?.[0];
  if (first && os.length && f < fr(os[0].at) - STRAIN) return { i: first.focus, accent: "cyan" };
  const next = os.find((o) => fr(o.at) > f);
  return { i: next ? next.i : w, accent: "cyan" };
};

// the leader at tick f among the racers still in (the DAY 1 rookie never leads), with a little hysteresis so the header's
// "X LEADS" line never flickers between two close racers; `height` = progress 0..1 of racer i at tick f
const leaders = new WeakMap<RaceSpec, Map<string, number[]>>();
export const leaderAt = (r: RaceSpec, tag: string, height: (i: number, f: number) => number, f: number, margin = 0.02) => {
  let byTag = leaders.get(r);
  if (!byTag) leaders.set(r, (byTag = new Map()));
  let t = byTag.get(tag);
  if (!t) {
    t = [];
    let cur = -1;
    for (let k = 0; k <= fr(r.seconds) + 1; k++) {
      const alive = r.racers.map((_, i) => i).filter((i) => !isOut(r, i, k) && r.racers[i].role !== "rookie");
      if (!alive.length) { t.push(Math.max(0, cur)); continue; }
      const best = alive.reduce((a, b) => (height(b, k) > height(a, k) ? b : a));
      if (cur < 0 || !alive.includes(cur) || height(best, k) > height(cur, k) + margin) cur = best;
      t.push(cur);
    }
    byTag.set(tag, t);
  }
  return t[Math.max(0, Math.min(t.length - 1, Math.floor(f)))];
};

// strain 0..1 of racer i at frame f: builds over the 2.5 s before their fail (trembling, red arms, sweat), 0 after it
export const strainOf = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i];
  if (x.out === undefined) return 0;
  const out = fr(x.out);
  return f >= out ? 0 : clamp((f - (out - STRAIN)) / 60);
};
// Signature props (user, 2026-12-04): a gold crown on EGO / PRIDE, a headband on DISCIPLINE / GRIT / CONSISTENCY, and a red
// glowing aura with sparks + trembling limbs on OBSESSION / ANGER / OVERDRIVE before they burn out.
export type Prop = "crown" | "headband" | "aura";
export const PROPS: Record<string, Prop> = { EGO: "crown", PRIDE: "crown", DISCIPLINE: "headband", GRIT: "headband", CONSISTENCY: "headband",
  OBSESSION: "aura", ANGER: "aura", OVERDRIVE: "aura" };
export const propOf = (name: string): Prop | undefined => PROPS[name];
export const RAGE = 120; // ticks: the aura builds over the 4 s before the fail
// aura 0..1 of racer i at tick f: a faint signature glow from frame 0 (0.3), building to 1 just before the fail, gone after it
export const rageOf = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i];
  if (propOf(x.name) !== "aura" && chaosKind(r, x) !== "rage") return 0;
  if (x.out === undefined) return 0.3;
  const out = fr(x.out);
  return f >= out ? 0 : 0.3 + 0.7 * smooth((f - (out - RAGE)) / RAGE);
};
// ── chaotic personality contrast (user, 2026-12-07; the mechanic of a 2.09M-view chaotic-fail Short) ──────────────────
// On the moving races one role goes HYPER-SPEED (afterimages, speed lines, a frantic limb cycle) and wipes out hard (tumble +
// dizzy stars), one RAGES (violent tremble, anger mark, steam, red heat) and smashes its equipment at its fail (`tool`), and the
// calm winner keeps one unchanged tempo and a level head from frame 0 to the finish (a slow breathing halo, no tremble).
export type ChaosTool = "rope" | "axe" | "torch" | "pick";
export const CHAOS: Partial<Record<RaceLayout, { speed: RaceRole; rage: RaceRole; tool: ChaosTool }>> = {
  "rope-climb-race": { speed: "surge", rage: "burnout", tool: "rope" },
  "mountain-climb-race": { speed: "falsepeak", rage: "storm", tool: "axe" },
  "escape-chase": { speed: "rival", rage: "burnout", tool: "torch" },
  "the-mine": { speed: "surge", rage: "breaker", tool: "pick" },
};
export const SPEED_CYCLE = 1.8; // the hyper-speed racer's limb cycle vs a normal one
export const CALM_HZ = 1 / 2.4; // the calm winner's breathing halo
export const chaosKind = (r: RaceSpec, x: RaceRacer): "speed" | "rage" | "calm" | null => {
  const c = CHAOS[r.layout];
  if (!c) return null;
  return x.winner ? "calm" : x.role === c.speed ? "speed" : x.role === c.rage ? "rage" : null;
};
// when the speed racer wipes out (its fail, or its trip for a racer that recovers), in seconds
export const wipeAt = (x: RaceRacer) => x.out ?? x.slip;
// 0..1 chaos levels of racer i at tick f: speed = 1 from frame 0 until the wipe-out; fury = 0.55 from frame 0 building to 1
// just before the fail, 0 after it; calm = 1 until the finish (then the celebration takes over)
export const chaosOf = (r: RaceSpec, i: number, f: number) => {
  const x = r.racers[i], k = chaosKind(r, x), t = f / TICK;
  const w = wipeAt(x);
  const stop = x.role === "falsepeak" && r.false_peak !== undefined ? Math.min(w ?? 99, r.false_peak) : w; // it stands on the false peak
  const speed = k === "speed" && (stop === undefined || t < stop) ? 1 : 0;
  const fury = k === "rage" && x.out !== undefined && t < x.out ? 0.55 + 0.45 * smooth((f - (fr(x.out) - RAGE)) / RAGE) : 0;
  const calm = k === "calm" && t < r.finish ? 1 : 0;
  return { kind: k, speed, fury, calm };
};
// dizzy stars over the speed racer's head: in for 0.2 s after it lands (`land` ticks after the wipe-out), out after 2 s
export const dizzyOf = (r: RaceSpec, i: number, f: number, land = 14) => {
  const x = r.racers[i], w = wipeAt(x);
  if (chaosKind(r, x) !== "speed" || w === undefined) return 0;
  const a = f - fr(w) - land;
  return a < 0 ? 0 : smooth(a / 6) * (1 - smooth((a - 54) / 12));
};
// the signature prop: the rage role always wears the red aura (whatever its name)
export const propFor = (r: RaceSpec, x: RaceRacer): Prop | undefined => (chaosKind(r, x) === "rage" ? "aura" : propOf(x.name));
export const impactsOf = (r: RaceSpec) => [...beats(r).map((b) => fr(b.at)), ...(r.events ?? []).map((e) => fr(e.at))];
// 0 → 1 over `len` seconds after a slip (the setback), back to 0 over `back` seconds — for poses / progress dips
export const slipK = (x: RaceRacer, t: number, len = 0.35, back = 0.9) =>
  x.slip === undefined || t < x.slip ? 0 : t < x.slip + len ? smooth((t - x.slip) / len) : 1 - smooth((t - x.slip - len) / back);
// the late, decisive overtake (v3): a winner curve that meets `rival(over)` exactly at `over`, then pulls ahead to `end` at
// `fin` — convex before (it stays behind), so the lead changes at the overtake and nowhere else
export const comeback = (t: number, start: number, over: number, atOver: number, fin: number, end: number, p = 1.6) =>
  t <= over ? start + (atOver - start) * Math.pow(clamp(t / over), p) : atOver + (end - atOver) * Math.pow(clamp((t - over) / (fin - over)), 0.9);
