import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { sans } from "../../fonts";
import { STORY_BEATS, STORY_SECONDS, limit, type Point } from "./story";
export const C = { ink: "#f4f4f6", cyan: "#67e8f9", red: "#fb7185", gold: "#facc15", violet: "#c4b5fd", slate: "#64748b" };
export const clock = () => { const f = useCurrentFrame(); const { fps } = useVideoConfig(); return f / fps; };
export const Text: React.FC<{ x?: number; y: number; size?: number; color?: string; children: React.ReactNode; anchor?: "start" | "middle" | "end" }> = ({ x = 490, y, size = 34, color = C.ink, children, anchor = "middle" }) =>
  <text x={x} y={y} fill={color} fontFamily={sans} fontWeight={800} fontSize={size} textAnchor={anchor} stroke="#09111e" strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">{children}</text>;
// Explicit limb endpoints keep hands on the mechanism and feet on the floor; no shared engine changes.
export const Person: React.FC<{ x: number; floor?: number; color: string; lean?: number; crouch?: number; arms?: readonly [Point, Point]; step?: number; badge?: boolean; vest?: boolean; mood?: "sad" | "laugh" | "calm" }> =
 ({ x, floor = 1220, color, lean = 0, crouch = 0, arms, step = 0, badge, vest, mood = "calm" }) => {
  const hip: Point = [x, floor - 125 + crouch], shoulder: Point = [x + lean, floor - 225 + crouch], head: Point = [shoulder[0], shoulder[1] - 49];
  const hands = arms ?? [[shoulder[0] - 48, shoulder[1] + 102], [shoulder[0] + 48, shoulder[1] + 102]];
  return <g stroke={color} strokeWidth={12} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={`M ${hip} L ${shoulder} M ${shoulder} L ${head}`} />
    <path d={`M ${hip} L ${x - 29 - step},${floor - 62} L ${x - 40 - step},${floor} M ${hip} L ${x + 27 + step},${floor - 62} L ${x + 42 + step},${floor}`} />
    {hands.map((h, i) => <path key={i} d={`M ${shoulder} Q ${shoulder[0] + (i ? 54 : -54)},${shoulder[1] + 48} ${h}`} />)}
    {vest && <path d={`M ${shoulder[0] - 14},${shoulder[1] + 8} L ${hip[0] - 21},${hip[1] - 8} M ${shoulder[0] + 14},${shoulder[1] + 8} L ${hip[0] + 21},${hip[1] - 8}`} stroke={C.gold} strokeWidth={9} />}
    <circle cx={head[0]} cy={head[1]} r={27} fill="#111c2c" />
    {badge && <path d={`M ${head[0] - 25},${head[1] - 4} h 50`} stroke={C.gold} strokeWidth={7} />}
    <path d={mood === "sad" ? `M ${head[0] - 9},${head[1] + 13} q 9 -9 18 0` : mood === "laugh" ? `M ${head[0] - 10},${head[1] + 6} q 10 18 20 0` : `M ${head[0] - 8},${head[1] + 10} h 16`} strokeWidth={3} />
  </g>;
};
export const StoryStage: React.FC<{ t: number; hook: string; live: string; stamp: string; callout?: string; music: string; backdrop?: string; atmosphere?: React.ReactNode; children: React.ReactNode }> = ({ t, hook, live, stamp, callout, music, backdrop, atmosphere, children }) => {
  const { fps } = useVideoConfig();
  const overlay = t >= STORY_BEATS.overlay;
  const events = [0, 4.2, 9, 13.4, 16.6, 18.3];
  return <AbsoluteFill style={{ background: "#101827", fontFamily: sans }}>
    {backdrop && <Img src={staticFile(`assets/${backdrop}`)} style={{position:"absolute",width:1080,height:1920,objectFit:"cover",opacity:0.65}}/>}
    <svg style={{position:"relative",zIndex:1}} width={1080} height={1920} viewBox="0 0 1080 1920">
      <defs><linearGradient id="storySky" x2="0" y2="1"><stop stopColor="#18293f"/><stop offset="1" stopColor="#0d1523"/></linearGradient>
        <radialGradient id="storyLight"><stop stopColor={C.gold} stopOpacity={0.23}/><stop offset="1" stopColor={C.gold} stopOpacity={0}/></radialGradient>
        <clipPath id="storyAction"><rect x={100} y={430} width={780} height={850}/></clipPath></defs>
      <rect width={1080} height={1920} fill="url(#storySky)" opacity={backdrop ? 0.45 : 1}/>
      {atmosphere}
      <g clipPath="url(#storyAction)">{children}</g>
      <rect x={100} y={205} width={780} height={162} rx={22} fill="#0b1221"/>
      {overlay ? <Text y={302} size={53}>WHO WOULD YOU BE?</Text> : <><Text y={270} size={49} color={C.gold}>{live}</Text><Text y={337} size={42}>{hook}</Text></>}
      {overlay ? <Text y={1416} size={62} color={C.gold}>{stamp}</Text> : callout ? <Text y={1416} size={58}>{callout}</Text> : null}
      <line x1={150} x2={830} y1={1506} y2={1506} stroke="#334155" strokeWidth={2}/>
    </svg>
    <Audio src={staticFile(`audio/${music}`)} volume={(f) => 0.65 * limit((STORY_SECONDS * fps - f) / (0.05 * fps))}/>
    {events.map((at, i) => <Sequence key={at} from={Math.round(at * fps)} durationInFrames={Math.round(0.8 * fps)} layout="none"><Audio src={staticFile(`sfx/${i === 5 ? "chime" : i === 3 ? "crash" : "deep-hit"}.mp3`)} volume={i === 3 ? 0.55 : 0.4}/></Sequence>)}
  </AbsoluteFill>;
};
