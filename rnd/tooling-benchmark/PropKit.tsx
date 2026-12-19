import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, Sequence, useCurrentFrame } from "remotion";
import { Vector3 as V } from "three";
import { NightActor } from "./stickman/NightActor";
import { solve, type Pose } from "./stickman/rig";
import { runningStride } from "./stickman/stride";
import { LaneMarks, StartingBlocks, TRACK, WetTrack } from "./props/WetTrack";
import { BRICK, BrickWall, ThrownBlock, wallTop } from "./props/BrickWall";
import { RoundShield } from "./props/Shield";
import { MorphKeyword, MorphTag, TintAura } from "./props/LabelMorph";
import { smooth, thrown, tossLaunch, wallPlan } from "./props/physics";
import { sans } from "../../src/fonts";

// Dec 19 tooling prep (Morning Sync item d): a 12 s review reel of the four reusable props, 3 s each, on the production
// canvas (1080×1920, 60 fps, orthographic 193 px/m camera, #113 NightActor wardrobe). R&D only: no slot pin, no bake,
// no production import. (a) wet night track + lane marks + starting blocks, (b) row-by-row brick wall with snap dust
// and a bounced distraction block, (c) round shield + handheld block toss, (d) DISCIPLINE → OBSESSION label morph.

const FPS = 60;
const SEC = 3 * FPS;
const ZOOM = 193;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
function lerpPose(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const L = (x: V, y: V) => x.clone().lerp(y, k);
  const side = (x: Pose["left"], y: Pose["left"]) => ({
    hand: L(x.hand, y.hand), ankle: L(x.ankle, y.ankle),
    elbowPole: L(x.elbowPole ?? new V(0.45, -0.5, -1), y.elbowPole ?? new V(0.45, -0.5, -1)),
    kneePole: L(x.kneePole ?? new V(0.18, 0, 1), y.kneePole ?? new V(0.18, 0, 1)),
    footYaw: mix(x.footYaw ?? 0, y.footYaw ?? 0, k), footPitch: mix(x.footPitch ?? 0, y.footPitch ?? 0, k),
  });
  return {
    hip: L(a.hip, b.hip), lean: mix(a.lean, b.lean, k), left: side(a.left, b.left), right: side(a.right, b.right),
    headYaw: mix(a.headYaw ?? 0, b.headYaw ?? 0, k), headPitch: mix(a.headPitch ?? 0, b.headPitch ?? 0, k),
    blink: mix(a.blink ?? 0, b.blink ?? 0, k), browAngle: mix(a.browAngle ?? 0.2, b.browAngle ?? 0.2, k),
  };
}
const blinkAt = (t: number, seed: number) => Math.pow(Math.max(0, Math.sin(t * 2.3 + seed)), 120);
function stand(t: number, hands: [V, V], o: Partial<Pose> = {}): Pose {
  return {
    hip: new V(0, 0.88 + 0.01 * Math.sin(t * 2.4), 0), lean: 0.06,
    left: { ankle: new V(0.17, 0.063, 0.05), hand: hands[0] }, right: { ankle: new V(-0.17, 0.063, -0.05), hand: hands[1] },
    headPitch: 0.05, blink: blinkAt(t, 2), ...o,
  };
}

// Sprinter "set" position in the blocks: hands on the line, hips up, front foot on the front pedal, rear knee bent.
function setPose(t: number, lift: number): Pose {
  const breathe = 0.006 * Math.sin(t * 3);
  return {
    hip: new V(0, mix(0.5, 0.6, lift) + breathe, mix(-0.24, -0.2, lift)), lean: mix(1.15, 1.22, lift),
    left: { hand: new V(0.16, 0.03, 0.3), ankle: new V(0.085, 0.1, -0.1), kneePole: new V(0, -0.2, 1), elbowPole: new V(0.3, 0, -1), footPitch: 0.7 },
    right: { hand: new V(-0.16, 0.03, 0.3), ankle: new V(-0.085, 0.09, -0.47), kneePole: new V(0, -0.6, 1), elbowPole: new V(-0.3, 0, -1), footPitch: 0.6 },
    headPitch: 0.55, blink: blinkAt(t, 1), browAngle: 0.35,
  };
}

