import React from "react";
import { OffthreadVideo, staticFile } from "remotion";
import type { LayoutKit, Sfx } from "./kit";
import { fr, STAGE_MID } from "./spec";

// "Two Coins": the Dec 20 exact-story-lock office parable, baked from the R&D 3D scene OfficeTwoCoins.tsx
// (3D, 56 s, 60 fps). Production only plays the baked picture; WebGL never runs here.
const Scene: React.FC = () => (
  <OffthreadVideo muted src={staticFile("race/cg-office-two-coins.mp4")} style={{ width: 1080, height: 1920 }} />
);

// contact sounds for the baked picture: the keyboard, the cash belt, the toss and the drawer, two coins, the bags,
// the seasons outside the window, the claps, the car key, the trophy, the photo wipe and the tears
function contacts(): Sfx[] {
  const sounds: Sfx[] = [];
  function add(name: string, seconds: number, volume = 0.15) {
    sounds.push({ name, at: fr(seconds), volume });
  }
  function typing(from: number, to: number, every: number, volume: number) {
    for (let at = from; at < to; at += every) add("tap", Math.round(at * 100) / 100, volume);
  }
  typing(0.1, 6.0, 0.24, 0.035); // B1 every keystroke sends cash up the belt
  typing(12.9, 16.0, 0.3, 0.03); // keeps typing beside the coins
  typing(18.0, 21.5, 0.13, 0.05); // B4 grit: types faster
  typing(28.0, 36.3, 0.26, 0.03); // B6 never stops typing through the years
  typing(44.3, 47.9, 0.34, 0.025); // the old worker, slower
  for (const at of [1.3, 2.5, 3.6, 4.4]) add("rep", at, 0.06); // cash lands on the boss's pile
  add("air-whoosh", 6.9, 0.1); // B2 the toss
  add("soft-pop", 7.4, 0.1); // caught
  add("whoosh", 8.5, 0.06); // drawer slides out
  for (const at of [8.9, 9.4, 9.9]) add("scribble", at, 0.07); // stuffing stacks in
  add("clank", 10.2, 0.14); // drawer slams
  add("chime", 12.85, 0.11); // B3 coin one
  add("chime", 12.98, 0.08); // coin two
  add("deep-hit", 13.0, 0.08);
  add("deep-hit", 17.95, 0.14); // B4 grit
  for (const at of [21.6, 22.2, 22.8, 23.3]) add("rep", at, 0.07); // B5 the belt overflows
  for (const at of [22.7, 23.2, 23.7]) add("scribble", at, 0.08); // stuffing the leather bags
  add("air-whoosh", 24.3, 0.1); // another bundle
  add("clank", 24.9, 0.1); // into the open drawer
  add("chime", 25.8, 0.08); // still two coins
  // B6 seasons outside the window: wind and rain and snow turning over, one far thunder
  for (let at = 27.7; at < 36.2; at += 1.12) add("air-whoosh", Math.round(at * 100) / 100, 0.06);
  add("thunder", 28.5, 0.06);
  add("thunder", 32.9, 0.05);
  for (const at of [36.6, 36.85, 37.1, 37.35]) add("tap", at, 0.12); // B7 the boss claps
  add("tick", 37.85, 0.1); // the key fob
  add("chime", 38.8, 0.08); // admired
  add("tick", 40.3, 0.08); // clipped to the belt
  add("clank", 43.15, 0.1); // B8 the trophy set down
  add("chime", 43.35, 0.07);
  for (const at of [44.05, 44.45, 44.85, 45.2]) add("tap", at, 0.11); // patronising claps
  add("soft-pop", 48.6, 0.08); // B9 the frame picked up
  add("air-whoosh", 50.2, 0.09); // the dust wiped away
  add("air-whoosh", 50.8, 0.08);
  add("chime", 51.35, 0.1); // the family revealed
  add("sub-drop", 52.3, 0.1); // B10 the close-up
  // a whoosh into every snap / whip baked into the picture
  for (const at of [1.3, 4.6, 6.05, 8.6, 10.45, 12.8, 16.05, 17.95, 19.35, 22.7, 25.7, 36.5, 38.7, 43.25, 47.05, 49.6, 52.3]) add("whoosh", at - 0.3, 0.06);
  return sounds;
}

export const officeTwoCoins: LayoutKit = {
  Scene,
  ownHud: true,
  pos: () => ({ x: 540, y: STAGE_MID }),
  wide: () => ({ x: 540, y: STAGE_MID }),
  impacts: () => [],
  sfx: contacts,
};
