import React from "react";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { AbsoluteFill, Composition, registerRoot, useCurrentFrame, useVideoConfig } from "remotion";
import { Vector3, type OrthographicCamera } from "three";
import { NightActor } from "../tooling-benchmark/stickman/NightActor";
import { Box, LightStrip } from "../tooling-benchmark/stickman/NightSet";
import { WetPavement } from "../tooling-benchmark/stickman/WetPavement";
import { TriumphLights } from "../tooling-benchmark/stickman/TriumphLights";
import { catchPhase, collapseReset, pushPhase, standingPhase } from "../tooling-benchmark/stickman/reset";
import { stairClimb, rise, run } from "../tooling-benchmark/stickman/climb";
import { nightWalk } from "../tooling-benchmark/stickman/nightMotion";
import { crestPhase, lowerPhase } from "../tooling-benchmark/stickman/triumph";
import { LEG, type Pose } from "../tooling-benchmark/stickman/rig";
import { CLAPPED_FPS, CLAPPED_SECONDS, CLIMB, COLD_CLAPS, FALL, FLASH, FLASH_END, RECOVER, SUMMIT, WARM_CLAPS } from "../../src/templates/race/whoClappedTiming";
import { clamp01, mix, ramp } from "../../src/templates/race/dropRopeTiming";

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const BASE_X = -2.62;
const TOP_Y = 7 * rise;
const LANDING_X = BASE_X - 7.03 * run;
const ASCEND = -Math.PI / 2;
const CAPS = "REMEMBER WHO CLAPPED";

type Actor = { x: number; z: number; yaw: number; pose: Pose };

function poseBetween(a: Pose, b: Pose, u: number): Pose {
  const limb = (first: Pose["left"], last: Pose["left"]) => ({
    ankle: first.ankle.clone().lerp(last.ankle, u), hand: first.hand.clone().lerp(last.hand, u),
    footYaw: mix(first.footYaw ?? 0, last.footYaw ?? 0, u), footPitch: mix(first.footPitch ?? 0, last.footPitch ?? 0, u),
    elbowPole: first.elbowPole?.clone().lerp(last.elbowPole ?? first.elbowPole, u),
    kneePole: first.kneePole?.clone().lerp(last.kneePole ?? first.kneePole, u),
  });
  return { hip: a.hip.clone().lerp(b.hip,u), lean: mix(a.lean,b.lean,u),
    left: limb(a.left,b.left), right: limb(a.right,b.right),
    headPitch: mix(a.headPitch ?? 0,b.headPitch ?? 0,u), headYaw: mix(a.headYaw ?? 0,b.headYaw ?? 0,u),
    blink: mix(a.blink ?? 0,b.blink ?? 0,u), browAngle: mix(a.browAngle ?? 0,b.browAngle ?? 0,u) };
}

function walk(progress: number, top = 0): Pose {
  const motion = nightWalk(42 * (Math.min(progress,3.42) % 4), -1).pose;
  motion.hip.y += top;
  for (const limb of [motion.left,motion.right]) { limb.ankle.y += top; limb.hand.y += top; }
  return motion;
}

function landingPose(t: number, from: number, effort: number): Pose {
  const pose = stairClimb(6, { lead: -1, effort }).pose;
  const flat = walk(0, TOP_Y);
  for (const point of [flat.hip,flat.left.ankle,flat.right.ankle,flat.left.hand,flat.right.hand]) point.z += 7.03 * run;
  return poseBetween(pose,flat,ramp(t,from,from+0.9));
}

function hero(t: number): Actor {
  const recover = t < FALL ? mix(0.219, catchPhase, t / FALL)
    : t < 0.48 ? mix(catchPhase,0.29,ramp(t,FALL,0.48))
      : t < RECOVER ? mix(0.29,pushPhase,ramp(t,14.5,RECOVER))
        : mix(pushPhase,standingPhase,ramp(t,RECOVER,25.9));
  const start = collapseReset(recover,{lead:-1,effort:0.76}).pose;
  start.headYaw = -0.22 + 0.35 * ramp(t,20,25.9);
  const kneel = ramp(t,0,FALL)*(1-ramp(t,RECOVER,23.2));
  if (kneel > 0) {
    const root = start.hip.clone().add(v(-0.061,0,0));
    const kneeHeight = 0.038;
    const kneeDepth = Math.sqrt(Math.max(0,LEG**2-(root.y-kneeHeight)**2));
    const knee = v(root.x,kneeHeight,root.z+kneeDepth);
    const ankle = knee.clone().add(v(0,0.04,-Math.sqrt(LEG**2-0.04**2)));
    const pole = knee.clone().sub(root.clone().lerp(ankle,0.5));
    start.right.ankle.lerp(ankle,kneel);
    start.right.kneePole?.lerp(pole,kneel);
    start.left.hand.y += 0.038*kneel;
    start.right.hand.y += 0.038*kneel;
  }
  if (t < 26.1) return {x:BASE_X+0.63,z:0,yaw:mix(0.17,ASCEND,ramp(t,24.7,26.1)),pose:start};
  if (t < CLIMB) {
    const stride = stairClimb(0,{lead:-1,effort:0.24}).pose;
    const moving = poseBetween(start,stride,ramp(t,26.1,CLIMB));
    return {x:mix(BASE_X+0.63,BASE_X,ramp(t,26.1,CLIMB)),z:0,yaw:ASCEND,pose:moving};
  }
  if (t < SUMMIT) return {x:BASE_X,z:0,yaw:ASCEND,pose:stairClimb(6*(t-CLIMB)/(SUMMIT-CLIMB),{lead:-1,effort:0.24}).pose};
  if (t < 35.0) return {x:BASE_X,z:0,yaw:ASCEND,pose:landingPose(t,SUMMIT,0.24)};
  const look = ramp(t,36.7,40.5) * (1-ramp(t,44.4,45.6));
  const settle = ramp(t,35.0,36.45);
  const passing = ramp(t,45.35,48.5);
  const pace = t < 36.45 ? 1.55*settle : t >= 45.35 && t < 48.5 ? 3.42*passing : 0;
  const pose = walk(pace,TOP_Y);
  pose.headYaw = -0.09 * look;
  const face = mix(ASCEND,-3.59,look);
  return {x:LANDING_X-0.42*settle-0.67*passing,z:0.64*passing,yaw:mix(face,-0.91,ramp(t,44.9,45.7)),pose};
}

