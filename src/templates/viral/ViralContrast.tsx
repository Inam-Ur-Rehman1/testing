import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../fonts";
import { hasSfx, voFor } from "../../timing";
import type { VideoSpec } from "../../types";
import { PALETTES, type Intro } from "../../types";
import { BLACK, BRAND, BigText, EndCard, PaletteCtx, blurFor } from "./stage";
import { SafeDebug } from "./rig";
import { HEAD, SAFE, SPLIT, metaphorFor } from "./layout";
import { fitLabel } from "./textfit";
import { dayAt, progressAt, viralBeats } from "./beats";
import { DayOneToHundredScene, dayWorkFrames } from "./DayOneToHundred";
import { SideBySideStackScene, stackWorkFrames } from "./SideBySideStack";
import { TimelineEvolutionScene, rowRevealFrames } from "./TimelineEvolution";
import { DarkPsychScene, counterFrame, tacticFor } from "./DarkPsychBreakdown";

const VOICE = 1.0, MUSIC = 0.18, DROP = 0.9, WORK = 0.22;
const MUSIC_CUT = 600; // cinematic-rise.mp3 hard-cuts at 20.0 s → aligned to the payoff frame

// Spoken captions: +20 % vs. the first batch (50 → 60 px split, 44 → 53 px header), ExtraBold, ≤ 2 balanced lines,
// always inside the safe text column (x 140–940, y ≥ 190).
export const CAPTION = { split: { size: 60, min: 56 }, header: { size: 53, min: 49 } };

const Sfx: React.FC<{ name: string; at: number; volume: number }> = ({ name, at, volume }) =>
  hasSfx(name) && at >= 0 ? (
    <Sequence from={Math.round(at)} layout="none" durationInFrames={90}>
      <Audio src={staticFile(`sfx/${name}.mp3`)} volume={volume} />
    </Sequence>
  ) : null;

// HTML tracked label, fitted to the safe text column
const Tracked: React.FC<{ text: string; top: number; size: number; tracking: number; opacity?: number; style?: React.CSSProperties }> = ({ text, top, size, tracking, opacity = 1, style }) => {
  const fit = fitLabel(text, size, tracking, SAFE.textW);
  const debug = React.useContext(SafeDebug);
  return (
    <div style={{ position: "absolute", top, left: SAFE.left, width: SAFE.textW, textAlign: "center", fontFamily: sans, fontWeight: 700, fontSize: fit.size,
      letterSpacing: fit.spacing, textIndent: fit.spacing, color: "#fff", opacity, whiteSpace: "nowrap", ...style }}><span style={debug ? { outline: "3px solid #00FF00" } : undefined}>{text}</span></div>
  );
};

