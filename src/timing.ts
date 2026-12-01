import manifest from "../public/voiceovers/manifest.json";
import artManifest from "../public/art/manifest.json";
import { DEFAULT_SCENE_SECONDS, FPS } from "./config";
import type { VideoSpec } from "./types";

type VoScene = { file: string; duration: number; words: number[] };
type Manifest = {
  _meta?: { breath: number; lead: Record<string, number>; chime: boolean; sfx?: Record<string, boolean> };
  [id: string]: unknown;
};
const M = manifest as Manifest;

export const BREATH = M._meta?.breath ?? 0.5; // gentle pause after each spoken line
export const HAS_CHIME = M._meta?.chime ?? false;
export const hasSfx = (name: string) => M._meta?.sfx?.[name] ?? false;
export const leadFor = (video: VideoSpec) => (M._meta?.lead ?? {})[video.template ?? "metaphor"] ?? 0;

export const voFor = (video: VideoSpec, i: number): VoScene | null => {
  if (video.voice === "none") return null;
  const v = M[video.id] as { scenes: VoScene[] } | undefined;
  return v?.scenes?.[i] ?? null;
};

// Each scene holds for: lead-in (template) + exact voiceover length + breath pause
export const sceneFrames = (video: VideoSpec): number[] =>
  video.scenes.map((s, i) => {
    const v = voFor(video, i);
    if (!v) return Math.round((s.duration ?? DEFAULT_SCENE_SECONDS) * FPS);
    return Math.round((leadFor(video) + v.duration + BREATH) * FPS);
  });

export const videoFrames = (video: VideoSpec) => sceneFrames(video).reduce((a, b) => a + b, 0);

// Frame (inside the scene) at which each on-screen word is spoken
export const wordStarts = (video: VideoSpec, i: number, dur: number): number[] => {
  const words = video.scenes[i].text.split(/\s+/).filter(Boolean);
  const v = voFor(video, i);
  const lead = leadFor(video) * FPS;
  if (v && v.words.length === words.length) return v.words.map((t) => Math.max(0, Math.round(lead + t * FPS) - 2));
  const per = Math.max(2, Math.min(5, Math.floor((dur * 0.45) / words.length)));
  return words.map((_, k) => Math.round(lead) + 4 + k * per);
};

// Artwork image for a scene (generated, cached or uploaded) — undefined → hand-drawn SVG fallback
const ART = artManifest as Record<string, string>;
export const artFor = (video: VideoSpec, i: number): string | undefined => ART[`${video.id}#${i}`];

// Spoken word groups (2–3 words) with the frame each group starts — for synced bold captions
export const captionChunks = (video: VideoSpec, i: number, dur: number): { text: string; at: number }[] => {
  const words = video.scenes[i].text.split(/\s+/).filter(Boolean);
  const starts = wordStarts(video, i, dur);
  const chunks: { text: string; at: number }[] = [];
  let k = 0;
  while (k < words.length) {
    let n = words.length - k <= 3 ? words.length - k : 2 + (k % 2); // groups of 2–3, never a lonely last word
    if (words.length - k - n === 1) n += 1;
    const grp = words.slice(k, k + n);
    chunks.push({ text: grp.join(" ").replace(/\.\.\./g, "…"), at: starts[k] });
    k += n;
  }
  return chunks;
};
