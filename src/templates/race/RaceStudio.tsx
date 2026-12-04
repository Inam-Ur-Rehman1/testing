import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { VideoSpec } from "../../types";
import { PALETTES } from "../../types";
import { SAFE } from "../viral/layout";
import { Callout, EndPrompt, Header, JumpCard, WeatherLayer, shakeAt } from "./fx";
import { cameraAt, clamp, fr, impactsOf, raceOf, type RaceLayout } from "./spec";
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
export const MUSIC = 0.8, END_FADE = 15, MUSIC_FADE_IN = 2;
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const endFade = (f: number, total: number) => interpolate(f, [total - 1 - END_FADE, total - 1], [1, 0], { ...CLAMP, easing: Easing.inOut(Easing.sin) });
export const musicFile = (video: VideoSpec) => video.audio ?? `race/${video.id}.mp3`;

const Sfx: React.FC<{ name: string; at: number; volume: number; total: number }> = ({ name, at, volume, total }) =>
  at >= 0 && at < total ? (
    <Sequence from={Math.round(at)} layout="none" durationInFrames={100}>
      <Audio src={staticFile(`sfx/${name}.mp3`)} volume={(t) => volume * endFade(Math.round(at) + t, total)} />
    </Sequence>
  ) : null;

export const RaceStudio: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const f = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const r = raceOf(video);
  const kit = KITS[r.layout];
  const glow = PALETTES[video.palette ?? "cool-cyan"] ?? PALETTES["cool-cyan"];
  // dynamic camera: zoom + pan onto every fail, the next survivor, back out wide for the winner (see cameraKeys)
  const cam = cameraAt(r, f, (i, t) => kit.pos(r, i, t), (t) => kit.wide(r, t));
  const sh = shakeAt((kit.impacts ?? impactsOf)(r), f);
  const tx = 540 - cam.x * cam.z + sh.x, ty = SAFE.mid - cam.y * cam.z + sh.y;
  const wx = kit.weather?.(r, f);
  const promptAt = fr(r.prompt_at);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* the race, clipped to the safe window; the camera moves the scene, never the text */}
      <AbsoluteFill style={{ clipPath: `inset(${SAFE.top}px 0px ${1920 - SAFE.bottom}px 0px)` }}>
        <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.z})` }}>
          <kit.Scene race={r} />
        </AbsoluteFill>
        {wx && <WeatherLayer kind={wx.kind} k={wx.k} />}
      </AbsoluteFill>
      {/* HUD: the bet header is on screen at frame 0 and gives way to the debate prompt at the end (no brand card) */}
      <Header live={kit.live?.(r, f)} bet={r.header} glow={glow} hide={clamp((f - promptAt) / 8)} />
      {r.racers.map((x, i) => (x.out !== undefined && x.callout ? <Callout key={i} text={x.callout} color={x.mystery ? "205, 212, 255" : x.color} at={fr(x.out) + 2} /> : null))}
      {(r.events ?? []).map((e, i) => <JumpCard key={i} text={e.card} at={fr(e.at)} />)}
      <EndPrompt text={r.end_prompt} at={promptAt} glow={glow} />
      <Audio src={staticFile(`audio/${musicFile(video)}`)} volume={(t) => MUSIC * interpolate(t, [0, MUSIC_FADE_IN], [0, 1], CLAMP) * endFade(t, durationInFrames)} />
      {kit.sfx(r).map((s, i) => <Sfx key={i} name={s.name} at={s.at} volume={s.volume} total={durationInFrames} />)}
    </AbsoluteFill>
  );
};
