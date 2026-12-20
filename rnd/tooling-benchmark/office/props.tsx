import React, { useMemo } from "react";
import { DoubleSide, Matrix4, Quaternion, Vector2, Vector3 } from "three";
import { paint } from "../stickman/NightMaterials";

// Props for the office story: cash bundles, leather money bags, coins, the car key fob, the hollow BEST WORKER trophy,
// the wooden family photo frame (and the photo itself, our own stickman art), the city window with its seasons.

export const range = (n: number) => Array.from({ length: n }, (_, i) => i);

export function Box({ p, s, color, r = [0, 0, 0], metal = 0.05, rough = 0.8, emissive = "#000000", glow = 0, opacity }: {
  p: [number, number, number]; s: [number, number, number]; color: string; r?: [number, number, number];
  metal?: number; rough?: number; emissive?: string; glow?: number; opacity?: number;
}) {
  return (
    <mesh position={p} rotation={r}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={color} metalness={metal} roughness={rough} emissive={emissive} emissiveIntensity={glow}
        transparent={opacity !== undefined} opacity={opacity ?? 1} depthWrite={opacity === undefined || opacity > 0.6} />
    </mesh>
  );
}

// ---------- cash ----------
export function Cash({ at, scale = 1, yaw = 0, roll = 0, opacity }: { at: Vector3 | [number, number, number]; scale?: number; yaw?: number; roll?: number; opacity?: number }) {
  const p = Array.isArray(at) ? at : [at.x, at.y, at.z];
  return (
    <group position={p as [number, number, number]} rotation={[roll, yaw, 0]} scale={scale}>
      <Box p={[0, 0, 0]} s={[0.15, 0.045, 0.075]} color="#4fb265" rough={0.85} emissive="#2f9a4e" glow={0.25} opacity={opacity} />
      <Box p={[0, 0.0235, 0]} s={[0.146, 0.003, 0.071]} color="#a9e6b5" rough={0.9} emissive="#6fcf86" glow={0.25} opacity={opacity} />
      <Box p={[0, 0, 0]} s={[0.032, 0.048, 0.078]} color="#f3efe2" rough={0.7} opacity={opacity} />
    </group>
  );
}

// ---------- the leather money bags ($ on the front) ----------
let dollar: ReturnType<typeof paint> | null = null;
function dollarMap() {
  if (!dollar)
    dollar = paint(128, 128, (ctx) => {
      ctx.fillStyle = "#e9c25a";
      ctx.beginPath();
      ctx.arc(64, 64, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5a3416";
      ctx.font = "900 92px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("$", 64, 96);
    });
  return dollar;
}
export function Bag({ at, fill, scale = 1 }: { at: [number, number, number]; fill: number; scale?: number }) {
  const h = 0.11 + 0.13 * fill;
  const w = 0.13 + 0.05 * fill;
  return (
    <group position={at} scale={scale}>
      <mesh position={[0, h, 0]} scale={[w, h, w * 0.9]}>
        <sphereGeometry args={[1, 28, 20]} />
        <meshStandardMaterial color="#7a4523" roughness={0.55} metalness={0.05} />
      </mesh>
      {/* the gathered neck and gold cord */}
      <mesh position={[0, 2 * h + 0.01, 0]}>
        <cylinderGeometry args={[0.035, 0.06, 0.07, 16]} />
        <meshStandardMaterial color="#6a3a1c" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2 * h - 0.005, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.052, 0.01, 8, 24]} />
        <meshStandardMaterial color="#e2b23f" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* cash peeking out of the top */}
      {fill > 0.45 &&
        [-1, 0, 1].map((i) => (
          <mesh key={i} position={[i * 0.03, 2 * h + 0.06, 0.01 * i]} rotation={[0.2 * i, 0, 0.35 * i]}>
            <boxGeometry args={[0.05, 0.07, 0.012]} />
            <meshStandardMaterial color="#5cbf72" emissive="#2f9a4e" emissiveIntensity={0.3} />
          </mesh>
        ))}
      <mesh position={[0, h, w * 0.9 + 0.003]}>
        <circleGeometry args={[0.055, 24]} />
        <meshBasicMaterial map={dollarMap()} transparent toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------- coins ----------
export function Coin({ at, tilt = 0, spin = 0 }: { at: Vector3 | [number, number, number]; tilt?: number; spin?: number }) {
  const p = Array.isArray(at) ? at : [at.x, at.y, at.z];
  return (
    <group position={p as [number, number, number]} rotation={[tilt, spin, 0]}>
      <mesh>
        <cylinderGeometry args={[0.042, 0.042, 0.011, 28]} />
        <meshStandardMaterial color="#f2c14e" metalness={0.85} roughness={0.25} emissive="#c88a12" emissiveIntensity={0.75} />
      </mesh>
      <mesh position-y={0.0058} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.026, 0.034, 24]} />
        <meshStandardMaterial color="#c4931f" metalness={0.8} roughness={0.3} side={DoubleSide} />
      </mesh>
    </group>
  );
}

