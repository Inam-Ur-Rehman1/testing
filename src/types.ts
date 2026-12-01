export const VISUALS = [
  "two-paths-diverging",
  "heavy-mind-tangle",
  "rain-cloud-clearing",
  "broken-hourglass",
  "lone-figure-on-cliff",
  "glowing-heart-shield",
  "overthinking-tangle-to-calm",
  "two-souls-one-line",
  "hand-heart-glow",
] as const;
export type Visual = (typeof VISUALS)[number];

export const ICONS = [
  "phone", "battery-low", "smile-mask", "bed", "closed-door", "message-bubble", "eye",
  "cloud-rain", "cracked-heart", "moon", "shield", "two-people-apart", "clock",
] as const;
export type Icon = (typeof ICONS)[number];

export const TEMPLATES = ["metaphor", "split-comparison", "seamless-loop-diagram", "three-signs-list", "unsent-note"] as const;
export type Template = (typeof TEMPLATES)[number];

export type Side = { label?: string; caption: string; icon: Icon };

export type Scene = {
  text: string; // spoken + shown (word by word, synced to the voice)
  visual?: Visual; // metaphor drawing (metaphor template, or hook/payoff scenes of other templates)
  duration?: number; // seconds — only used when there is no voiceover
  emphasis?: string[]; // words shown in italic
  key?: boolean; // the key realization line → bass-drop + chime
  left?: Side; // split-comparison: "What it looks like"
  right?: Side; // split-comparison: "What it really is"
  icon?: Icon; // three-signs-list: the sign's icon
  caption?: string; // three-signs-list: crisp micro-caption under the icon
  node?: string; // seamless-loop-diagram: short label of this step in the cycle
};

export type VideoSpec = {
  id: string;
  title?: string;
  template?: Template; // default "metaphor"
  audio?: string; // background track in public/audio/ (default: default-ambient.mp3)
  voice?: "ava" | "emma" | "none";
  scenes: Scene[];
  caption: string;
  hashtags: string[];
};

export type ScriptsFile = { videos: VideoSpec[] };