const Backdrop: React.FC<{ tint?: string }> = ({ tint = "#0b1426" }) => (
  <AbsoluteFill style={{ background: `linear-gradient(#02040a, ${tint} 40%, #05070d 70%)` }}>
    {Array.from({ length: 9 }, (_, i) => (
      <div key={i} style={{
        position: "absolute", top: 470 + (i % 2) * 6, left: 70 + i * 118, width: 14, height: 14, borderRadius: 7,
        background: "#f6fbff", boxShadow: "0 0 28px 12px #cfe6ff88",
      }} />
    ))}
  </AbsoluteFill>
);

const Caption: React.FC<{ title: string; sub: string }> = ({ title, sub }) => (
  <div style={{ position: "absolute", top: 1330, left: 100, right: 200, fontFamily: sans, color: "#f4f4f6" }}>
    <div style={{ fontWeight: 900, fontSize: 44, letterSpacing: 2 }}>{title}</div>
    <div style={{ fontWeight: 500, fontSize: 28, opacity: 0.85, marginTop: 8 }}>{sub}</div>
  </div>
);

// ---------- (a) track: wet reflection, lanes, blocks, launch ----------
const GO = 1.25;
const START_X = 0.0;
const laneZ = (i: number) => (-TRACK.lanes * TRACK.lane) / 2 + (i + 0.5) * TRACK.lane;
function sprinter(t: number, seed: number, late = 0) {
  const s = Math.max(0, t - GO - late);
  // cadence ramps up from the blocks (0 → 1.1 cycles/s over 0.9 s), integrated so travel is continuous
  const ramp = 0.9;
  const cycles = s < ramp ? 1.1 * s * s / (2 * ramp) : 1.1 * (ramp / 2 + (s - ramp));
  const run = runningStride(cycles - 0.25, { lead: 1 });
  const k = smooth(s / 0.28);
  const pose = lerpPose(setPose(t + seed, smooth((t - GO + 0.6) / 0.5)), run.pose, k);
  const travel = cycles * 2 * 0.55; // a slow-motion launch: the ground covered per stride is shortened for the reel
  return { pose, x: START_X - 0.3 + travel, kick: s > 0 ? Math.min(1, s / 0.35) : 0 };
}
function TrackScene() {
  const t = useCurrentFrame() / FPS;
  const hero = sprinter(t, 0);
  const foil = sprinter(t, 1.3, 0.12);
  const follow = Math.max(0, hero.x - 0.2);
  return <AbsoluteFill>
    <Backdrop />
    <ThreeCanvas orthographic width={1080} height={1920} camera={{ position: [0, 0, 14], zoom: ZOOM }} gl={{ antialias: true, alpha: true }}>
      <hemisphereLight args={["#cfe2ff", "#10131c", 0.9]} />
      <directionalLight position={[-3, 6, 4]} intensity={2.2} color="#f2f7ff" />
      <directionalLight position={[4, 3, -3]} intensity={0.9} color="#9fc8ff" />
      <group scale={1.75} position={[-0.2, -0.9, 0]}>
        <group rotation-x={0.42} rotation-y={-0.4}>
          <group position-x={-follow}>
            <WetTrack x={4} />
            <LaneMarks startX={START_X} />
            <StartingBlocks x={START_X - 0.2} z={laneZ(2)} kick={hero.kick} />
            <StartingBlocks x={START_X - 0.2} z={laneZ(1)} accent="#ff5a6e" kick={foil.kick} />
            <group position={[hero.x, 0, laneZ(2)]} rotation-y={Math.PI / 2}>
              <NightActor pose={hero.pose} role="hero" seconds={t} look="contrast" clothing hands="fist" />
            </group>
            <group position={[foil.x, 0, laneZ(1)]} rotation-y={Math.PI / 2}>
              <NightActor pose={foil.pose} role="rival" seconds={t} look="contrast" clothing hands="fist" />
            </group>
          </group>
        </group>
      </group>
    </ThreeCanvas>
    <Caption title="(a) WET TRACK + BLOCKS" sub="mirror reflections, lane lines + numbers, blocks shudder on the launch" />
  </AbsoluteFill>;
}

