export const VISUALS = [
  "two-paths-diverging",
  "heavy-mind-tangle",
  "rain-cloud-clearing",
  "broken-hourglass",
  "lone-figure-on-cliff",
  "glowing-heart-shield",
] as const;
export type Visual = (typeof VISUALS)[number];

export type Scene = {
  text: string; // on-screen line (revealed word by word)
  visual: Visual; // one of the 6 scene metaphors
  duration?: number; // seconds (default 3.75)
  emphasis?: string[]; // words to show in italic
};

export type VideoSpec = {
  id: string; // lowercase-with-hyphens, unique
  title?: string;
  audio: string; // file name in public/audio/
  scenes: Scene[]; // 3–4 scenes, 12–16 s total
  caption: string; // TikTok caption
  hashtags: string[];
};

export type ScriptsFile = { videos: VideoSpec[] };
