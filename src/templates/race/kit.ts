import type React from "react";
import type { Focus, RaceSpec, Weather } from "./spec";

export type Sfx = { name: string; at: number; volume: number };
// What each race layout provides to the shared studio (camera, header, weather, sound)
export type LayoutKit = {
  Scene: React.FC<{ race: RaceSpec }>;
  pos: (r: RaceSpec, i: number, f: number) => Focus; // where racer i is (camera close-up target)
  wide: (r: RaceSpec, f: number) => Focus; // what the wide shot looks at
  live?: (r: RaceSpec, f: number) => string | undefined; // big live line of the header ("120 KG", "DAY 100", "EGO LEADS")
  milestone?: (r: RaceSpec, f: number) => string | number; // the header's live line pops (spring) whenever this changes
  weather?: (r: RaceSpec, f: number) => { kind: Weather; k: number };
  sfx: (r: RaceSpec) => Sfx[];
  impacts?: (r: RaceSpec) => number[]; // frames that shake the camera (default: every fail + every time jump)
};
