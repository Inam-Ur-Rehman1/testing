import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { noise3D } from "@remotion/noise";
import { rockAt, ROCK, ROCK_PTS } from "../../src/templates/race/TrustBoulder";

// Trust Boulder (PR #68, owner Dec 11 7:57 PM PKT "3D use krwo"): the rolling rock as ONE lit 3D mesh, baked here (WebGL
// stays in this R&D bundle) to a transparent VP9 layer that the production scene plays frame-for-frame
// (public/race/trust-rock-3d.webm). Canvas = a 300×300 scene-px window centred on the rock, drawn at 2× (600×600).
// Locked orthographic camera, square to the 2D wide shot, so the mesh's silhouette at every frame is exactly the 2D rock's
// outline turned by the same spin (the hero's palms are placed on that outline). Light is fixed in the world (warm key from
// the low sun, upper right; cool sky fill from the left), so the stone visibly rolls under it.
export const TRUST_ROCK = { win: 300, px: 600 } as const;

// the 2D outline's radius at an SVG angle (ray / polygon intersection, unspun)
const outline = (th: number): number => {
  const d = [Math.cos(th), Math.sin(th)];
  let best: number = ROCK.r;
  for (let i = 0; i < ROCK_PTS.length; i++) {
    const a = ROCK_PTS[i], b = ROCK_PTS[(i + 1) % ROCK_PTS.length], e = [b[0] - a[0], b[1] - a[1]], den = d[0] * e[1] - d[1] * e[0];
    if (Math.abs(den) < 1e-9) continue;
    const u = (a[0] * e[1] - a[1] * e[0]) / den, v = (a[0] * d[1] - a[1] * d[0]) / den;
    if (u > 0 && v >= -1e-9 && v <= 1 + 1e-9) best = u;
  }
  return best;
};

// a unit sphere pushed out to the outline in x / y (the equator = the 2D silhouette, exactly) and 0.8 r deep in z, with
// rocky noise that grows away from the equator (so the silhouette never changes) + faceted flat shading + lichen tint
const makeRock = (): THREE.BufferGeometry => {
  const g = new THREE.IcosahedronGeometry(1, 5).toNonIndexed();
  const p = g.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  const base = new THREE.Color("#8f8a84"), dark = new THREE.Color("#5b5650"), moss = new THREE.Color("#6d7a5a");
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize();
    const w = outline(Math.atan2(-v.y, v.x)); // three y is up, SVG y is down
    const n = noise3D("trust-rock", v.x * 1.7, v.y * 1.7, v.z * 1.7), fine = noise3D("trust-rock-f", v.x * 5, v.y * 5, v.z * 5);
    const bump = 1 + Math.abs(v.z) * (0.1 * n + 0.03 * fine);
    p.setXYZ(i, v.x * w * bump, v.y * w * bump, v.z * ROCK.r * 0.8 * bump);
    const c = base.clone().lerp(dark, Math.max(0, -n) * 0.55 + Math.max(0, fine) * 0.2);
    const lichen = noise3D("trust-lichen", v.x * 2.3 + 4, v.y * 2.3, v.z * 2.3);
    if (lichen > 0.45) c.lerp(moss, Math.min(1, (lichen - 0.45) * 2.4) * 0.6);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};

const Ortho: React.FC = () => {
  const { camera, size } = useThree();
  const cam = camera as THREE.OrthographicCamera;
  const h = TRUST_ROCK.win / 2;
  cam.left = -h; cam.right = h; cam.top = h; cam.bottom = -h; cam.near = 1; cam.far = 2000;
  cam.position.set(0, 0, 1000); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  void size;
  return null;
};

export const TrustRock3D: React.FC = () => {
  const f = useCurrentFrame();
  const k = rockAt(f / 60);
  const geo = useMemo(makeRock, []);
  return (
    <AbsoluteFill style={{ backgroundColor: "transparent" }}>
      {k.vis && (
        <ThreeCanvas orthographic width={TRUST_ROCK.px} height={TRUST_ROCK.px} gl={{ alpha: true, premultipliedAlpha: false, antialias: true }}
          camera={{ position: [0, 0, 1000], near: 1, far: 2000 }}>
          <Ortho />
          <ambientLight intensity={0.6} color="#c2b6c4" />
          <directionalLight position={[420, 520, 600]} intensity={2.1} color="#ffe0c2" />
          <directionalLight position={[-600, 150, 300]} intensity={0.7} color="#8fa4cc" />
          <mesh geometry={geo} rotation={[0, 0, (-k.spin * Math.PI) / 180]}>
            <meshStandardMaterial vertexColors flatShading roughness={0.93} metalness={0} />
          </mesh>
        </ThreeCanvas>
      )}
    </AbsoluteFill>
  );
};
