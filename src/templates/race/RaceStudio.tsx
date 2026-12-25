import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { VideoSpec } from "../../types";
import { PALETTES } from "../../types";
import { CamContext, Callout, EndPrompt, Grain, Header, JumpCard, Scoreboard, Stamp, WeatherLayer, popAgeOf, shakeAt } from "./fx";
import { STAGE_MID, TICK, cameraAt, camStyle, clamp, fr, impactsOf, raceOf, type RaceLayout } from "./spec";
import { HUD, ZONE } from "./zones";
import type { LayoutKit } from "./kit";
import { barbell } from "./Barbell";
import { pullup } from "./Pullup";
import { rope } from "./Rope";
import { mountain } from "./Mountain";
import { escape } from "./Escape";
import { leverage } from "./Leverage";
import { mine } from "./Mine";
import { haters } from "./Haters";
import { gates } from "./Gates";
import { puck } from "./Puck";
import { stone } from "./Stone";
import { stairs } from "./Stairs";
import { results } from "./Results";
import { shredder } from "./Shredder";
import { snakePit } from "./SnakePit";
import { trustBoulder } from "./TrustBoulder";
import { lifeBoulder } from "./LifeBoulder";
import { crushingRoom } from "./CrushingRoom";
import { oneBar } from "./OneBar";
import { cave } from "./Cave";
import { fire } from "./Fire";
import { studyHaters } from "./Study";
import { iceBath } from "./IceBath";
import { fakeFriend } from "./FakeFriend";
import { comfortClimb } from "./ComfortClimb";
import { undergroundEscape } from "./UndergroundEscape";
import { frictionRule } from "./FrictionRule";
import { deepFoundation } from "./DeepFoundation";
import { tinyCrack } from "./TinyCrack";
import { biosphere } from "./Biosphere";
import { zeigarnik } from "./Zeigarnik";
import { parkinson } from "./Parkinson";
import { officeTwoCoins } from "./OfficeTwoCoins";
import { darkLamp } from "./DarkLamp";
import { heavyReps } from "./HeavyReps";
import { workSmart } from "./WorkSmart";
import { pushup500 } from "./Pushup500";
import { axeSharpening } from "./AxeSharpening";

import { escalatorStairs } from "./EscalatorStairs";

import { liftTheGate } from "./LiftTheGate";
import { dropRope } from "./DropRope";
import { whoClapped } from "./WhoClapped";

export const KITS: Record<RaceLayout, LayoutKit> = {
  "barbell-elimination": barbell,
  "pullup-bar-endurance": pullup,
  "rope-climb-race": rope,
  "mountain-climb-race": mountain,
  "escape-chase": escape,
  "smart-vs-hard": leverage,
  "the-mine": mine,
  "build-with-haters": haters,
  "timing-gates": gates,
  "puck-target": puck,
  "stone-roll": stone,
  "stair-climb": stairs,
  "street-montage": results,
  "shredder-lanes": shredder,
  "snake-pit": snakePit,
  "trust-boulder": trustBoulder,
  "life-boulder": lifeBoulder,
  "crushing-room": crushingRoom,
  "one-bar": oneBar,
  "cave": cave,
  "fire": fire,
  "study-haters": studyHaters,
  "ice-bath": iceBath,
  "fake-friend": fakeFriend,
  "comfort-climb": comfortClimb,
  "pushup-500": pushup500,
  "work-smart": workSmart,
  "axe-sharpening": axeSharpening,
  "escalator-vs-stairs": escalatorStairs,
  "cg-drop-the-rope": dropRope,
  "cg-who-clapped-when-you-fell": whoClapped,
  "lift-the-gate": liftTheGate,
  "underground-escape": undergroundEscape,
  "cg-20-second-rule": frictionRule,
  "cg-deep-foundation": deepFoundation,
  "cg-the-tiny-crack": tinyCrack,
  "cg-biosphere-stress-wood": biosphere,
  "cg-zeigarnik-start": zeigarnik,
  "cg-parkinsons-timer": parkinson,
  "cg-office-two-coins": officeTwoCoins,
  "cg-nobody-checks-claude": darkLamp,
  "cg-phone-only-rings-claude": darkLamp,
  "cg-parents-fighting-claude": darkLamp,
  "cg-always-sorry-first-claude": darkLamp,
  "cg-first-year-without-him-claude": darkLamp,
  "cg-talking-to-future-self-claude": darkLamp,
  "cg-losing-someone-claude": darkLamp,
  "cg-one-page-by-eight-claude": darkLamp,
  "cg-early-to-the-gate-claude": darkLamp,
  "cg-choosing-carefully-claude": darkLamp,
  "cg-not-a-runner-claude": darkLamp,
  "cg-simple-until-the-hotel-claude": darkLamp,
  "cg-none-of-my-business-claude": darkLamp,
  "cg-one-clear-sentence-claude": darkLamp,
  "cg-four-hours-left-claude": darkLamp,
  "cg-six-times-claude": darkLamp,
  "cg-long-story-short-claude": darkLamp,
  "cg-hour-away-claude": darkLamp,
  "cg-empty-page-claude": darkLamp,
  "cg-moon-light-claude": darkLamp,
  "cg-never-left-claude": darkLamp,
  "cg-pretend-you-hate-me-claude": darkLamp,
  "cg-same-river-claude": darkLamp,
  "cg-stopped-asking-help-claude": darkLamp,
  "cg-heavy-reps": heavyReps,
};

