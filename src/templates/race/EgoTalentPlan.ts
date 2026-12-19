// EGO vs TALENT (1G5zOofL_Xo → 40.5 s / 2,430 frames) — the build plan as data: the classroom, every physical prop staged from
// frame 0, the 14-shot map, the camera framing per shot, the lighting states, the six storyboard panels and Codex's measured output
// boxes. Source: the Section 5 READY package in the Daily Brief (Codex, Dec 15) + its output-target rectangles. The scene and the
// 3D layer are built from these numbers; the storyboard (scripts/ego_talent_storyboard.py) draws them; the tests hold them.
//
// Units: output px of the opening wide (1080 × 1920, y down). At the wide the actors' plane maps 1:1; z is depth (− = away from the
// lens) for the later 3D build. Exactly two bodies: EGO and TALENT. No teacher, students, helper hands, reflections or screens.

export const EGO_TALENT = { fps: 60, frames: 2430, seconds: 40.5, w: 1080, h: 1920 } as const;
export type Box = [number, number, number, number]; // x0, y0, x1, y1
export type Pt = [number, number];

// ── safe zones (CLAUDE.md): HUD band y 220–360, action y ≥ 430, key content x 100–880 ─────────────────────────────────────────
export const SAFE = { hud: [220, 360], actionY: 430, x: [100, 880] } as const;

// ── Codex's measured output targets (READY package; ±15–20 px) ──────────────────────────────────────────────────────────────
export const TARGETS = {
  header: [150, 220, 870, 350] as Box,
  egoBody: [170, 1080, 335, 1320] as Box,
  egoLabel: [180, 1025, 325, 1070] as Box,
  talentBody: [635, 1225, 855, 1395] as Box,
  talentLabel: [650, 1170, 850, 1220] as Box,
  card7x8: [200, 500, 860, 955] as Box,
  answer54: [230, 675, 835, 1080] as Box,
  countdown: [300, 745, 865, 1045] as Box,
  paperAPP: [310, 710, 740, 1260] as Box,
} as const;
export const HEADER = ["THE NEXT", "RESULT"] as const; // in the HUD band until the end prompt takes it over (END_PROMPT.at − 0.2 s)
export const LABELS = ["EGO", "TALENT"] as const;
// the lower callout band (2–3 words; below both desks, above the bottom UI) and the one-line end prompt in the HUD band
export const CALLOUT_BOX: Box = [295, 1610, 785, 1690];
export const END_PROMPT = { text: "WHAT DRIVES YOU?", box: [150, 240, 930, 340] as Box, at: 39.4 } as const;
export const LABEL_RGB = ["239,68,68", "148,163,184"] as const; // EGO: red work rim · TALENT: cool grey

// ── the room ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// a dark classroom: back wall with two tall windows (blue night light), the blackboard between them (the A++ TARGET caption is
// written here in shot 11), the wall clock top right (advances through the montage), a floor line, two desks and chairs.
export const ROOM = {
  wall: [0, 430, 1080, 1010] as Box,
  floorY: 1010,
  windows: [[40, 500, 200, 900], [880, 500, 1040, 900]] as Box[],
  board: [300, 470, 780, 760] as Box,
  depth: { wall: -620, desks: 0 },
} as const;
export const CLOCK = { c: [835, 480] as Pt, r: 34 } as const; // top-right of the wall, clear of the header band and the board

export type Desk = { who: 0 | 1; top: Box; legs: [number, number]; chair: Box };
export const DESKS: Desk[] = [
  // EGO, left, upright behind his desk (desk top y 1240: his body box 170–335 × 1080–1320 shows head, shoulders and arms over it)
  { who: 0, top: [120, 1240, 470, 1262], legs: [1262, 1470], chair: [180, 1250, 320, 1420] },
  // TALENT, right and nearer the lens, asleep on folded arms on the desk (body 635–855 × 1225–1395)
  { who: 1, top: [600, 1345, 880, 1367], legs: [1367, 1590], chair: [670, 1360, 820, 1540] },
];

// ── every prop, on set from frame 0 (staged), with who moves it and in which shot. Nothing spawns, nothing moves by itself. ──
export type PropKind =
  | "paper-c" | "paper-aplus" | "retest-form" | "benchmark-sheet" | "practice-pad" | "tally-pad" | "card-deck" | "used-tray"
  | "prompt-stand" | "timer" | "pen" | "marker" | "books" | "paper-stand";