// ---------- (b) brick wall builder + bounce-off ----------
const WALL_X = -0.45;
const PLAN = wallPlan(5, 5, BRICK, 0.1, 0.042, 0.08);
const WALL_FACE = WALL_X + Math.max(...PLAN.map((s) => s.x + s.w / 2));
const TILT = 0.14;
const F = -1.1;
function throwerPose(t: number, release: number): Pose {
  // right hand cocks back and up, then whips forward through the release point
  const k = smooth((t - (release - 0.35)) / 0.35);
  const back = new V(-0.22, 1.42, -0.28), fwd = new V(-0.2, 1.28, 0.3);
  const follow = smooth((t - release) / 0.25);
  const hand = back.clone().lerp(fwd, k).lerp(new V(-0.12, 1.0, 0.38), follow);
  return stand(t, [new V(0.24, 0.98, 0.12), hand], { lean: 0.08 + 0.12 * k - 0.05 * follow, headPitch: 0.1 });
}
// actor yawed -π/2 (facing −X): local (x, y, z) → world (ax − z, y, az + x)
const toWorldNeg = (ax: number, az: number, p: V) => new V(ax - p.z, p.y, az + p.x);
const FOIL_X = 1.15, FOIL_Z = 0.2;
const TOSSES = [1.75, 2.35];
function WallScene() {
  const t = useCurrentFrame() / FPS;
  const releaseNow = TOSSES.find((r) => t < r + 0.6) ?? TOSSES[TOSSES.length - 1];
  const foilPose = throwerPose(t, releaseNow);
  const heroPose = stand(t, [new V(0.2, 0.95, 0.14), new V(-0.2, 0.95, 0.14)], { headPitch: -0.02, browAngle: 0.1 });
  return <AbsoluteFill>
    <Backdrop tint="#14203a" />
    <ThreeCanvas orthographic width={1080} height={1920} camera={{ position: [0, 0, 14], zoom: ZOOM }} gl={{ antialias: true, alpha: true }}>
      <hemisphereLight args={["#e6edff", "#3a332c", 1.3]} />
      <directionalLight position={[-3, 6, 6]} intensity={2.2} color="#fff1dc" />
      <directionalLight position={[3, 2, -4]} intensity={0.8} color="#9fc8ff" />
      <group scale={1.45} position={[0.05, 0.2, 0]}>
        <group rotation-x={TILT}>
          <group position-y={F}>
            <mesh position={[0, -0.3, 0]}><boxGeometry args={[6, 0.6, 2.4]} /><meshStandardMaterial color="#3b3a3f" roughness={0.95} /></mesh>
            <BrickWall plan={PLAN} t={t} x={WALL_X} labels={[{ row: 0, text: "SLEEP" }, { row: 2, text: "FOCUS" }, { row: 4, text: "DEEP WORK" }]} />
            <group position={[-1.05, 0, -0.3]} rotation-y={0.9}>
              <NightActor pose={heroPose} role="hero" seconds={t} look="contrast" clothing />
            </group>
            <group position={[FOIL_X, 0, FOIL_Z]} rotation-y={-Math.PI / 2}>
              <NightActor pose={foilPose} role="rival" seconds={t} look="contrast" clothing hands="fist" />
            </group>
            {TOSSES.map((release, i) => {
              const handAt = (time: number) => toWorldNeg(FOIL_X, FOIL_Z, solve(throwerPose(time, release)).sides[1].arm.end);
              const h = handAt(release);
              const th = tossLaunch(release, { x: h.x, y: h.y }, { x: WALL_FACE + 0.05, y: 0.3 + i * 0.25 }, 0.32);
              const held = t < release ? handAt(t) : undefined;
              const show = t > release - 0.7 || i === 0;
              return show ? <ThrownBlock key={i} t={t} th={th} floor={0} barrier={{ x: WALL_FACE, top: wallTop(5), side: 1 }}
                held={held && { x: held.x, y: held.y }} z={0.12 - i * 0.12} label={i ? "PHONE" : "SCROLL"} /> : null;
            })}
          </group>
        </group>
      </group>
    </ThreeCanvas>
    <Caption title="(b) BRICK WALL BUILDER" sub="row-by-row drop-in, snap dust, labelled rows; tossed blocks bounce off and stay" />
  </AbsoluteFill>;
}

