// Standalone v4 story contract. No race engine, generator, or production rotation dependency.
export const STORY_TEMPLATES = ["underdog-comeback", "rising-flood-chamber"] as const;
export type StoryTemplate = typeof STORY_TEMPLATES[number];
export const SETTINGS = ["observatory", "radio-station", "greenhouse"] as const;
export const MEDIA = ["water", "sand", "closing-walls"] as const;
export const MECHANISMS = ["valve", "hatch", "ladder"] as const;
export const STORY_PALETTES = {
  ice: ["#67e8f9", "#fb7185", "#c4b5fd", "#94a3b8"],
  mint: ["#6ee7b7", "#fda4af", "#a5b4fc", "#cbd5e1"],
  sunset: ["#fde047", "#f9a8d4", "#93c5fd", "#c4b5fd"],
} as const;
export type StoryRole = "hero" | "mockerA" | "mockerB" | "panic" | "rage" | "doubt" | "calm";
export type StoryActor = { role: StoryRole; name: string; color?: string };
export type StoryOptions = {
  setting?: typeof SETTINGS[number]; medium?: typeof MEDIA[number];
  mechanism?: typeof MECHANISMS[number]; palette?: keyof typeof STORY_PALETTES;
  cast?: StoryActor[]; backdrop?: boolean;
  music?: "race-track-5.mp3" | "race-track-6.mp3";
};
// Fail visibly on unsupported inputs; never silently render a different story than its metadata.
export function storyOptions(input: StoryOptions = {}): StoryOptions {
  for (const [key, values] of [["setting", SETTINGS], ["medium", MEDIA], ["mechanism", MECHANISMS], ["palette", Object.keys(STORY_PALETTES)]] as const) {
    if (input[key] !== undefined && !(values as readonly string[]).includes(input[key]!)) throw new Error(`Unsupported story ${key}: ${input[key]}`);
  }
  const roles = new Set<string>();
  for (const a of input.cast ?? []) {
    if (!/^[A-Z][A-Z ]{0,12}$/.test(a.name) || !["hero","mockerA","mockerB","panic","rage","doubt","calm"].includes(a.role) || roles.has(a.role) || (a.color && !/^#[0-9a-fA-F]{6}$/.test(a.color))) throw new Error("Invalid or duplicate story actor");
    roles.add(a.role);
  }
  return input;
}
export function storyActor(o: StoryOptions, role: StoryRole, name: string, index: number) {
  const actor = o.cast?.find(a => a.role === role);
  return { name: actor?.name ?? name, color: actor?.color ?? STORY_PALETTES[o.palette ?? "ice"][index] };
}
export const CAREERS = {
  observatory: { label: "OBSERVATORY", role: "CREW LEAD", failure: "BEACON OFFLINE" },
  "radio-station": { label: "RADIO STATION", role: "RADIO LEAD", failure: "SIGNAL LOST" },
  greenhouse: { label: "GREENHOUSE", role: "GROWTH LEAD", failure: "PUMP OFFLINE" },
} as const;
// Both halves of the montage are deliberately legible, not a continuously flickering counter.
export function montageDay(t: number) { return t < 4.2 ? 1 : t < 9 ? 30 : t < 16.6 ? 100 : 365; }
// The press reverses along its rails; no solid wall is deleted or scaled away.
export function chamberState(t: number, medium: typeof MEDIA[number] = "water") {
  const base = floodState(t);
  const press = span(t, 0, 16.6) * (1 - span(t, 16.6, 18.3));
  return { ...base, surface: medium === "closing-walls" ? CHAMBER.floor : base.surface,
    stored: medium === "closing-walls" ? 0 : base.stored,
    inlet: medium === "closing-walls" ? 0 : base.inlet,
    drained: medium === "closing-walls" ? 0 : base.drained,
    ceilingY: 480 + press * 350, wallOffset: press * 45 };
}
export const STORY_FPS = 60;
export const STORY_SECONDS = 19.3;
export const STORY_FRAMES = Math.round(STORY_FPS * STORY_SECONDS);
export const STORY_BEATS = { twist: 4.2, escalation: 9, setback: 13.4, decisive: 16.6, win: 18.3, overlay: 18.7 } as const;
export const isStory = (video: { template?: string }) => STORY_TEMPLATES.some((t) => t === video.template);
export const limit = (t: number, a = 0, b = 1) => Math.max(a, Math.min(b, t));
export const ease = (t: number) => { const u = limit(t); return u * u * (3 - 2 * u); };
export const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
export type Point = readonly [number, number];

// One inlet, one stored water volume, one outlet. These are cumulative cross-section areas (unit depth).
export const CHAMBER = { left: 130, right: 850, top: 480, floor: 1240, width: 720, inletRate: 10000, initial: 720 * 42, drainRate: 160000 } as const;
export function floodState(t: number) {
  const time = limit(t, 0, STORY_SECONDS);
  const inlet = CHAMBER.inletRate * Math.min(time, 16.6);
  const drained = Math.min(CHAMBER.initial + inlet, CHAMBER.drainRate * Math.max(0, time - 16.6));
  const stored = CHAMBER.initial + inlet - drained;
  const surface = CHAMBER.floor - stored / CHAMBER.width;
  const broken = time >= 9;
  const working = time < 13.4 ? time : time < 14.4 ? 13.4 : time - 1;
  // Oversized fixed T-handle: only the left grip fractures; the right grip stays attached and usable.
  const valveAngle = working < 9 ? 0 : span(working, 9, 15.6) * 90;
  const fragment: Point = !broken ? [668, 1000] : time < 9.7
    ? [668 - span(time, 9, 9.7) * 26, 1000 + span(time, 9, 9.7) * 226]
    : [642, 1226];
  return { inlet, drained, stored, surface, broken, fragment, valveAngle,
    draining: time >= 16.6 && stored > 0, inletClosed: time >= 16.6,
    hatchOpen: span(time, 17.5, 18.3), unlocked: time >= 18.3,
    parts: { shaft: 1, rightGrip: 1, leftGripAttached: broken ? 0 : 1, leftGripLoose: broken ? 1 : 0 },
    slipping: time >= 13.4 && time < 14.4 };
}
export function comebackState(t: number) {
  const stage = t < 4.2 ? "rejected" : t < 16.6 ? "training" : "return";
  const slip = t >= 13.4 && t < 14.4 ? Math.sin(Math.PI * (t - 13.4)) : 0;
  return { stage, day: t < 4.2 ? 1 : Math.round(1 + 364 * span(t, 4.2, 16.6)), slip,
    repaired: t >= 18.3, connection: span(t, 17.4, 18.3), stand: span(t, 14.0, 14.7) };
}
export const storyDefaults = STORY_TEMPLATES.map((template) => ({
  id: template, template, voice: "none" as const, scenes: [], caption: "", hashtags: ["shorts", "motivation", "discipline", "mindset", "stickman"],
  story: template === "underdog-comeback" ? { setting: "observatory" as const, music: "race-track-5.mp3" as const } : { medium: "water" as const, music: "race-track-6.mp3" as const },
}));