export type Prop = { id: string; kind: PropKind; owner: 0 | 1; at: Box; note: string; usedIn: number[] };
export const PROPS: Prop[] = [
  { id: "c", kind: "paper-c", owner: 0, at: [205, 1222, 285, 1240], note: "the graded C sheet, face down under EGO's thumb; raised in 02, crumpled in 04 and kept on the desk", usedIn: [1, 2, 4, 13] },
  { id: "retest", kind: "retest-form", owner: 0, at: [130, 1226, 200, 1240], note: "a separate blank retest form in the desk tray; filled off-screen in the explicit later-test jump, returned graded A++ in 12", usedIn: [12, 14] },
  { id: "bench", kind: "benchmark-sheet", owner: 0, at: [300, 1224, 350, 1240], note: "a practice sheet with an A+ benchmark written on it (stands for TALENT's result, never his real paper); EGO marks through it in 05", usedIn: [5] },
  { id: "pad", kind: "practice-pad", owner: 0, at: [300, 1230, 370, 1240], note: "the response pad: 54 written, crossed out, 56 + check in 07; the next response in 08", usedIn: [6, 7, 8, 9] },
  { id: "tally", kind: "tally-pad", owner: 0, at: [375, 1232, 425, 1240], note: "the drill tally pad: marks fill to 60/60 in 09, raised in 10", usedIn: [9, 10] },
  { id: "deck", kind: "card-deck", owner: 0, at: [430, 1220, 465, 1240], note: "60 question cards in the input tray (count conserved: input + used = 60)", usedIn: [9] },
  { id: "used", kind: "used-tray", owner: 0, at: [430, 1232, 465, 1240], note: "the used-card tray, empty at frame 0; every card EGO answers is moved here by hand", usedIn: [9, 10] },
  { id: "stand", kind: "prompt-stand", owner: 0, at: [380, 1150, 465, 1222], note: "the hinged flip-card prompt stand: 7 × 8 (06), leaf turned by EGO's hand to √144 (08)", usedIn: [6, 7, 8] },
  { id: "timer", kind: "timer", owner: 0, at: [130, 1206, 180, 1240], note: "the desk countdown timer, started by EGO's button press in 05; 60 SEC → 0 on the last transfer in 09", usedIn: [5, 9] },
  { id: "pen", kind: "pen", owner: 0, at: [290, 1236, 330, 1240], note: "EGO's pen (all writing; grades are pre-marked, never written live)", usedIn: [1, 7, 8, 9, 11] },
  { id: "marker", kind: "marker", owner: 0, at: [340, 1236, 372, 1240], note: "the marker for the benchmark cross-out in 05", usedIn: [5] },
  { id: "books", kind: "books", owner: 0, at: [60, 1420, 150, 1470], note: "a stack of three books on the floor by EGO's chair; pulled onto the desk in 11, one opened, a page turned", usedIn: [11] },
  { id: "aplus", kind: "paper-aplus", owner: 1, at: [800, 1300, 860, 1345], note: "TALENT's A+ paper on its small desk stand; unchanged from frame 0 to the end", usedIn: [3, 12, 14] },
  { id: "aplusStand", kind: "paper-stand", owner: 1, at: [805, 1335, 855, 1345], note: "the stand under TALENT's A+", usedIn: [3] },
];

// ── lighting states: blue night classroom → EGO's red work light (from 04, his own lamp, no figure) → warm later-test light ────
export type Light = "blue" | "red" | "warm";
export const LIGHT: { from: number; to: number; light: Light; ramp: number }[] = [
  { from: 0, to: 9.9, light: "blue", ramp: 0 },
  { from: 9.9, to: 35.1, light: "red", ramp: 0.6 },
  { from: 35.1, to: 40.5, light: "warm", ramp: 0.5 },
];

