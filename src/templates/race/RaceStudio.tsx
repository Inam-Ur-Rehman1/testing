import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { VideoSpec } from "../../types";
import { PALETTES } from "../../types";
import { SAFE } from "../viral/layout";
import { CamContext, Callout, EndPrompt, Grain, Header, JumpCard, WeatherLayer, popAgeOf, shakeAt } from "./fx";
import { CLOSE, STAGE_MID, TICK, cameraAt, clamp, fr, impactsOf, raceOf, type RaceLayout } from "./spec";
import { ZONE } from "./zones";
import type { LayoutKit } from "./kit";
import { barbell } from "./Barbell";
import { pullup } from "./Pullup";
import { rope } from "./Rope";
import { mountain } from "./Mountain";

export const KITS: Record<RaceLayout, LayoutKit> = {
  "barbell-elimination": barbell,
  "pullup-bar-endurance": pullup,
  "rope-climb-race": rope,
  "mountain-climb-race": mountain,
};

// Sound: the per-video synth track (scripts/generate-audio-assets.py --race, exactly as long as the video) from frame 0,
// SFX on every rep / climb / crash / time jump; everything fades over the final 0.5 s so the loop back to frame 0 is clean.
export const MUSIC = 0.8, END_FADE_S = 0.5, MUSIC_FADE_IN = 2;
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const P2 = (v: number) => v.toFixed(3);
// volume over the final 0.5 s, in video frames (60 fps race videos → the last 30 frames)
export const endFade = (frame: number, total: number, fps: number) =>
  interpolate(frame, [total - 1 - END_FADE_S * fps, total - 1], [1, 0], { ...CLAMP, easing: Easing.inOut(Easing.sin) });
export const musicFile = (video: VideoSpec) => video.audio ?? `race/${video.id}.mp3`;

// an SFX cue authored in race ticks (1/30 s), placed on the video frame it lands on
const Sfx: React.FC<{ name: string; at: number; volume: number; total: number; fps: number }> = ({ name, at, volume, total, fps }) => {
  const from = Math.round((at * fps) / TICK);
  return from >= 0 && from < total ? (
    <Sequence from={from} layout="none" durationInFrames={Math.round(3.4 * fps)}>
      <Audio src={staticFile(`sfx/${name}.mp3`)} volume={(t) => volume * endFade(from + t, total, fps)} />
    </Sequence>
  ) : null;
};

export const RaceStudio: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const f = (frame * TICK) / fps; // the race clock in ticks of 1/30 s: continuous, so 60 fps samples every motion twice as often
  const r = raceOf(video);
  const kit = KITS[r.layout];
  const tint = PALETTES[video.palette ?? "cool-cyan"] ?? PALETTES["cool-cyan"];
  // dynamic camera: zoom + pan onto every fail, the attention resets, back out wide for the winner (see cameraKeys)
  const cam = cameraAt(r, f, (i, t) => kit.pos(r, i, t), (t) => kit.wide(r, t));
  const sh = shakeAt((kit.impacts ?? impactsOf)(r), f);
  const tx = 540 - cam.x * cam.z + sh.x, ty = STAGE_MID - cam.y * cam.z + sh.y;
  const wx = kit.weather?.(r, f);
  const promptAt = fr(r.prompt_at);
  const livePop = kit.milestone ? popAgeOf((t) => kit.milestone!(r, t), f) : undefined;
  const busy = clamp((cam.z - 1) / (CLOSE - 1)); // 0 in the wide shot → 1 in a full close-up
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* the race, clipped to the safe window; the camera moves the scene, never the text */}
      <AbsoluteFill style={{ clipPath: `inset(${SAFE.top}px 0px ${1920 - SAFE.bottom}px 0px)` }}>
        <CamContext.Provider value={{ ...cam, sx: sh.x, sy: sh.y }}>
          <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.z})` }}>
            <kit.Scene race={r} />
          </AbsoluteFill>
        </CamContext.Provider>
        {wx && <WeatherLayer kind={wx.kind} k={wx.k} />}
        {/* the video's palette as a soft ambient light on the stage (rotated per video) */}
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 62% 30% at 48% 44%, rgba(${tint},0.11) 0%, rgba(${tint},0) 100%)`, mixBlendMode: "screen" }} />
        {/* Zone A / Zone C read on a darker band so the HUD stays high-contrast over any scene; in a close-up the magnified
            scene (bars, the finish beam) fills the frame, so the band deepens with the zoom and nothing fights the header */}
        <AbsoluteFill style={{ background: `linear-gradient(to bottom, rgba(0,0,0,${P2(0.6 + 0.28 * busy)}) ${SAFE.top}px, rgba(0,0,0,${P2(0.15 + 0.65 * busy)}) ${ZONE.A.bottom - 8}px, rgba(0,0,0,0) ${ZONE.B.top + 10}px, rgba(0,0,0,0) ${ZONE.B.bottom}px, rgba(0,0,0,${P2(0.5 + 0.2 * busy)}) ${SAFE.bottom}px)` }} />
      </AbsoluteFill>
      {/* HUD — Zone A: the live counter + bet, on screen at frame 0, giving way to the debate prompt at the end (no brand card) */}
      <Header live={kit.live?.(r, f)} bet={r.header} hide={clamp((f - promptAt) / 8)} livePop={livePop} />
      {/* Zone C: the fail callouts and the DAYS LATER cards */}
      {r.racers.map((x, i) => (x.out !== undefined && x.callout ? <Callout key={i} text={x.callout} at={fr(x.out) + 2} /> : null))}
      {(r.events ?? []).map((e, i) => <JumpCard key={i} text={e.card} at={fr(e.at)} />)}
      <EndPrompt text={r.end_prompt} at={promptAt} />
      <Grain />
      <Audio src={staticFile(`audio/${musicFile(video)}`)} volume={(t) => MUSIC * interpolate(t, [0, MUSIC_FADE_IN], [0, 1], CLAMP) * endFade(t, durationInFrames, fps)} />
      {kit.sfx(r).map((s, i) => <Sfx key={i} name={s.name} at={s.at} volume={s.volume} total={durationInFrames} fps={fps} />)}
    </AbsoluteFill>
  );
};