// ---------- the luxury car key fob (generic: no brand) ----------
export function KeyFob({ at, yaw = 0, pitch = 0, scale = 1 }: { at: Vector3 | [number, number, number]; yaw?: number; pitch?: number; scale?: number }) {
  const p = Array.isArray(at) ? at : [at.x, at.y, at.z];
  return (
    <group position={p as [number, number, number]} rotation={[pitch, yaw, 0]} scale={scale}>
      <mesh scale={[1, 0.42, 1.7]}>
        <sphereGeometry args={[0.03, 24, 16]} />
        <meshStandardMaterial color="#0d0f14" metalness={0.6} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.011, 0.008]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.011, 6]} />
        <meshStandardMaterial color="#d8dde6" metalness={1} roughness={0.15} emissive="#9aa6b8" emissiveIntensity={0.6} />
      </mesh>
      {[-0.022, 0.0].map((z) => (
        <mesh key={z} position={[0, 0.012, z + 0.03]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.005, 12]} />
          <meshStandardMaterial color="#c63a3a" emissive="#ff4a4a" emissiveIntensity={0.4} />
        </mesh>
      ))}
      {/* ring */}
      <mesh position={[0, 0, -0.068]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.02, 0.0035, 8, 28]} />
        <meshStandardMaterial color="#e3e7ee" metalness={1} roughness={0.15} />
      </mesh>
    </group>
  );
}

// ---------- the hollow BEST WORKER trophy ----------
let plaque: ReturnType<typeof paint> | null = null;
function plaqueMap() {
  if (!plaque)
    plaque = paint(512, 160, (ctx) => {
      ctx.fillStyle = "#1c1208";
      ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = "#e7bf4a";
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 144);
      ctx.fillStyle = "#ffd65c";
      ctx.font = "900 70px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("BEST WORKER", 256, 106);
    });
  return plaque;
}
const CUP = [
  [0.0, 0.0], [0.02, 0.0], [0.018, 0.03], [0.05, 0.075], [0.062, 0.12], [0.064, 0.15], [0.058, 0.15], [0.056, 0.122], [0.045, 0.08], [0.0, 0.05],
].map(([r, y]) => new Vector2(r, y));
export function Trophy({ at, yaw = 0, scale = 1 }: { at: Vector3 | [number, number, number]; yaw?: number; scale?: number }) {
  const p = Array.isArray(at) ? at : [at.x, at.y, at.z];
  return (
    <group position={p as [number, number, number]} rotation-y={yaw} scale={scale}>
      <Box p={[0, 0.03, 0]} s={[0.15, 0.06, 0.1]} color="#2a1a0c" rough={0.5} />
      <mesh position={[0, 0.032, 0.0505]}>
        <planeGeometry args={[0.14, 0.044]} />
        <meshBasicMaterial map={plaqueMap()} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.085, 0]}>
        <cylinderGeometry args={[0.012, 0.03, 0.05, 16]} />
        <meshStandardMaterial color="#e6b62c" metalness={0.9} roughness={0.22} emissive="#7a5400" emissiveIntensity={0.35} />
      </mesh>
      <mesh position={[0, 0.105, 0]}>
        <latheGeometry args={[CUP, 32]} />
        <meshStandardMaterial color="#f0c23a" metalness={0.92} roughness={0.2} emissive="#7a5400" emissiveIntensity={0.35} side={DoubleSide} />
      </mesh>
      {/* handles */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.07, 0.205, 0]} rotation-y={s > 0 ? 0 : Math.PI}>
          <torusGeometry args={[0.022, 0.005, 8, 20, Math.PI * 1.2]} />
          <meshStandardMaterial color="#e6b62c" metalness={0.9} roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
}