// ── camera framings: crops of the room (the wide is zoom 1) and prop inserts (the lens goes to the prop until its face fills
// Codex's measured output box). Every crop keeps the 9:16 aspect.
export type Frame = { name: string; box: Box } | { name: string; prop: string; out: Box };
const crop = (name: string, cx: number, cy: number, w: number): Frame => ({ name, box: [cx - w / 2, cy - (w * 8) / 9, cx + w / 2, cy + (w * 8) / 9] });
export const FRAMES = {
  wide: crop("wide", 540, 960, 1080),
  egoPush: crop("egoPush", 320, 1130, 720),
  talentReframe: crop("talentReframe", 720, 1230, 700),
  egoSolo: crop("egoSolo", 290, 1150, 600),
  boardInsert: crop("boardInsert", 340, 1060, 620),
  timerWide: crop("timerWide", 285, 1170, 600),
  standing: crop("standing", 300, 975, 580),
  cardClose: { name: "cardClose", prop: "stand", out: TARGETS.card7x8 },
  answerInsert: { name: "answerInsert", prop: "pad", out: TARGETS.answer54 },
  countdownClose: { name: "countdownClose", prop: "timer", out: TARGETS.countdown },
  resultInsert: { name: "resultInsert", prop: "tally", out: [300, 700, 780, 1180] as Box },
  appReveal: { name: "appReveal", prop: "retest", out: TARGETS.paperAPP },
} as const;

// ── the 14-shot map (Codex's READY package, frames inclusive) ───────────────────────────────────────────────────────────────
export type Shot = { n: number; key: string; f0: number; f1: number; src: [number, number]; frames: (keyof typeof FRAMES)[]; callout: string | null; actors: (0 | 1)[]; props: string[]; sfx: string[] };
export const SHOTS: Shot[] = [
  { n: 1, key: "OPEN", f0: 0, f1: 125, src: [0, 1.3], frames: ["wide"], callout: null, actors: [0, 1], props: ["c", "pen"], sfx: ["paper slide", "cloth rustle"] },
  { n: 2, key: "C", f0: 126, f1: 287, src: [1.3, 2.5], frames: ["wide", "egoPush"], callout: "NOT ENOUGH", actors: [0, 1], props: ["c"], sfx: ["paper turn"] },
  { n: 3, key: "TALENT_A", f0: 288, f1: 527, src: [2.5, 5.7], frames: ["talentReframe", "wide"], callout: "SAME CLASS", actors: [0, 1], props: ["aplus", "aplusStand"], sfx: ["result accent"] },
  { n: 4, key: "STAYS", f0: 528, f1: 689, src: [5.7, 8.5], frames: ["wide", "egoSolo"], callout: "STILL HERE", actors: [0], props: ["c"], sfx: ["paper crumple", "chair shift"] },
  { n: 5, key: "CHALLENGE", f0: 690, f1: 875, src: [8.5, 11.5], frames: ["boardInsert", "egoSolo"], callout: "TRY AGAIN", actors: [0], props: ["bench", "marker", "timer"], sfx: ["marker stroke", "timer button"] },
  { n: 6, key: "QUESTION", f0: 876, f1: 977, src: [11.5, 12.25], frames: ["cardClose"], callout: null, actors: [0], props: ["stand", "pad", "pen"], sfx: ["card hinge"] },
  { n: 7, key: "CORRECTION", f0: 978, f1: 1208, src: [12.25, 13.25], frames: ["answerInsert", "egoSolo", "answerInsert"], callout: "CHECK THE ANSWER", actors: [0], props: ["pad", "pen", "stand"], sfx: ["pencil stop", "cross stroke", "correct tick"] },
  { n: 8, key: "NEXT", f0: 1209, f1: 1343, src: [13.25, 13.9], frames: ["cardClose"], callout: "NEXT QUESTION", actors: [0], props: ["stand", "pen", "pad"], sfx: ["card flip", "pen contact"] },
  { n: 9, key: "MINUTE", f0: 1344, f1: 1649, src: [13.9, 15.75], frames: ["timerWide", "countdownClose"], callout: "TIME LAPSE", actors: [0], props: ["deck", "used", "timer", "tally", "pen", "pad"], sfx: ["timer ticks", "card contacts"] },
  { n: 10, key: "DRILL_RESULT", f0: 1650, f1: 1787, src: [15.75, 16.75], frames: ["resultInsert", "egoSolo"], callout: "ALL SIXTY", actors: [0], props: ["tally", "used"], sfx: ["result accent", "breath", "paper contact"] },
  { n: 11, key: "STUDY_GOAL", f0: 1788, f1: 2105, src: [16.75, 19.9], frames: ["egoSolo", "standing"], callout: "NEXT TEST TARGET", actors: [0], props: ["books", "pen"], sfx: ["book set-down", "page turn", "chair contact"] },
  { n: 12, key: "NEW_RESULT", f0: 2106, f1: 2291, src: [19.9, 22.4], frames: ["appReveal", "talentReframe"], callout: "NEW RESULT", actors: [0, 1], props: ["retest", "aplus"], sfx: ["winner accent"] },
  { n: 13, key: "CALLBACK", f0: 2292, f1: 2363, src: [22.4, 24.5], frames: ["egoSolo", "appReveal"], callout: null, actors: [0], props: ["c", "retest"], sfx: ["soft transition"] },
  { n: 14, key: "END", f0: 2364, f1: 2429, src: [24.5, 26.433], frames: ["wide"], callout: "WHAT DRIVES YOU?", actors: [0, 1], props: ["retest", "aplus"], sfx: ["music resolves"] },
];