// Header layouts: title + DAY counter; at the payoff the title gives way to the punchline and the counter slides under it
const Header: React.FC<{ title: string; video: VideoSpec; payoffAt: number }> = ({ title, video, payoffAt }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [payoffAt, payoffAt + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const glow = usePaletteGlow(k);
  return (
    <>
      {k < 1 && <Tracked text={title} top={HEAD.title} size={54} tracking={0.3} opacity={1 - k} />}
      <Tracked text={`DAY ${Math.round(dayAt(video, f))}`} top={interpolate(k, [0, 1], [HEAD.dayTop, HEAD.dayAtPayoff])} size={40} tracking={0.2}
        opacity={0.75 + 0.25 * k} style={{ textShadow: glow }} />
    </>
  );
};
const usePaletteGlow = (k: number) => {
  const c = React.useContext(PaletteCtx);
  return k > 0 ? `0 0 ${18 * k}px rgba(${c},0.9)` : undefined;
};

// Opening camera move (first ~1.3 s), rotated per video so consecutive uploads open differently.
// Amplitudes are small on purpose: together with the zoom cap below nothing leaves the safe window.
const introMove = (intro: Intro | undefined, f: number) => {
  const k = Math.min(1, Math.max(0, f / 38)), r = Math.pow(1 - k, 3);
  switch (intro) {
    case "push-in": return { s: 1 + 0.05 * r, x: 0, y: 0 };
    case "pull-back": return { s: 1 - 0.06 * r, x: 0, y: 0 };
    case "rise": return { s: 1 - 0.03 * r, x: 0, y: 22 * r };
    case "drift-left": return { s: 1 + 0.03 * r, x: 30 * r, y: 0 };
    case "drift-right": return { s: 1 + 0.03 * r, x: -30 * r, y: 0 };
    default: return { s: 1, x: 0, y: 0 };
  }
};

export const ViralContrast: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = viralBeats(video);
  const T = video.template;
  const split = T === "day-1-to-100" || T === "dark-psych-breakdown";
  const L = split ? SPLIT : HEAD;
  const p = progressAt(video, f);
  // camera: slow push + payoff punch × opening move, capped per layout so the scene never crowds the text or the overlays
  const punch = f >= b.payoffStart ? spring({ frame: f - b.payoffStart, fps, config: { damping: 9, stiffness: 160 } }) * 0.02 : 0;
  const intro = introMove(video.intro, f);
  const zoom = Math.min(L.cam.maxZoom, (1 + 0.012 * p + punch) * intro.s);
  const blur = blurFor(f, b.endStart);
  const lines = video.punchline ?? ["KEEP GOING.", "IT COMPOUNDS."];
  // the hook caption is fully on screen on frame 0 (zero-delay hook); later captions spring in as their line starts
  const caps = video.scenes.slice(0, b.last).map((s, i) => ({ text: s.caption ?? "", at: i === 0 ? 0 : b.starts[i] + 2, until: b.starts[i + 1] - 2, instant: i === 0 }));
  // work SFX (only until the payoff)
  const m = metaphorFor(video);
  const work: { name: string; at: number }[] = [];
  if (T === "day-1-to-100") work.push(...dayWorkFrames(video, m, b.payoffStart));
  else if (T === "side-by-side-stack") stackWorkFrames(video, m).forEach((t) => work.push({ name: "tap", at: t }));
  else if (T === "timeline-evolution") rowRevealFrames(video).slice(1).forEach((t) => work.push({ name: "air-whoosh", at: t - 4 }));
  else if (T === "dark-psych-breakdown") {
    if (m === "tension-line" && tacticFor(video) === "pressure") for (let k = 0; k * 15 < b.payoffStart; k++) work.push({ name: "tick", at: k * 15 });
    if (m === "puppet-strings") work.push({ name: "air-whoosh", at: counterFrame(video) - 5 });
    work.push({ name: "soft-pop", at: counterFrame(video) });
  }
  const Scene = T === "day-1-to-100" ? DayOneToHundredScene : T === "side-by-side-stack" ? SideBySideStackScene : T === "timeline-evolution" ? TimelineEvolutionScene : DarkPsychScene;
  const musicDelay = Math.max(0, b.payoffStart - MUSIC_CUT);
  const softBlur = blur ? `blur(${blur}px)` : undefined;
  return (
    <SafeDebug.Provider value={!!video.debug_safe}>
    <PaletteCtx.Provider value={PALETTES[video.palette ?? "warm-amber"] ?? PALETTES["warm-amber"]}>
      <AbsoluteFill style={{ backgroundColor: BLACK }}>
        {/* scene: clipped to the safe window (y 190–1560), camera moves inside it */}
        <AbsoluteFill style={{ clipPath: video.debug_safe ? undefined : `inset(${SAFE.top}px 0px ${1920 - SAFE.bottom}px 0px)`, filter: softBlur }}>
          <AbsoluteFill style={{ transformOrigin: `540px ${L.cam.cy}px`, transform: `translate(${intro.x}px, ${intro.y}px) scale(${zoom})` }}>
            <Scene video={video} />
          </AbsoluteFill>
        </AbsoluteFill>
        {/* text: fixed positions inside the safe window, never moved by the camera */}
        <AbsoluteFill style={{ filter: softBlur }}>
          {split ? (
            <>
              {caps.map((c, i) => <BigText key={i} lines={[c.text]} at={c.at} until={c.until} instant={c.instant} wrap anchor="bottom" top={SPLIT.captionBottom} size={CAPTION.split.size} minSize={CAPTION.split.min} />)}
              {f < b.payoffStart && <Tracked text={video.top_label ?? "DOER"} top={SPLIT.topLabel} size={38} tracking={0.32} opacity={0.92} />}
            </>
          ) : (
            <>
              <Header title={video.title ?? "SAME GOAL"} video={video} payoffAt={b.payoffStart} />
              {caps.map((c, i) => <BigText key={i} lines={[c.text]} at={c.at} until={c.until} instant={c.instant} wrap top={HEAD.caption} size={CAPTION.header.size} minSize={CAPTION.header.min} />)}
            </>
          )}
          <BigText lines={lines} at={b.payoffStart} until={b.endStart + 2} top={L.payoff.top} size={L.payoff.size} />
        </AbsoluteFill>
        <EndCard from={b.endStart} text={video.end_card || BRAND} />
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
    </PaletteCtx.Provider>
    </SafeDebug.Provider>
  );
};
