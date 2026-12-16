// Seconds measured against the 34.899 s reference picture. The count compresses completed reps in a time-lapse.
export const PUSHUP_SECONDS = 35;
export const PUSHUP_BEATS = {
  boast: 4.1,
  disciplineDrop: 9.39,
  disciplineContact: 9.57,
  disciplineReset: 10.37,
  disciplineAgain: 10.96,
  wristStrain: 12.3,
  egoDrop: 22.05,
  egoContact: 22.38,
  tapeStart: 22.76,
  tapeContact: 23.3,
  tapeEnd: 24.68,
  egoAgain: 25.24,
  egoStall: 26.98,
  pass: 27.75,
  win: 31,
  verdict: 32,
} as const;

type Anchor = readonly [second: number, count: number, cycles: number];
const EGO: readonly Anchor[] = [
  [0, 0, 0], [4, 81, 5], [9.5, 195, 7], [12.3, 244, 4], [16, 311, 5],
  [20, 379, 5], [22.05, 418, 3], [25.24, 418, 0], [26.98, 440, 2],
];
const DISCIPLINE: readonly Anchor[] = [
  [0, 0, 0], [4, 68, 4], [9.39, 158, 6], [10.96, 158, 0],
  [16, 248, 6], [20, 316, 5], [24, 385, 5], [27.75, 448, 5], [31, 500, 4],
];

export type AthleteId = "ego" | "discipline";
export const ramp = (time: number, start: number, end: number) => {
  const x = Math.min(1, Math.max(0, (time - start) / (end - start)));
  return x * x * (3 - 2 * x);
};

export const pushupRep = (athlete: AthleteId, time: number) => {
  const anchors = athlete === "ego" ? EGO : DISCIPLINE;
  for (let i = 1; i < anchors.length; i++) {
    const [end, next, cycles] = anchors[i];
    if (time >= end) continue;
    const [start, previous] = anchors[i - 1];
    if (!cycles) return { count: previous, depth: 0 };
    const progress = Math.max(0, (time - start) / (end - start)) * cycles;
    const complete = Math.floor(progress);
    return {
      count: previous + Math.floor((next - previous) * complete / cycles),
      depth: (1 - Math.cos(2 * Math.PI * (progress - complete))) / 2,
    };
  }
  return { count: anchors[anchors.length - 1][1], depth: 0 };
};

export const repContacts = (athlete: AthleteId) => {
  const anchors = athlete === "ego" ? EGO : DISCIPLINE;
  return anchors.slice(1).flatMap(([end, , cycles], i) => {
    const start = anchors[i][0];
    return Array.from({ length: cycles }, (_, j) => start + (j + 0.5) * (end - start) / cycles);
  });
};

export const pushupPose = (athlete: AthleteId, time: number) => {
  const b = PUSHUP_BEATS;
  const ego = athlete === "ego";
  const rep = pushupRep(athlete, time);
  const fall = ego
    ? ramp(time, b.egoDrop, b.egoContact) * (1 - ramp(time, b.tapeStart, b.tapeContact))
    : ramp(time, b.disciplineDrop, b.disciplineContact) * (1 - ramp(time, b.disciplineReset, b.disciplineAgain));
  const wrap = ego ? ramp(time, b.tapeStart, b.tapeContact) * (1 - ramp(time, b.tapeEnd, b.egoAgain)) : 0;
  const final = ego ? ramp(time, b.egoStall, b.egoStall + 0.58) : 0;
  const victory = ego ? 0 : ramp(time, b.win, b.win + 0.62);
  const wrapped = ego ? ramp(time, b.tapeContact, b.tapeContact + 0.27) : 0;
  const strain = ego ? ramp(time, b.wristStrain, b.wristStrain + 0.8) * (1 - 0.72 * wrapped) : 0;
  return { ...rep, fall: Math.max(fall, final), wrap, victory, wrapped, strain };
};