// ---------- the family photo (our own stickman art): his young wife and three kids in a sunny park ----------
let photo: ReturnType<typeof paint> | null = null;
export function photoMap() {
  if (!photo)
    photo = paint(1024, 800, (ctx) => {
      const sky = ctx.createLinearGradient(0, 0, 0, 520);
      sky.addColorStop(0, "#7cc8ff");
      sky.addColorStop(1, "#dff3ff");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 1024, 800);
      // sun
      const sun = ctx.createRadialGradient(850, 140, 10, 850, 140, 160);
      sun.addColorStop(0, "#fff6c8");
      sun.addColorStop(0.35, "#ffe27a");
      sun.addColorStop(1, "rgba(255,226,122,0)");
      ctx.fillStyle = sun;
      ctx.fillRect(650, 0, 374, 340);
      // hills and grass
      ctx.fillStyle = "#8fd36b";
      ctx.beginPath();
      ctx.ellipse(250, 640, 620, 220, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6cc254";
      ctx.beginPath();
      ctx.ellipse(820, 690, 560, 220, 0, 0, Math.PI * 2);
      ctx.fill();
      // a tree
      ctx.fillStyle = "#8a5a32";
      ctx.fillRect(110, 300, 34, 220);
      ctx.fillStyle = "#4fae4a";
      for (const [x, y, r] of [[127, 280, 90], [70, 330, 70], [190, 330, 70]]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      // the family: wife (long hair, dress) + three kids, holding hands, all smiling
      const ivory = "#fbf3e6";
      const people: { x: number; h: number; dress: string; hair: string; long?: boolean; bow?: boolean }[] = [
        { x: 360, h: 330, dress: "#ff7a8a", hair: "#5a3522", long: true },
        { x: 520, h: 230, dress: "#ffc23d", hair: "#6a4028", bow: true },
        { x: 650, h: 190, dress: "#45b7ff", hair: "#3d2616" },
        { x: 765, h: 150, dress: "#9a6bff", hair: "#6a4028", bow: true },
      ];
      const ground = 640;
      // linked hands
      ctx.strokeStyle = ivory;
      ctx.lineCap = "round";
      ctx.lineWidth = 16;
      for (let i = 0; i < people.length - 1; i++) {
        const a = people[i], b = people[i + 1];
        ctx.beginPath();
        ctx.moveTo(a.x + 20, ground - a.h * 0.55);
        ctx.quadraticCurveTo((a.x + b.x) / 2, ground - Math.min(a.h, b.h) * 0.42, b.x - 20, ground - b.h * 0.55);
        ctx.stroke();
      }
      for (const p of people) {
        const head = p.h * 0.2;
        const hy = ground - p.h + head;
        // legs
        ctx.strokeStyle = ivory;
        ctx.lineWidth = Math.max(12, p.h * 0.055);
        ctx.beginPath();
        ctx.moveTo(p.x - p.h * 0.07, ground);
        ctx.lineTo(p.x, ground - p.h * 0.35);
        ctx.lineTo(p.x + p.h * 0.07, ground);
        ctx.stroke();
        // dress
        ctx.fillStyle = p.dress;
        ctx.beginPath();
        ctx.moveTo(p.x, hy + head * 0.9);
        ctx.lineTo(p.x - p.h * 0.17, ground - p.h * 0.28);
        ctx.lineTo(p.x + p.h * 0.17, ground - p.h * 0.28);
        ctx.closePath();
        ctx.fill();
        // other arm waving
        ctx.strokeStyle = ivory;
        ctx.lineWidth = Math.max(10, p.h * 0.045);
        ctx.beginPath();
        ctx.moveTo(p.x - 10, hy + head * 1.3);
        ctx.lineTo(p.x - p.h * 0.2, hy + head * 0.2);
        ctx.stroke();
        // hair (behind)
        ctx.fillStyle = p.hair;
        if (p.long) {
          ctx.beginPath();
          ctx.ellipse(p.x, hy + head * 0.5, head * 1.15, head * 1.6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        // head
        ctx.fillStyle = ivory;
        ctx.beginPath();
        ctx.arc(p.x, hy, head, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.hair;
        ctx.beginPath();
        ctx.arc(p.x, hy - head * 0.15, head * 1.02, Math.PI * 1.05, Math.PI * 1.95);
        ctx.fill();
        if (p.bow) {
          ctx.fillStyle = "#ff4f7a";
          ctx.beginPath();
          ctx.ellipse(p.x + head * 0.7, hy - head * 0.8, head * 0.35, head * 0.22, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // eyes + big smile
        ctx.fillStyle = "#2a2230";
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(p.x + s * head * 0.35, hy - head * 0.05, head * 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = "#d2455b";
        ctx.lineWidth = Math.max(4, head * 0.12);
        ctx.beginPath();
        ctx.arc(p.x, hy + head * 0.2, head * 0.42, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        // cheeks
        ctx.fillStyle = "rgba(255,120,140,0.45)";
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(p.x + s * head * 0.55, hy + head * 0.25, head * 0.16, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // a warm photo grade + white border
      ctx.fillStyle = "rgba(255,200,120,0.12)";
      ctx.fillRect(0, 0, 1024, 800);
      ctx.strokeStyle = "#fbf7ee";
      ctx.lineWidth = 36;
      ctx.strokeRect(18, 18, 988, 764);
    });
  return photo;
}

let dustTex: ReturnType<typeof paint> | null = null;
export function dustMap() {
  if (!dustTex)
    dustTex = paint(512, 400, (ctx) => {
      ctx.fillStyle = "#9b9790";
      ctx.fillRect(0, 0, 512, 400);
      let s = 7;
      const r = () => ((s = (1664525 * s + 1013904223) >>> 0) / 4294967296);
      for (let i = 0; i < 2600; i++) {
        const c = 120 + Math.floor(r() * 80);
        ctx.fillStyle = `rgba(${c},${c - 4},${c - 10},${0.25 + 0.5 * r()})`;
        ctx.beginPath();
        ctx.arc(r() * 512, r() * 400, 1 + r() * 4, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 40; i++) {
        ctx.strokeStyle = `rgba(200,196,188,${0.2 + 0.2 * r()})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const x = r() * 512, y = r() * 400;
        ctx.moveTo(x, y);
        ctx.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 30);
        ctx.stroke();
      }
    });
  return dustTex;
}

// the wooden frame. Local +Z = the photo side. `dust` 0..1, `wipe` 0..1 = how much of the glass has been wiped (left → right)
export function PhotoFrame({ w = 0.17, h = 0.13, dust, wipe = 0 }: { w?: number; h?: number; dust: number; wipe?: number }) {
  const b = w * 0.09;
  const wood = "#8a5a2e";
  const left = -w / 2 + b, right = w / 2 - b;
  const iw = right - left;
  const cut = left + iw * wipe;
  return (
    <group>
      {/* back panel and its stand leg */}
      <Box p={[0, 0, -0.004]} s={[w, h, 0.008]} color="#6b4423" rough={0.85} />
      <Box p={[0, -h * 0.12, -0.03]} s={[w * 0.14, h * 0.78, 0.008]} r={[-0.42, 0, 0]} color="#5c3a1d" rough={0.85} />
      {/* border */}
      <Box p={[0, h / 2 - b / 2, 0.004]} s={[w, b, 0.014]} color={wood} rough={0.6} />
      <Box p={[0, -h / 2 + b / 2, 0.004]} s={[w, b, 0.014]} color={wood} rough={0.6} />
      <Box p={[-w / 2 + b / 2, 0, 0.004]} s={[b, h, 0.014]} color={wood} rough={0.6} />
      <Box p={[w / 2 - b / 2, 0, 0.004]} s={[b, h, 0.014]} color={wood} rough={0.6} />
      {/* the photo */}
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[iw, h - 2 * b]} />
        <meshBasicMaterial map={photoMap()} toneMapped={false} />
      </mesh>
      {/* the dust on the glass: covers from the wipe line to the right edge */}
      {dust > 0.01 && right - cut > 0.001 && (
        <mesh position={[(cut + right) / 2, 0, 0.006]}>
          <planeGeometry args={[right - cut, h - 2 * b]} />
          <meshBasicMaterial map={dustMap()} transparent opacity={Math.min(0.97, dust)} toneMapped={false} />
        </mesh>
      )}
      {/* glass sheen */}
      <mesh position={[0, 0, 0.0075]}>
        <planeGeometry args={[iw, h - 2 * b]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.06} />
      </mesh>
    </group>
  );
}

// a straight beam (box) between two points, e.g. a belt rail or a leg
export function Beam({ a, b, w, d, color, metal = 0.4, rough = 0.5, up = new Vector3(0, 1, 0) }: {
  a: Vector3; b: Vector3; w: number; d: number; color: string; metal?: number; rough?: number; up?: Vector3;
}) {
  const { mid, q, len } = useMemo(() => {
    const dir = b.clone().sub(a);
    const len = dir.length();
    dir.normalize();
    // local z along the beam, local y as close to `up` as possible
    const y = up.clone().sub(dir.clone().multiplyScalar(up.dot(dir))).normalize();
    const x = new Vector3().crossVectors(y, dir);
    const mat = new Matrix4().makeBasis(x, y, dir);
    return { mid: a.clone().add(b).multiplyScalar(0.5), q: new Quaternion().setFromRotationMatrix(mat), len };
  }, [a, b, up]);
  return (
    <mesh position={mid} quaternion={q}>
      <boxGeometry args={[w, d, len]} />
      <meshStandardMaterial color={color} metalness={metal} roughness={rough} />
    </mesh>
  );
}