function applaud(pose: Pose, time: number, beats: readonly number[], warmth: number) {
  const hit = beats.reduce((acc,at) => Math.max(acc,ramp(time,at-0.25,at)*(1-ramp(time,at,at+0.19))),0);
  for (const [limb,side] of [[pose.left,1],[pose.right,-1]] as const) {
    limb.hand = v(side * mix(0.246,0.031,hit),pose.hip.y+0.33+0.09*warmth,0.36+0.095*hit);
    limb.elbowPole = v(side*0.52,-0.2,0.09);
  }
}

function foil(t: number): Actor | null {
  if (t >= 11.2 && t < 34) return null;
  if (t < 5.75) {
    const pose = walk(0);
    pose.lean = -0.12;
    pose.headYaw = -0.22;
    applaud(pose,t,COLD_CLAPS,0);
    const dismiss = ramp(t,4.95,5.3)*(1-ramp(t,5.49,5.75));
    pose.left.hand = pose.left.hand.lerp(v(0.4,1.46,0.23),dismiss);
    return {x:0.1,z:-0.3,yaw:-0.84,pose};
  }
  if (t < 11.2) {
    const leave = ramp(t,5.75,11.2);
    return {x:0.1+2.4*leave,z:-0.3-0.8*leave,yaw:mix(-0.84,1.98,ramp(t,5.75,6.4)),pose:walk(3.42*leave)};
  }
  if (t < 38.2) {
    const stride = 6*clamp01((t-34)/4.2);
    const pose = stairClimb(stride,{lead:-1,effort:0.65}).pose;
    const clap = ramp(t,36.5,37.1);
    if (clap > 0) {
      const hands = stairClimb(stride,{lead:-1,effort:0.65}).pose;
      applaud(hands,t,WARM_CLAPS,1);
      pose.left.hand.lerp(hands.left.hand,clap);
      pose.right.hand.lerp(hands.right.hand,clap);
    }
    return {x:BASE_X,z:-0.67,yaw:ASCEND,pose};
  }
  if (t < 39.1) return {x:BASE_X,z:-0.67,yaw:ASCEND,pose:landingPose(t,38.2,0.65)};
  const topStep = ramp(t,38.2,39.65);
  const pose = walk(0,TOP_Y);
  if (t < 39.65) applaud(pose,t,WARM_CLAPS,1);
  const offer = ramp(t,39.65,40.65)*(1-ramp(t,46.9,49.3));
  pose.right.hand.lerp(v(-0.17,TOP_Y+0.98,0.58),offer);
  pose.headPitch = 0.24*ramp(t,46.6,49.3);
  return {x:LANDING_X+0.065*topStep,z:-0.67-0.10*topStep,yaw:mix(ASCEND,-0.48,topStep),pose};
}