// Sound: the per-video synth track (scripts/generate-audio-assets.py --race, exactly as long as the video) hits at 0.00 s — a
// synth stab in the track + a deep-hit SFX on frame 0, no fade-in — with SFX on every rep / climb / crash / time jump. Tight
// loop (user, 2026-12-04): the track rises into its last frame and only a 0.05 s de-click at the very end, so the cut back
// to frame 0 lands on the opening hit.
const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const CLAMP_X = CLAMP;
export const MUSIC = 0.8, END_FADE_S = 0.05, MUSIC_FADE_IN = 0;
// ElevenLabs music rotation (user, 2026-12-04): a cached studio track (public/audio/race-track-N.mp3, normalized to -10 LUFS ≈ the
// synth's -9.3 LUFS when it was generated) plays from 0.00 s at MUSIC_TRACK, is cut to the video's length and fades out smoothly over the last 0.5 s.
// It has no baked-in time-jump gaps, so the volume drops it for 0.3 s before every DAYS LATER card (JUMP_GAP_S) and it slams
// back on the card's bass drop. The procedural fallback gets the same curve (its gaps are already in the audio).
export const MUSIC_TRACK = 0.75, MUSIC_FADE_S = 0.5, JUMP_GAP_S = 0.3;
export const musicFade = (frame: number, total: number, fps: number) =>
  interpolate(frame, [total - 1 - MUSIC_FADE_S * fps, total - 1], [1, 0], { ...CLAMP_X, easing: Easing.inOut(Easing.sin) });
export const jumpGate = (frame: number, jumps: number[], fps: number) => {
  for (const j of jumps) {
    const at = Math.round((j * fps) / TICK), gap = Math.round(JUMP_GAP_S * fps);
    if (frame >= at - gap && frame < at) return 0;
  }
  return 1;
};
// Spoken voiceover (owner, Dec 10 2026; an optional per-line `gain` lifts a quieter narrator, Dec 11): the music ducks to DUCK (≈ -10.5 dB) under every line — down over DUCK_ATTACK_S before the
// first word, back up over DUCK_RELEASE_S after the last — so the narration stays clear on a phone speaker; SFX are not ducked.
export const DUCK = 0.3, DUCK_ATTACK_S = 0.15, DUCK_RELEASE_S = 0.4, VO_VOLUME = 1;
// Codex QA of PR #58 (8e88520): the raw voiced mix summed past 0 dBFS (clipped) on the opening hit; a voiced video mixes every
// layer 6 dB lower (VO_HEADROOM) and the -14 LUFS master brings the level back, so no decoded peak clips. Unvoiced videos: 1
export const VO_HEADROOM = 0.5;
export const mixGain = (r: { voiceover?: unknown[] }) => (r.voiceover?.length ? VO_HEADROOM : 1);
export const duckGain = (frame: number, lines: { at: number; dur: number }[], fps: number, duck = DUCK) => {
  let g = 1;
  for (const l of lines) {
    const a = l.at * fps, b = (l.at + l.dur) * fps;
    g = Math.min(g, interpolate(frame, [a - DUCK_ATTACK_S * fps, a, b, b + DUCK_RELEASE_S * fps], [1, duck, duck, 1], { ...CLAMP_X, easing: Easing.inOut(Easing.sin) }));
  }
  return g;
};
// CoachFlow Official.mp3 (owner, Dec 22 2026, 6:23 / 6:25 PM PKT; race.music.official): the locked shared bed sits under the
// Kokoro dialogue — about -13 dB below the speech in the pauses (clearly audible) and -20 dB under every spoken line. The
// score file (public/audio/score-<id>.mp3) is the official track looped to the video's length with its own fades
// (scripts/official-score.py); the speech is the clips at gain 3.0 ≈ -12.8 LUFS, the track -18 LUFS at unity, so the pause
// level is 0.75 · 0.54 ≈ -7.8 dB and the duck 0.45 ≈ -7 dB more.
export const OFFICIAL = { level: 0.54, duck: 0.45 };
export const musicVolume = (r: { music?: { track?: string; official?: boolean }; events?: { at: number }[]; voiceover?: { at: number; dur: number }[] }, frame: number, total: number, fps: number) =>
  (r.music?.track ? MUSIC_TRACK : MUSIC) * (r.music?.official ? OFFICIAL.level : 1) * jumpGate(frame, (r.events ?? []).map((e) => fr(e.at)), fps) * musicFade(frame, total, fps) * (r.music?.official ? duckGain(frame, r.voiceover ?? [], fps, OFFICIAL.duck) : duckGain(frame, r.voiceover ?? [], fps));