// ---------- (c) round shield + handheld toss ----------
const HERO_X = -0.75;
// actor yawed +π/2 (facing +X): local (x, y, z) → world (ax + z, y, az − x)
function guardPose(t: number, brace: number): Pose {
  return stand(t, [new V(0.22, 0.9, 0.08), new V(-0.12, 1.22 - 0.04 * brace, 0.36 - 0.05 * brace)], {
    lean: 0.1 + 0.05 * brace, hip: new V(0, 0.84 - 0.03 * brace, 0),
    left: { ankle: new V(0.17, 0.063, 0.18), hand: new V(0.22, 0.9, 0.08) },
    right: { ankle: new V(-0.17, 0.063, -0.2), hand: new V(-0.12, 1.22 - 0.04 * brace, 0.36 - 0.05 * brace), elbowPole: new V(-0.5, -0.6, 0.2) },
    headPitch: 0.02, browAngle: 0.05,
  });
}
const SHIELD_TOSSES = [0.7, 1.75];
const SH_FOIL = 1.0;
function ShieldScene() {
  const t = useCurrentFrame() / FPS;
  const r0 = SHIELD_TOSSES.find((r) => t < r + 0.6) ?? SHIELD_TOSSES[1];
  const foilPose = throwerPose(t, r0);
  // shield geometry is computed from the un-braced pose so the barrier is fixed; the brace is a small visual dip
  const still = solve(guardPose(t, 0)).sides[1].arm;
  const centreLocal = still.joint.clone().lerp(still.end, 0.62).add(new V(0, 0, 0.045));
  const face = HERO_X + centreLocal.z + 0.02;
  const hits = SHIELD_TOSSES.map((release) => {
    const h = toWorldNeg(SH_FOIL, 0.15, solve(throwerPose(release, release)).sides[1].arm.end);
    const th = tossLaunch(release, { x: h.x, y: h.y }, { x: face + 0.06, y: centreLocal.y + (release > 1 ? 0.05 : -0.04) }, 0.3);
    return { release, th, s: thrown(t, th, 0, { x: face, top: centreLocal.y + 0.21, bottom: centreLocal.y - 0.21, side: 1 }) };
  });
  const flash = Math.max(0, ...hits.map(({ s }) => (s.hit > 0 ? Math.exp(-(t - s.hit) * 9) : 0)));
  const pose = guardPose(t, flash);
  const arm = solve(pose).sides[1].arm;
  return <AbsoluteFill>
    <Backdrop tint="#1a1530" />
    <ThreeCanvas orthographic width={1080} height={1920} camera={{ position: [0, 0, 14], zoom: ZOOM }} gl={{ antialias: true, alpha: true }}>
      <hemisphereLight args={["#e6edff", "#2c2a33", 1.3]} />
      <directionalLight position={[-3, 6, 6]} intensity={2.2} color="#fff1dc" />
      <directionalLight position={[3, 2, -4]} intensity={0.8} color="#9fc8ff" />
      <group scale={1.9} position={[0.12, 0.45, 0]}>
        <group rotation-x={TILT}>
          <group position-y={F}>
            <mesh position={[0, -0.3, 0]}><boxGeometry args={[6, 0.6, 2.4]} /><meshStandardMaterial color="#2f2e35" roughness={0.95} /></mesh>
            <group position={[HERO_X, 0, 0]} rotation-y={Math.PI / 2}>
              <NightActor pose={pose} role="hero" seconds={t} look="contrast" clothing />
              <RoundShield hand={arm.end} elbow={arm.joint} out={new V(-0.75, 0, 1)} flash={flash} />
            </group>
            <group position={[SH_FOIL, 0, 0.15]} rotation-y={-Math.PI / 2}>
              <NightActor pose={foilPose} role="rival" seconds={t} look="contrast" clothing hands="fist" />
            </group>
            {hits.map(({ release, th }, i) => {
              const held = t < release ? toWorldNeg(SH_FOIL, 0.15, solve(throwerPose(t, release)).sides[1].arm.end) : undefined;
              return (t > release - 0.7 || i === 0) ? <ThrownBlock key={i} t={t} th={th} floor={0}
                barrier={{ x: face, top: centreLocal.y + 0.21, bottom: centreLocal.y - 0.21, side: 1 }}
                held={held && { x: held.x, y: held.y }} z={0.05} label={i ? "DOUBT" : "FEAR"} color="#7b8394" /> : null;
            })}
          </group>
        </group>
      </group>
    </ThreeCanvas>
    <Caption title="(c) ROUND SHIELD + BLOCK TOSS" sub="shield rides the forearm; the block leaves the hand with no pop, rim flashes on impact" />
  </AbsoluteFill>;
}