// ── the six storyboard panels (Codex's P1–P6) → the frame each is drawn at and the shots it covers ───────────────────────────
export const PANELS: { id: string; t0: number; t1: number; shots: number[]; frame: keyof typeof FRAMES; at: number; caption: string }[] = [
  { id: "P1", t0: 0, t1: 4.8, shots: [1, 2], frame: "wide", at: 2.6, caption: "Two desks: focused EGO (left) vs sleeping TALENT (right). EGO turns the C toward the lens; every prop staged from frame 0." },
  { id: "P2", t0: 4.8, t1: 11.5, shots: [3, 4], frame: "egoSolo", at: 9.4, caption: "TALENT's A+ contrast, then EGO crumples the C (kept) and stays in his red work light; solo crop, no third body." },
  { id: "P3", t0: 11.5, t1: 20.15, shots: [5, 6, 7], frame: "answerInsert", at: 18.4, caption: "Physical prompt stand 7 × 8; 54 crossed out, 56 checked on the same pad. Only EGO's hands." },
  { id: "P4", t0: 20.15, t1: 29.8, shots: [8, 9, 10], frame: "timerWide", at: 25.6, caption: "√144, then the explicit TIME LAPSE drill: timer, input → used tray (60 conserved), 60/60 tally, grounded slump." },
  { id: "P5", t0: 29.8, t1: 35.1, shots: [11], frame: "standing", at: 33.6, caption: "Recovery: books onto the desk, page turn; EGO stands and points at A++ written as a TARGET on the board." },
  { id: "P6", t0: 35.1, t1: 40.5, shots: [12, 13, 14], frame: "wide", at: 40.0, caption: "Warm later test: the separate retest returned A++ vs TALENT's unchanged A+; brief callback; WHAT DRIVES YOU? on the two-desk wide." },
];

// ── Adam's 18 cues (READY package target starts; natural recorded lengths come from the voice run) ─────────────────────────
export const CUES: { id: string; at: number; text: string }[] = [
  { id: "ego-v1", at: 0.15, text: "Talent sleeps. Ego watches." },
  { id: "ego-v2", at: 2.25, text: "Then Ego sees his grade." },
  { id: "ego-v3", at: 4.95, text: "Talent gets an A plus." },
  { id: "ego-v4", at: 7.25, text: "That difference stays with him." },
  { id: "ego-v5", at: 9.65, text: "He won't leave it there." },
  { id: "ego-v6", at: 11.85, text: "So he sets himself a challenge." },
  { id: "ego-v7", at: 14.65, text: "Seven times eight." },
  { id: "ego-v8", at: 16.3, text: "Fifty-four. Wrong." },
  { id: "ego-v9", at: 18.0, text: "He checks it. Fifty-six." },
  { id: "ego-v10", at: 20.15, text: "Next question. Keep moving." },
  { id: "ego-v11", at: 22.6, text: "Sixty questions. One minute." },
  { id: "ego-v12", at: 25.5, text: "The final seconds disappear." },
  { id: "ego-v13", at: 27.65, text: "Sixty out of sixty." },
  { id: "ego-v14", at: 30.0, text: "He rests, then opens the books." },
  { id: "ego-v15", at: 32.8, text: "Now he knows what he's aiming for." },
  { id: "ego-v16", at: 35.25, text: "Next test. A double plus." },
  { id: "ego-v17", at: 37.3, text: "Talent's paper hasn't changed." },
  { id: "ego-v18", at: 39.0, text: "What drives you?" },
];

export const shotAt = (t: number) => SHOTS.find((s) => t * 60 >= s.f0 && t * 60 < s.f1 + 1) ?? SHOTS[SHOTS.length - 1];
export const lightAt = (t: number) => LIGHT.find((l) => t >= l.from && t < l.to) ?? LIGHT[LIGHT.length - 1];