export const OPEN_HIT = { name: "deep-hit", at: 0, volume: 0.9 } as const;
// race.open_hit (Dec 11): a pin may lower the frame-0 hit when its music already opens hot, so the decoded true peak of the
// master stays ≤ -1.5 dBTP (Results Come From Discipline: the hit + track 7 at sample 0 measured -1.0 dBTP at 0.9)
// Reference-matched runtimes (owner rule, Dec 10 2026: a reference-led video runs within ±2–3 s of its reference, e.g. ~36.9 s):
// the cached ElevenLabs tracks are 30 s, so a longer video plays the same track again from its start, cross-faded over
// TRACK_XFADE_S, until the end (no silence, no extra generation). A video up to 30 s gets exactly one pass, as before.
// The tracks' own tails differ (some fade or go silent before 30 s), so a long fixture names race.music.loop_s = where its
// track's music ends (measured), and the cross-fade sits before that point.
export const TRACK_S = 30, TRACK_XFADE_S = 1;
export const musicSegments = (total: number, fps: number, trackS = TRACK_S, xfade = TRACK_XFADE_S) => {
  const len = Math.round(trackS * fps), step = len - Math.round(xfade * fps), out: { from: number; dur: number }[] = [];
  // guard (Codex re-QA, Dec 10): at most two passes ever overlap, so each step must be at least the cross-fade; a shorter
  // (or NaN) loop plays one pass instead of stacking clips
  if (total <= len || !(step >= Math.round(xfade * fps))) return [{ from: 0, dur: total }];
  for (let from = 0; from < total; from += step) out.push({ from, dur: Math.min(len, total - from) });
  return out;
};
// the cross-fade gain of segment k at its own frame t: the next pass fades in while this one fades out (equal power)
export const segmentGain = (k: number, n: number, t: number, dur: number, fps: number, xfade = TRACK_XFADE_S) => {
  const x = Math.round(xfade * fps);
  const inG = k === 0 ? 1 : Math.sin((Math.PI / 2) * Math.min(1, t / x));
  const outG = k === n - 1 ? 1 : Math.cos((Math.PI / 2) * Math.max(0, Math.min(1, (t - (dur - x)) / x)));
  return inG * outG;
};

const P2 = (v: number) => v.toFixed(3);
// volume over the final 0.5 s, in video frames (60 fps race videos → the last 30 frames)
export const endFade = (frame: number, total: number, fps: number) =>
  interpolate(frame, [total - 1 - END_FADE_S * fps, total - 1], [1, 0], { ...CLAMP, easing: Easing.inOut(Easing.sin) });
export const musicFile = (video: VideoSpec) => video.audio ?? video.race?.music?.track ?? `race/${video.id}.mp3`;
// one rule for which file plays and whether it loops (Codex re-QA, Dec 10; mirrors race_studio.music_loop_failures and
// generate-audio-assets.py normalize_music): `audio` wins, else race.music.track; only a cached race-track-N.mp3 loops —
// the per-video procedural synth is already exactly as long as the video
// + the heavy super-slowed phonk pool phonk-heavy-N.mp3 (owner via Gemini, Dec 11 10:19 / 11:18 PM PKT; 50 s ElevenLabs tracks)
export const CACHED_TRACK = /^(?:race-track|phonk-heavy)-\d+\.mp3$/;
export const musicPlan = (video: VideoSpec, total: number, fps: number) => {
  const file = musicFile(video);
  return { file, segments: CACHED_TRACK.test(file) ? musicSegments(total, fps, video.race?.music?.loop_s ?? TRACK_S) : [{ from: 0, dur: total }] };
};

