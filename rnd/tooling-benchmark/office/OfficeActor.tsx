import React, { useEffect, useMemo } from "react";
import { CatmullRomCurve3, DoubleSide, Quaternion, TubeGeometry, Vector2, Vector3 } from "three";
import { solve, type Pose } from "../stickman/rig";
import type { Finish } from "../stickman/contrast";
import { Glow, Satin } from "../stickman/NightMaterials";

// Office cast for the Exact Story Lock video (Claude Code, Dec 20 2026). Same true-3D skeleton as the #113 actors
// (rig.ts solve / bend), with office wardrobe instead of hoodies: the Worker's casual shirt, the Middle Manager's vest
// and tie, the Boss's dark suit and tie. Faces carry brows, a mouth line, hair, and (for the Worker) the aging layer:
// grey -> white hair, a white beard, wrinkles, tired eyes, and tears that well up and roll down the cheeks.

const v = (x: number, y: number, z: number) => new Vector3(x, y, z);

export type Look = {
  body: Finish;
  face: Finish;
  eye: string;
  brow: string;
  mouth: string;
  shirt: string; // torso colour for the shirt (or the shirt under a vest / jacket)
  vest?: string;
  jacket?: string;
  tie?: string;
  sleeve: string; // sleeve colour
  longSleeves: boolean;
  pants: string;
  shoe: string;
  hair: string;
};

export type Face = {
  mood?: number; // -1 frown … +1 grin
  brow?: number; // -1 sad (inner ends up) … +1 hard / angry (inner ends down)
  eyeOpen?: number; // 1 open … 0.45 tired
  age?: number; // 0 young … 1 old (the Worker only)
  well?: number; // tears welling under the eyes (0..1)
  tears?: number; // tears rolling (seconds since they started; < 0 = none)
  dust?: number;
};

function Curve({ points, width, finish, color, taper = true, bright = false }: {
  points: Vector3[]; width: number; finish?: Finish; color?: string; taper?: boolean; bright?: boolean;
}) {
  const shape = useMemo(() => {
    const path = new CatmullRomCurve3(points);
    const tube = new TubeGeometry(path, 20, width, 10, false);
    if (taper && !color) {
      const pos = tube.attributes.position;
      for (let i = 0; i <= 20; i++) {
        const center = path.getPointAt(i / 20);
        const scale = 1 - 0.2 * Math.sin((Math.PI * i) / 20);
        for (let j = 0; j <= 10; j++) {
          const k = i * 11 + j;
          const p = new Vector3().fromBufferAttribute(pos, k).lerp(center, 1 - scale);
          pos.setXYZ(k, p.x, p.y, p.z);
        }
      }
    }
    return tube;
  }, [points, width, color, taper]);
  useEffect(() => () => shape.dispose(), [shape]);
  return (
    <mesh geometry={shape}>
      {bright ? (
        <meshBasicMaterial color={color} transparent opacity={0.85} toneMapped={false} />
      ) : color ? (
        <meshStandardMaterial color={color} roughness={0.7} />
      ) : (
        <Satin finish={finish} />
      )}
    </mesh>
  );
}

function Round({ at, scale, finish, color }: { at: Vector3; scale: [number, number, number]; finish?: Finish; color?: string }) {
  return (
    <mesh position={at} scale={scale}>
      <sphereGeometry args={[1, 24, 18]} />
      {color ? <meshStandardMaterial color={color} roughness={0.6} /> : <Satin finish={finish} />}
    </mesh>
  );
}

// torso shell, hip-local (same profile family as the #113 Top)
const PROFILE = [
  [0, 0.0], [0.118, 0.0], [0.124, 0.05], [0.118, 0.14], [0.132, 0.3], [0.14, 0.395], [0.118, 0.45], [0.066, 0.476], [0, 0.476],
].map(([r, y]) => new Vector2(r, y));
const VEST = [
  [0.121, 0.04], [0.127, 0.06], [0.121, 0.14], [0.135, 0.3], [0.143, 0.39], [0.122, 0.44],
].map(([r, y]) => new Vector2(r, y));
// a point on the torso front (scale-z 0.78 applied) at height y, lateral x
const front = (x: number, y: number, r = 0.135) => v(x, y, Math.sqrt(Math.max(0, r * r - x * x)) * 0.78 + 0.004);