function Stage({ elevation, warm, t }: { elevation: number; warm: number; t: number }) {
  return <>
    <color attach="background" args={["#0c1423"]} />
    <fog attach="fog" args={["#10192d",16,35]} />
    <ambientLight color="#a3c8fe" intensity={0.48} />
    <directionalLight position={[1,6,5]} color="#7cc6ff" intensity={2.4-1.3*warm} />
    <directionalLight position={[-6,6,2]} color="#ffd586" intensity={0.26+2.45*warm} />
    <WetPavement />
    <Box at={[-3,-0.11,0.3]} size={[22,0.17,18]} color="#202938" />
    <Box at={[-3.2,2.2,-3.18]} size={[15,4.4,0.35]} color="#1e2b41" />
    {Array.from({ length: 14 }, (_,i) => <Box key={i} at={[3.7-i*1.13,1.91,-2.99]} size={[0.035,3.82,0.032]} color="#344861" />)}
    <LightStrip at={[-0.72,2.66,-2.93]} size={[0.94,0.052,0.045]} tint="#83c9ff" />
    <LightStrip at={[-2.25,2.66,-2.93]} size={[0.64,0.043,0.042]} tint="#83c9ff" />
    <mesh position={[-2.02,0.009,0.18]} rotation-x={-Math.PI/2}>
      <circleGeometry args={[1.29,48]} /><meshBasicMaterial color="#5297ef" transparent opacity={0.115*(1-warm)} depthWrite={false}/>
    </mesh>
    <group position={[BASE_X,0,-0.29]} rotation-y={ASCEND}>
      {Array.from({length:8},(_,i)=><React.Fragment key={i}>
        <Box at={[0,(i*rise-0.24)/2,i*run]} size={[2.05,i*rise+0.24,run+0.001]} color={i%2?"#34475d":"#293b50"} />
        <LightStrip at={[0,i*rise+0.005,i*run-0.113]} size={[1.89,0.007,0.012]} tint={warm>0.42?"#ffd489":"#618fb6"} />
      </React.Fragment>)}
      <Box at={[0,(TOP_Y-0.24)/2,9.8*run]} size={[2.45,TOP_Y+0.24,4.6*run]} color="#4d473f" />
    </group>
    <group position={[LANDING_X-0.53,TOP_Y,-0.88]}>
      <TriumphLights phase={warm>.4?mix(crestPhase,lowerPhase-0.01,ramp(t,34.5,36.4)):0} />
      <pointLight color="#ffcf79" intensity={8.5*warm} position={[0,2.18,0.6]} />
    </group>
    <pointLight color="#6da7ff" intensity={5.7*(1-warm)} position={[-2.07,2.4,0.19+elevation]} />
  </>;
}

function Camera({ t }: {t:number}) {
  const camera=useThree(s=>s.camera) as OrthographicCamera;
  const climb=ramp(t,26.45,34.4);
  const tighten=ramp(t,39.55,41.8)*(1-ramp(t,43.9,46.2));
  const surround=ramp(t,6,18);
  const x=mix(-0.87-0.94*surround,-4.71,climb)-0.07*tighten;
  const y=0.92+1.22*climb+0.14*ramp(t,20,26);
  camera.position.set(x+1.38-1.82*surround+0.67*climb,y+1.31+1.06*climb,8.4);
  camera.lookAt(x,y,0);
  camera.zoom=1.07+0.17*surround*(1-climb)+0.46*tighten+0.2*climb;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return null;
}

function Scene() {
  const frame=useCurrentFrame();
  const {width,height}=useVideoConfig();
  const time=frame/CLAPPED_FPS;
  const flash=time>=FLASH && time<FLASH_END;
  const reset=time>=54.38;
  const t=flash ? 0.58+(time-FLASH) : reset ? 0 : time;
  const warm=ramp(t,33.1,35.6);
  const a=hero(t), b=foil(t);
  const cover=reset ? 1-ramp(time,54.38,55.98) : ramp(time,53.7,54.38);
  const message=(!flash&&time<4.5)||time>=55.62 ? CAPS : time>=48.7&&time<53.7 ? "REMEMBER WHO WAS THERE" : "";
  return <AbsoluteFill>
    <ThreeCanvas orthographic width={width} height={height} camera={{left:-2.8,right:2.8,top:4.9778,bottom:-4.9778,near:0.12,far:55}} gl={{antialias:false}}>
      <Camera t={t} />
      <Stage elevation={warm} warm={warm} t={t} />
      <group position={[a.x,0,a.z]} rotation-y={a.yaw}><NightActor pose={a.pose} role="hero" look="contrast" seconds={t}/></group>
      {b&&<group position={[b.x,0,b.z]} rotation-y={b.yaw}><NightActor pose={b.pose} role="rival" look="contrast" seconds={t}/></group>}
    </ThreeCanvas>
    <AbsoluteFill style={{background:"radial-gradient(ellipse at 50% 52%, transparent 35%, #040912c9 100%)"}}/>
    <AbsoluteFill style={{background:"#0c1423",opacity:cover}}/>
    {message&&<div style={{position:"absolute",left:122,top:237,width:747,padding:"22px 0",borderRadius:16,
      color:warm?"#ffe0a0":"#dbefff",background:"#15223be8",border:"2px solid #7f9cac",
      textAlign:"center",font:"900 39px Arial, sans-serif",letterSpacing:2}}>{message}</div>}
  </AbsoluteFill>;
}

function Root() {
  return <Composition id="cg-who-clapped-when-you-fell-3d" component={Scene} width={1080} height={1920}
    fps={CLAPPED_FPS} durationInFrames={CLAPPED_FPS*CLAPPED_SECONDS} />;
}
registerRoot(Root);