// cached ElevenLabs SFX (only when the generator found them): an impact layered on every shake frame (each fail / landing /
// time jump), a whoosh into every attention push-in and every fail close-up
// ElevenLabs twins (2026-12-08): a synth SFX listed in sfx_pack.swap plays as public/sfx/eleven-<name>.mp3
export const sfxFile = (name: string, swap?: string[]) => (swap?.includes(name) ? `eleven-${name}` : name);

export const packSfx = (r: { sfx_pack?: { impact?: string; whoosh?: string; swap?: string[] }; resets?: { at: number }[]; racers: { out?: number }[] }, impacts: number[]) => {
  const p = r.sfx_pack ?? {};
  return [
    ...(p.impact ? impacts.map((at) => ({ name: p.impact!, at, volume: 0.55 })) : []),
    ...(p.whoosh ? [...(r.resets ?? []).map((s) => fr(s.at) - 9), ...r.racers.filter((x) => x.out !== undefined).map((x) => fr(x.out!) - 9)]
      .filter((at) => at > 0).map((at) => ({ name: p.whoosh!, at, volume: 0.4 })) : []),
  ];
};

// an SFX cue authored in race ticks (1/30 s), placed on the video frame it lands on
const Sfx: React.FC<{ name: string; at: number; volume: number; total: number; fps: number }> = ({ name, at, volume, total, fps }) => {
  const from = Math.round((at * fps) / TICK);
  return from >= 0 && from < total ? (
    <Sequence from={from} layout="none" durationInFrames={Math.round(3.4 * fps)}>
      <Audio src={staticFile(`sfx/${name}.mp3`)} volume={(t) => volume * endFade(from + t, total, fps)} />
    </Sequence>
  ) : null;
};

