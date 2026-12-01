import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../fonts";
import { hasSfx, voFor } from "../../timing";
import type { VideoSpec } from "../../types";
import { BLACK, BigText, EndCard, blurFor } from "./stage";
import { dayAt, progressAt, viralBeats } from "./beats";
import { DayOneToHundredScene, HAMMER_CYCLE, HAMMER_STRIKE, BRICK_CYCLE, BRICK_TAP } from "./DayOneToHundred";
import { SideBySideStackScene, blockLandFrames } from "./SideBySideStack";
import { TimelineEvolutionScene, rowRevealFrames } from "./TimelineEvolution";
import { DarkPsychScene, counterFrame, tacticFor } from "./DarkPsychBreakdown";

const VOICE = 1.0, MUSIC = 0.18, DROP = 0.9, WORK = 0.22;
const MUSIC_CUT = 600; // cinematic-rise.mp3 hard-cuts at 20.0 s → aligned to the payoff frame

const Sfx: React.FC<{ name: string; at: number; volume: number }> = ({ name, at, volume }) =>
  hasSfx(name) && at >= 0 ? (
    <Sequence from={Math.round(at)} layout="none" durationInFrames={90}>
      <Audio src={staticFile(`sfx/${name}.mp3`)} volume={volume} />
    </Sequence>
  ) : null;

const TopLabel: React.FC<{ text: string; until: number }> = ({ text, until }) => {
  const f = useCurrentFrame();
  if (f >= until) return null;
  return (
    <div style={{ position: "absolute", top: 178, width: "100%", textAlign: "center", fontFamily: sans, fontWeight: 700, fontSize: 40, letterSpacing: 13, color: "#fff", opacity: 0.92 }}>{text}</div>
  );
};
const Header: React.FC<{ title: string; video: VideoSpec }> = ({ title, video }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: 60, width: "100%", textAlign: "center", fontFamily: sans, fontWeight: 700, color: "#fff" }}>
      <div style={{ fontSize: 54, letterSpacing: 16 }}>{title}</div>
      <div style={{ fontSize: 40, letterSpacing: 8, opacity: 0.75, marginTop: 6 }}>{`DAY ${Math.round(dayAt(video, f))}`}</div>
    </div>
  );
};

export const ViralContrast: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = viralBeats(video);
  const T = video.template;
  const split = T === "day-1-to-100" || T === "dark-psych-breakdown";
  const p = progressAt(video, f);
  const punch = f >= b.payoffStart ? spring({ frame: f - b.payoffStart, fps, config: { damping: 9, stiffness: 160 } }) * 0.025 : 0;
  const cam = 1 + 0.02 * p + punch;
  const blur = blurFor(f, b.endStart);
  const lines = video.punchline ?? ["KEEP GOING.", "IT COMPOUNDS."];
  // captions for the hook and contrast beats
  const caps = video.scenes.slice(0, b.last).map((s, i) => ({ text: s.caption ?? "", at: b.starts[i] + 2, until: b.starts[i + 1] - 2 }));
  // work SFX timings (only until the payoff)
  const work: { name: string; at: number }[] = [];
  if (T === "day-1-to-100") {
    const [cyc, hit] = video.metaphor === "staircase" ? [BRICK_CYCLE, BRICK_TAP] : [HAMMER_CYCLE, HAMMER_STRIKE];
    for (let k = 0; k * cyc + hit < b.payoffStart; k++) work.push({ name: "tap", at: k * cyc + hit });
    for (let k = 1; k * 54 < b.payoffStart; k++) work.push({ name: "scribble", at: k * 54 });
  } else if (T === "side-by-side-stack") {
    blockLandFrames(video).forEach((t) => work.push({ name: "tap", at: t }));
  } else if (T === "timeline-evolution") {
    rowRevealFrames(video).slice(1).forEach((t) => work.push({ name: "air-whoosh", at: t - 4 }));
  } else if (T === "dark-psych-breakdown") {
    if (tacticFor(video) === "pressure") for (let k = 0; k * 15 < b.payoffStart; k++) work.push({ name: "tick", at: k * 15 });
    work.push({ name: "soft-pop", at: counterFrame(video) });
  }
  const Scene = T === "day-1-to-100" ? DayOneToHundredScene : T === "side-by-side-stack" ? SideBySideStackScene : T === "timeline-evolution" ? TimelineEvolutionScene : DarkPsychScene;
  const musicDelay = Math.max(0, b.payoffStart - MUSIC_CUT);
  return (
    <AbsoluteFill style={{ backgroundColor: BLACK }}>
      <AbsoluteFill style={{ transform: `scale(${cam})`, filter: blur ? `blur(${blur}px)` : undefined }}>
        <Scene video={video} />
        {split ? (
          <>
            {caps.map((c, i) => <BigText key={i} lines={[c.text]} at={c.at} until={c.until} top={52} size={50} />)}
            <TopLabel text={video.top_label ?? "DOER"} until={b.payoffStart} />
          </>
        ) : (
          <>
            <Header title={video.title ?? "SAME GOAL"} video={video} />
            {caps.map((c, i) => <BigText key={i} lines={[c.text]} at={c.at} until={c.until} top={205} size={44} />)}
          </>
        )}
        <BigText lines={lines} at={b.payoffStart} until={b.endStart + 2} top={split ? 40 : 196} size={split ? 72 : 58} />
      </AbsoluteFill>
      <EndCard from={b.endStart} text={video.end_card ?? "FOLLOW\nFOR MORE"} />
      {/* layer 1: voice beats */}
      {video.scenes.map((_, i) => {
        const vo = voFor(video, i);
        return vo ? (
          <Sequence key={i} from={b.starts[i]} layout="none">
            <Audio src={staticFile(vo.file)} volume={VOICE} />
          </Sequence>
        ) : null;
      })}
      {/* layer 2: rising cinematic beat, hard cut aligned to the payoff */}
      <Sequence from={musicDelay} layout="none">
        <Audio src={staticFile(`audio/${video.audio ?? "cinematic-rise.mp3"}`)} startFrom={Math.max(0, MUSIC_CUT - b.payoffStart)}
          volume={(fr) => MUSIC * interpolate(fr, [0, 12], [0, 1], { extrapolateRight: "clamp" })} />
      </Sequence>
      {/* layer 3: work sounds · layer 4: bass drop on the payoff line */}
      {work.map((w, i) => <Sfx key={i} name={w.name} at={w.at} volume={w.name === "scribble" ? 0.1 : WORK} />)}
      <Sfx name="day100-drop" at={b.payoffStart} volume={DROP} />
    </AbsoluteFill>
  );
};