function Torso({ look }: { look: Look }) {
  const outer = look.jacket ?? look.shirt;
  return (
    <group>
      <group scale-z={0.78}>
        <mesh>
          <latheGeometry args={[PROFILE, 40]} />
          <meshStandardMaterial color={outer} roughness={0.78} />
        </mesh>
        {look.vest && (
          <mesh>
            <latheGeometry args={[VEST, 40]} />
            <meshStandardMaterial color={look.vest} roughness={0.6} />
          </mesh>
        )}
      </group>
      {/* the shirt V at the neck (vest / jacket) or the open casual collar */}
      {(look.vest || look.jacket) && (
        <mesh position={front(0, 0.395, 0.142)} rotation-x={-0.25}>
          <circleGeometry args={[0.072, 3, Math.PI / 2 - Math.PI / 3, (2 * Math.PI) / 3 * 1.0]} />
          <meshStandardMaterial color={look.shirt} roughness={0.6} side={DoubleSide} />
        </mesh>
      )}
      {look.jacket &&
        [-1, 1].map((s) => (
          <mesh key={s} position={front(s * 0.05, 0.36, 0.145)} rotation={[-0.2, 0, s * 0.42]}>
            <boxGeometry args={[0.035, 0.17, 0.012]} />
            <meshStandardMaterial color="#141821" roughness={0.4} />
          </mesh>
        ))}
      {look.tie && (
        <>
          <mesh position={front(0, 0.43, 0.135)}>
            <sphereGeometry args={[0.019, 14, 10]} />
            <meshStandardMaterial color={look.tie} roughness={0.45} />
          </mesh>
          <mesh position={front(0, 0.3, 0.15)} rotation-x={-0.12}>
            <boxGeometry args={[0.034, 0.24, 0.012]} />
            <meshStandardMaterial color={look.tie} roughness={0.45} />
          </mesh>
          <mesh position={front(0, 0.18, 0.142)} rotation-z={Math.PI / 4}>
            <boxGeometry args={[0.026, 0.026, 0.012]} />
            <meshStandardMaterial color={look.tie} roughness={0.45} />
          </mesh>
        </>
      )}
      {!look.vest && !look.jacket && (
        <>
          {[-1, 1].map((s) => (
            <mesh key={s} position={front(s * 0.038, 0.44, 0.125)} rotation={[-0.5, 0, s * 0.7]}>
              <boxGeometry args={[0.07, 0.04, 0.01]} />
              <meshStandardMaterial color="#e9f3fb" roughness={0.6} />
            </mesh>
          ))}
          {[0.36, 0.28, 0.2].map((y) => (
            <mesh key={y} position={front(0, y, 0.136)}>
              <sphereGeometry args={[0.009, 8, 6]} />
              <meshStandardMaterial color="#e9f3fb" />
            </mesh>
          ))}
          {/* a pocket */}
          <mesh position={front(-0.06, 0.33, 0.14)}>
            <boxGeometry args={[0.05, 0.05, 0.006]} />
            <meshStandardMaterial color="#5f9fd6" roughness={0.8} />
          </mesh>
        </>
      )}
      {look.vest &&
        [0.3, 0.22, 0.14].map((y) => (
          <mesh key={y} position={front(0.022, y, 0.146)}>
            <sphereGeometry args={[0.008, 8, 6]} />
            <meshStandardMaterial color="#3a2a10" />
          </mesh>
        ))}
      {/* belt */}
      <mesh position-y={0.03} rotation-x={Math.PI / 2} scale-y={0.78}>
        <torusGeometry args={[0.121, 0.012, 8, 32]} />
        <meshStandardMaterial color="#20160f" roughness={0.5} />
      </mesh>
    </group>
  );
}

// a point on the head sphere (radius r) seen from the front at (x, y)
const onFace = (x: number, y: number, r = 0.193) => v(x, y, Math.sqrt(Math.max(0, r * r - x * x - y * y)) + 0.002);