// ---------- (d) label morph ----------
const MORPH_AT = 1.2;
function MorphScene() {
  const t = useCurrentFrame() / FPS;
  const k = smooth((t - MORPH_AT + 0.2) / 0.5);
  const pose = stand(t, [new V(0.26, 0.86 + 0.04 * k, 0.06), new V(-0.26, 0.86 + 0.04 * k, 0.06)], {
    lean: 0.06 + 0.1 * k, headPitch: 0.05 + 0.2 * k, browAngle: 0.2 + 0.35 * k,
  });
  const scale = 2.3, yOff = 0.1;
  // head (≈ 1.62 m) → screen px, under the same scale / tilt as the scene group
  const headY = 960 - ZOOM * (scale * ((F + 1.95) * Math.cos(TILT)) + yOff);
  return <AbsoluteFill>
    <Backdrop tint={k > 0.5 ? "#2a0a12" : "#0b1426"} />
    <ThreeCanvas orthographic width={1080} height={1920} camera={{ position: [0, 0, 14], zoom: ZOOM }} gl={{ antialias: true, alpha: true }}>
      <hemisphereLight args={["#e6edff", "#1c1a22", 1.1]} />
      <directionalLight position={[-3, 6, 6]} intensity={2.0} color="#fff6ea" />
      <group scale={scale} position={[0, yOff, 0]}>
        <group rotation-x={TILT}>
          <group position-y={F}>
            <WetTrack x={0} />
            <LaneMarks startX={-3} numbers={false} />
            <group rotation-y={0.35}>
              <TintAura t={t} at={MORPH_AT} />
              <NightActor pose={pose} role="hero" seconds={t} look="contrast" clothing hands={k > 0.5 ? "fist" : "open"} />
            </group>
          </group>
        </group>
      </group>
    </ThreeCanvas>
    <MorphKeyword from="DISCIPLINE" to="OBSESSION" at={MORPH_AT} t={t} />
    <MorphTag from="DISCIPLINE" to="OBSESSION" at={MORPH_AT} t={t} x={540} y={headY} />
    <Caption title="(d) LABEL MORPH + TINT" sub="pill, head tag and actor aura fade white → crimson on one ease" />
  </AbsoluteFill>;
}

export const PropKit: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Sequence durationInFrames={SEC}><TrackScene /></Sequence>
    <Sequence from={SEC} durationInFrames={SEC}><WallScene /></Sequence>
    <Sequence from={2 * SEC} durationInFrames={SEC}><ShieldScene /></Sequence>
    <Sequence from={3 * SEC} durationInFrames={SEC}><MorphScene /></Sequence>
  </AbsoluteFill>
);

registerRoot(() => <Composition id="PropKit" component={PropKit} width={1080} height={1920} fps={FPS} durationInFrames={4 * SEC} />);
