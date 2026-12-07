// Standalone v4 story contract. No race engine, generator, or production rotation dependency.
export const STORY_TEMPLATES = ["underdog-comeback", "rising-flood-chamber"] as const;
export type StoryTemplate = typeof STORY_TEMPLATES[number];
export type StoryOptions = { setting?: "observatory"; medium?: "water"; music?: "race-track-5.mp3" | "race-track-6.mp3" };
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