function Hair({ color, age, kind }: { color: string; age: number; kind: "worker" | "slick" | "boss" }) {
  // a cap over the crown and the back of the head; thins a little with age
  const front = kind === "slick" ? 0.95 : kind === "boss" ? 1.0 : 0.82 + 0.06 * age;
  return (
    <group>
      <mesh rotation-x={kind === "worker" ? -0.62 : -0.35} scale={[1.04, 1.02, 1.05]}>
        <sphereGeometry args={[0.196, 32, 16, 0, Math.PI * 2, 0, front]} />
        <meshStandardMaterial color={color} roughness={kind === "slick" ? 0.3 : 0.85} metalness={kind === "slick" ? 0.2 : 0} />
      </mesh>
      {/* back of the head down to the neck */}
      <mesh rotation-x={-0.35} scale={[1.03, 1.02, 1.04]}>
        <sphereGeometry args={[0.197, 32, 12, Math.PI * 0.75, Math.PI * 1.5, 0.9, 0.85]} />
        <meshStandardMaterial color={color} roughness={0.85} side={DoubleSide} />
      </mesh>
      {kind === "worker" && age < 0.6 && (
        // a soft fringe
        <mesh position={onFace(0.03, 0.145, 0.2)} rotation={[0.6, 0, -0.35]} scale={[1, 0.5, 0.5]}>
          <sphereGeometry args={[0.07, 16, 10]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
      )}
    </group>
  );
}

function hairColor(age: number) {
  // dark brown -> grey -> white
  const a = new Vector3(0.24, 0.15, 0.09), b = new Vector3(0.55, 0.55, 0.57), c = new Vector3(0.93, 0.93, 0.94);
  const k = Math.min(1, Math.max(0, age));
  const col = k < 0.5 ? a.lerp(b, k / 0.5) : b.lerp(c, (k - 0.5) / 0.5);
  const hex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${hex(col.x)}${hex(col.y)}${hex(col.z)}`;
}

function Tears({ well, tears, eye }: { well: number; tears: number; eye: string }) {
  if (well <= 0.01 && tears < 0) return null;
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* the welling line along the lower lid */}
          {well > 0.01 && (
            <mesh position={onFace(s * 0.064, -0.056, 0.205)} scale={[0.038 * well + 0.006, 0.013 * well + 0.003, 0.008]}>
              <sphereGeometry args={[1, 16, 10]} />
              <meshStandardMaterial color="#d8f6ff" emissive="#9fe9ff" emissiveIntensity={1.2} transparent opacity={0.92} toneMapped={false} />
            </mesh>
          )}
          {/* drops: each rolls from under the eye down the cheek, slowing near the jaw */}
          {tears >= 0 &&
            [0, 0.85, 1.6, 2.3].map((d, i) => {
              const age = tears - d - (s > 0 ? 0.18 : 0);
              if (age < 0) return null;
              const k = Math.min(1, age / 1.7);
              const e = 1 - (1 - k) * (1 - k);
              const x = s * (0.066 + 0.018 * e);
              const y = -0.06 - 0.12 * e;
              const p = onFace(x, y, 0.214);
              const fade = age > 2.2 ? Math.max(0, 1 - (age - 2.2) / 0.6) : 1;
              if (fade <= 0) return null;
              return (
                <group key={i}>
                  <mesh position={p} scale={[0.019, 0.027, 0.012]}>
                    <sphereGeometry args={[1, 14, 10]} />
                    <meshStandardMaterial color="#e6fbff" emissive="#a7ecff" emissiveIntensity={1.5} transparent opacity={0.95 * fade} toneMapped={false} />
                  </mesh>
                  {/* the wet trail it leaves */}
                  {k > 0.05 && (
                    <Curve
                      points={[onFace(s * 0.066, -0.06, 0.212), onFace(s * (0.066 + 0.009 * e), -0.06 - 0.06 * e, 0.213), p.clone()]}
                      width={0.009}
                      color="#bfefff"
                      taper={false}
                      bright
                    />
                  )}
                  <Glow at={[p.x, p.y, p.z + 0.01]} color={eye} w={0.1} h={0.12} opacity={0.75 * fade} />
                </group>
              );
            })}
        </group>
      ))}
    </group>
  );
}

function Head({ look, face, kind }: { look: Look; face: Face; kind: "worker" | "slick" | "boss" }) {
  const age = face.age ?? 0;
  const open = Math.max(0.12, (face.eyeOpen ?? 1) * (1 - 0.4 * age));
  const brow = face.brow ?? 0;
  const mood = face.mood ?? 0;
  const glow = 0.89 * (1 - 0.45 * age);
  const hair = kind === "worker" ? hairColor(age) : look.hair;
  const lines = Math.max(0, (age - 0.25) / 0.75);
  return (
    <group>
      <Round at={v(0, 0, 0)} scale={[0.191, 0.195, 0.191]} finish={look.face} />
      <Hair color={hair} age={age} kind={kind} />
      {/* eyes */}
      {[-1, 1].map((s) => (
        <group key={s} rotation-y={s * 0.323}>
          <group position={[0, -0.013, 0.19]} scale-y={open}>
            <mesh scale={[0.019, 0.05, 0.01]}>
              <sphereGeometry args={[1, 20, 14]} />
              <meshBasicMaterial color={look.eye} toneMapped={false} side={DoubleSide} />
            </mesh>
            <Glow at={[0, 0, 0.013]} color={look.eye} w={0.15} h={0.2} opacity={glow} />
          </group>
        </group>
      ))}
      {/* brows: + = hard / angry (inner ends down), - = sad (inner ends up) */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={onFace(s * 0.066, 0.058 + 0.008 * Math.max(0, -brow) - 0.01 * age, 0.2)} rotation={[-0.3, s * 0.32, s * 0.32 * brow + s * 0.04]}>
          <boxGeometry args={[0.07, 0.012 + 0.004 * age, 0.01]} />
          <meshBasicMaterial color={kind === "worker" ? (age > 0.4 ? "#f4f6fa" : "#f3d6a4") : look.brow} toneMapped={false} />
        </mesh>
      ))}
      {/* mouth: a soft line that curves up (grin) or down (frown) */}
      <Curve
        points={[onFace(-0.048, -0.098 + 0.018 * mood, 0.194), onFace(0, -0.106 - 0.012 * mood, 0.196), onFace(0.048, -0.098 + 0.018 * mood, 0.194)]}
        width={0.0065}
        color={look.mouth}
        taper={false}
      />
      {/* aging: forehead lines and crow's feet */}
      {lines > 0.01 &&
        [0.1, 0.125, 0.148].map((y, i) => (
          <mesh key={y} position={onFace(0, y, 0.192)} rotation-x={-0.55 - i * 0.12} scale={[1, 1, 1]}>
            <boxGeometry args={[0.11 - i * 0.012, 0.005, 0.004]} />
            <meshBasicMaterial color="#c5ceda" transparent opacity={0.85 * lines} />
          </mesh>
        ))}
      {lines > 0.01 &&
        [-1, 1].map((s) =>
          [-0.02, 0, 0.02].map((dy) => (
            <mesh key={`${s}${dy}`} position={onFace(s * 0.118, -0.012 + dy, 0.19)} rotation={[0, s * 0.6, s * dy * 18]}>
              <boxGeometry args={[0.026, 0.004, 0.004]} />
              <meshBasicMaterial color="#c5ceda" transparent opacity={0.75 * lines} />
            </mesh>
          )),
        )}
      {/* tired lower lids */}
      {lines > 0.01 &&
        [-1, 1].map((s) => (
          <mesh key={s} position={onFace(s * 0.064, -0.07, 0.193)} rotation-z={s * 0.15}>
            <boxGeometry args={[0.05, 0.004, 0.004]} />
            <meshBasicMaterial color="#aab4c3" transparent opacity={0.7 * lines} />
          </mesh>
        ))}
      {/* the white beard grows in with the years */}
      {kind === "worker" && age > 0.18 && (
        <group scale={0.98 + 0.06 * Math.min(1, (age - 0.18) / 0.5)}>
          <mesh>
            <sphereGeometry args={[0.204, 32, 12, Math.PI / 2 - 1.2, 2.4, 1.95 - 0.25 * Math.min(1, (age - 0.18) / 0.6), 0.75 + 0.25 * Math.min(1, (age - 0.18) / 0.6)]} />
            <meshStandardMaterial color={hairColor(Math.min(1, age + 0.1))} roughness={0.95} side={DoubleSide} transparent opacity={Math.min(1, (age - 0.18) / 0.25)} />
          </mesh>
          {/* moustache */}
          <mesh position={onFace(0, -0.078, 0.2)} scale={[1, 0.38, 0.5]}>
            <sphereGeometry args={[0.05, 16, 10]} />
            <meshStandardMaterial color={hairColor(Math.min(1, age + 0.1))} roughness={0.95} transparent opacity={Math.min(1, (age - 0.18) / 0.25)} />
          </mesh>
        </group>
      )}
      <Tears well={face.well ?? 0} tears={face.tears ?? -1} eye="#9fe9ff" />
    </group>
  );
}

export function OfficeActor({ pose, look, face = {}, kind }: { pose: Pose; look: Look; face?: Face; kind: "worker" | "slick" | "boss" }) {
  const { hip, head, chest, sides } = solve(pose);
  return (
    <group>
      <group position={pose.hip} rotation-x={pose.lean}>
        <Torso look={look} />
      </group>
      <Curve points={[hip, chest, head]} width={0.033} finish={look.body} />
      <group position={head} rotation={[pose.headPitch ?? 0, pose.headYaw ?? 0, 0, "YXZ"]}>
        <Head look={look} face={face} kind={kind} />
      </group>
      {sides.map(({ arm, leg, footPitch, footYaw }, i) => {
        const sign = i ? -1 : 1;
        const tip = arm.end.clone().add(v(sign * 0.004, -0.06, 0.02));
        const thumb = arm.end.clone().add(v(-sign * 0.04, -0.036, 0.024));
        const path = [chest, arm.root.clone().lerp(arm.joint, 0.32), arm.joint, arm.end];
        const sleeveEnd = look.longSleeves ? arm.joint.clone().lerp(arm.end, 0.82) : arm.root.clone().lerp(arm.joint, 0.92);
        const thigh = leg.root.clone().lerp(leg.joint, 0.43);
        return (
          <group key={sign}>
            <mesh position={arm.root}>
              <sphereGeometry args={[0.047, 14, 10]} />
              <meshStandardMaterial color={look.sleeve} roughness={0.75} />
            </mesh>
            <Curve
              points={look.longSleeves ? [arm.root, path[1], arm.joint, sleeveEnd] : [arm.root, arm.root.clone().lerp(arm.joint, 0.5), sleeveEnd]}
              width={0.045}
              color={look.sleeve}
            />
            {/* cuff / rolled-sleeve band */}
            <mesh position={sleeveEnd} quaternion={new Quaternion().setFromUnitVectors(v(0, 1, 0), (look.longSleeves ? arm.end.clone().sub(arm.joint) : arm.joint.clone().sub(arm.root)).normalize())}>
              <cylinderGeometry args={[0.047, 0.047, 0.03, 16]} />
              <meshStandardMaterial color={look.jacket ? "#f2f4f7" : look.longSleeves ? "#f2f4f7" : "#8cc3ef"} roughness={0.7} />
            </mesh>
            <Curve points={path} width={0.027} finish={look.body} />
            {/* legs in trousers */}
            <Curve points={[hip, thigh, leg.joint, leg.end.clone().add(v(0, 0.03, 0))]} width={0.045} color={look.pants} />
            <Round at={tip} scale={[0.026, 0.025, 0.026]} finish={look.body} />
            <Curve points={[arm.end, thumb]} width={0.016} finish={look.body} />
            <Round at={thumb} scale={[0.016, 0.019, 0.016]} finish={look.body} />
            <group position={leg.end} rotation={[footPitch, footYaw, 0, "YXZ"]}>
              <Round at={v(0, -0.004, 0.047)} scale={[0.058, 0.05, 0.125]} color={look.shoe} />
            </group>
          </group>
        );
      })}
    </group>
  );
}

// the world position of a hand (0 = the actor's left = +X, 1 = right) for an actor at `at`, turned by `yaw`, scaled by `s`
export function handAt(pose: Pose, side: 0 | 1, at: [number, number, number], yaw = 0, s = 1) {
  const p = solve(pose).sides[side].arm.end.clone().multiplyScalar(s);
  p.applyAxisAngle(v(0, 1, 0), yaw);
  return p.add(v(at[0], at[1], at[2]));
}
export function headAt(pose: Pose, at: [number, number, number], yaw = 0, s = 1) {
  const p = solve(pose).head.clone().multiplyScalar(s);
  p.applyAxisAngle(v(0, 1, 0), yaw);
  return p.add(v(at[0], at[1], at[2]));
}