export const HEADER_OUT = 4; // ticks
// layouts that were already one fixed 1× shot before PR #55 rendered with no HUD scrim (the NaN gradient was dropped), and
// those scenes were QA-passed / delivered that way — the 9 PM escape, timing gates, puck target, the 5 PM stone-roll pin and
// the stair climb keep exactly that look; every other layout gets its intended scrim back
export const NO_SCRIM: ReadonlySet<string> = new Set(["escape-chase", "timing-gates", "puck-target", "stone-roll", "stair-climb", "street-montage", "shredder-lanes"]);
export const RaceStudio: React.FC<{ video: VideoSpec }> = ({ video }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const plan = musicPlan(video, durationInFrames, fps);
  const f = (frame * TICK) / fps; // the race clock in ticks of 1/30 s: continuous, so 60 fps samples every motion twice as often
  const r = raceOf(video);
  const kit = KITS[r.layout];
  const tint = PALETTES[video.palette ?? "cool-cyan"] ?? PALETTES["cool-cyan"];
  // dynamic camera: zoom + pan onto every fail, the attention resets, back out wide for the winner (see cameraKeys)
  const cam = cameraAt(r, f, (i, t) => kit.pos(r, i, t), (t) => kit.wide(r, t), kit.world?.(r));
  const sh = shakeAt((kit.impacts ?? impactsOf)(r), f);
  const tx = 540 - cam.x * cam.z + sh.x, ty = STAGE_MID - cam.y * cam.z + sh.y;
  const wx = kit.weather?.(r, f);
  const promptAt = fr(r.prompt_at);
  // the bet / live line (or scoreboard) fades out over the HEADER_OUT ticks BEFORE the prompt and is gone when it pops in, so
  // the header band never shows two readable lines at once (Codex QA of PR #37 / #39, Dec 9 2026: the old winner line and the
  // new question overlapped at ~18.78 s). The prompt's own timing is unchanged
  const hide = clamp((f - (promptAt - HEADER_OUT)) / HEADER_OUT);
  const livePop = kit.milestone ? popAgeOf((t) => kit.milestone!(r, t), f) : undefined;
  // 0 in the wide shot → 1 in a full close-up; a fixed 1× layout has no zoom range, so busy is a finite 0 (Codex QA of PR #55,
  // Dec 10: (1−1)/(1−1) = NaN made rgba(…,NaN) and the browser dropped the whole scrim)
  const span = camStyle(r).close - camStyle(r).wideZ;
  const busy = span > 1e-6 ? clamp((cam.z - camStyle(r).wideZ) / span) : 0;
  const scrim = !NO_SCRIM.has(r.layout) && !kit.ownHud;
  const board = kit.ownHud ? undefined : kit.board?.(r, f); // a layout with its own HUD draws its counters itself
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* v3 (user, 2026-12-07): full-bleed 9:16 — the scene fills the whole frame (no letterbox bars); the camera moves the
          scene, never the text */}
      <AbsoluteFill>
        <CamContext.Provider value={{ ...cam, sx: sh.x, sy: sh.y }}>
          <AbsoluteFill style={{ transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.z})` }}>
            <kit.Scene race={r} />
          </AbsoluteFill>
        </CamContext.Provider>
        {wx && <WeatherLayer kind={wx.kind} k={wx.k} />}
        {/* the video's palette as a soft ambient light on the stage (rotated per video) */}
        <AbsoluteFill style={{ background: `radial-gradient(ellipse 62% 30% at 48% 44%, rgba(${tint},0.11) 0%, rgba(${tint},0) 100%)`, mixBlendMode: "screen" }} />
        {/* a soft scrim behind the HUD (y 220–360) and the Zone C captions so the text stays high-contrast over any scene; it
            fades to clear by y 430 (the action) and deepens a little with the zoom — the background still shows through */}
        {scrim && <AbsoluteFill style={{ background: `linear-gradient(to bottom, rgba(0,0,0,${P2(0.5 + 0.2 * busy)}) 0px, rgba(0,0,0,${P2(0.46 + 0.2 * busy)}) ${HUD.bottom}px, rgba(0,0,0,0) ${ZONE.B.top}px, rgba(0,0,0,0) ${ZONE.B.bottom}px, rgba(0,0,0,${P2(0.38 + 0.12 * busy)}) ${ZONE.C.top + 60}px, rgba(0,0,0,${P2(0.42 + 0.12 * busy)}) 1920px)` }} />}
      </AbsoluteFill>
      {/* HUD — Zone A: the live counter + bet, on screen at frame 0, giving way to the debate prompt at the end (no brand card) */}
      {board ? <Scoreboard bet={r.header} hub={board.hub} cells={board.cells} hide={hide} />
        : kit.ownHud ? null : <Header live={kit.live?.(r, f)} bet={r.header} hide={hide} livePop={livePop} />}
      {/* Zone C: the fail callouts and the DAYS LATER cards */}
      {r.racers.map((x, i) => { const at = x.out ?? x.slip; return at !== undefined && x.callout ? <Callout key={i} text={x.callout} at={fr(at) + 2} /> : null; })}
      {(r.events ?? []).map((e, i) => <JumpCard key={i} text={e.card} at={fr(e.at)} />)}
      {!kit.ownHud && <EndPrompt text={r.end_prompt} at={promptAt} />}
      {/* v3: the winner's 0.4 s celebration, then the 2–3 word punchline stamp over the final 0.6 s, looping straight to frame 0 */}
      {r.stamp && <Stamp text={r.stamp} at={promptAt} />}
      <Grain />
      {plan.segments.map((sg, k, all) => (
        <Sequence key={`m${k}`} from={sg.from} durationInFrames={sg.dur} layout="none">
          <Audio src={staticFile(`audio/${plan.file}`)} volume={(t) => (MUSIC_FADE_IN > 0 ? interpolate(sg.from + t, [0, MUSIC_FADE_IN], [0, 1], CLAMP) : 1) * musicVolume(r, sg.from + t, durationInFrames, fps) * segmentGain(k, all.length, t, sg.dur, fps) * mixGain(r)} />
        </Sequence>
      ))}
      {(r.voiceover ?? []).map((l, i) => (
        <Sequence key={`vo${i}`} from={Math.round(l.at * fps)} durationInFrames={Math.ceil((l.dur + 0.1) * fps)} layout="none">
          <Audio src={staticFile(`voiceovers/${l.file}`)} volume={VO_VOLUME * (l.gain ?? 1) * mixGain(r)} />
        </Sequence>
      ))}
      {[{ ...OPEN_HIT, volume: r.open_hit ?? OPEN_HIT.volume }, ...kit.sfx(r), ...packSfx(r, (kit.impacts ?? impactsOf)(r))].map((s, i) => <Sfx key={i} name={sfxFile(s.name, r.sfx_pack?.swap)} at={s.at} volume={s.volume * mixGain(r)} total={durationInFrames} fps={fps} />)}
    </AbsoluteFill>
  );
};
