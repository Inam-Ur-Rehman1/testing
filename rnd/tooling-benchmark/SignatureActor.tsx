import React, { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import { Bone, Matrix4, MeshStandardMaterial, Quaternion, SkinnedMesh, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Body, V3 } from "../../src/templates/race/ComfortClimb";

const vec = (x: number, y: number, z: number) => new Vector3(x, y, z);
const world = ([x, y, z]: V3) => vec(x, -y, z);
const translate = (p: Vector3) => new Matrix4().makeTranslation(p.x, p.y, p.z);
const around = (pivot: Vector3, transform: Matrix4) =>
  translate(pivot).multiply(transform).multiply(translate(pivot.clone().negate()));

// The segmented v02 rigs use rigid weights. Fit only the length axis of each
// segment to the solver, so bending a knee never scales the shoe or its sole.
function fit(a: Vector3, b: Vector3, from: Vector3, to: Vector3, width: number) {
  const axis = b.clone().sub(a), target = to.clone().sub(from);
  const up = vec(0, 1, 0);
  const axial = new Matrix4().makeScale(width, target.length() / axis.length(), width);
  const align = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(axis.normalize(), up));
  const point = new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(up, target.normalize()));
  return translate(from).multiply(point).multiply(axial).multiply(align).multiply(translate(a.clone().negate()));
}

async function loadActor(role: "hero" | "rival") {
  const { scene } = await new GLTFLoader().loadAsync(staticFile("coachflow/coachflow-" + role + "-v02.glb"));
  scene.updateMatrixWorld(true);
  const joints: { bone: Bone; bind: Matrix4 }[] = [];
  const materials = new Set<MeshStandardMaterial>();
  scene.traverse((node) => {
    if (node instanceof Bone) joints.push({ bone: node, bind: node.matrixWorld.clone() });
    if (node instanceof SkinnedMesh) {
      node.frustumCulled = false;
      node.castShadow = true;
      if (node.material instanceof MeshStandardMaterial) materials.add(node.material);
    }
  });
  if (joints.length !== 31) throw new Error("Unexpected skeleton in " + role);
  for (const material of materials) {
    if (/Teal|Coral|Graphite|Porcelain/.test(material.name)) {
      material.emissive.copy(material.color);
      material.emissiveIntensity = /Teal|Coral/.test(material.name) ? 0.65 : 0.13;
      if (role === "rival" && material.name === "CF_Graphite") material.emissiveIntensity = 0.56;
    }
  }
  function grip(side: string) {
    const socket = scene.getObjectByName("CF_Grip_" + side);
    if (!socket || socket.parent?.name !== "hand" + side) throw new Error("Missing grip on " + role);
    return socket.getWorldPosition(new Vector3());
  }
  return { scene, joints, grips: { L: grip("L"), R: grip("R") } };
}
type Rig = Awaited<ReturnType<typeof loadActor>>;

export function useSignatureCast() {
  const [cast, setCast] = useState<{ hero: Rig; comfort: Rig }>();
  const [handle] = useState(() => delayRender("Loading CoachFlow v02 characters"));
  useEffect(() => {
    let active = true;
    Promise.all([loadActor("hero"), loadActor("rival")]).then(([hero, comfort]) => {
      if (active) setCast({ hero, comfort });
    }).catch(cancelRender);
    return () => { active = false; };
  }, []);
  useEffect(() => { if (cast) continueRender(handle); }, [cast, handle]);
  return cast;
}

export function poseActor(rig: Rig, body: Body, t: number, rival: boolean, asleep = false) {
  const hip = world(body.hip), neck = world(body.neck), head = world(body.head);
  const transforms: Record<string, Matrix4> = {};
  const yaw = body.face * 0.68;
  const torso = fit(vec(0, .88, 0), vec(0, 1.30, 0), hip, neck, 128)
    .multiply(new Matrix4().makeRotationY(yaw * .55));
  transforms.pelvis = transforms.spine = transforms.chest = torso;
  transforms.neck = fit(vec(0, 1.29, 0), vec(0, 1.41, 0), neck, head.clone().lerp(neck, .53), 122);
  const angle = Math.atan2(neck.x - head.x, head.y - neck.y) * .55;
  const face = translate(head).multiply(new Matrix4().makeRotationZ(angle))
    .multiply(new Matrix4().makeRotationY(yaw)).multiply(new Matrix4().makeScale(104, 104, 104))
    .multiply(new Matrix4().makeTranslation(0, -1.65, 0));
  transforms.head = face;
  const effort = Math.min(1, body.trem * 3.3);
  const blink = asleep ? 1 : Math.max(0, 1 - Math.abs(((t + (rival ? .8 : .05)) % 3.7) - 2.2) / .085);
  transforms.mouth = face.clone().multiply(around(vec(0, 1.535, .20), new Matrix4().makeScale(1, 1 - effort * 1.65, 1)));
  for (const side of ["L", "R"] as const) {
    const s = side === "L" ? 1 : -1;
    const knee = world(body[`kn${side}`]), foot = world(body[`ft${side}`]);
    const elbow = world(body[`el${side}`]), palm = world(body[`ha${side}`]);
    const shoulder = world(body[`sh${side}`]);
    const socket = rig.grips[side];
    const wrist = palm.clone().addScaledVector(elbow.clone().sub(palm).normalize(), 8);
    const ankle = foot.clone().add(vec(0, 12, 0));
    transforms["upper_arm" + side] = fit(vec(s*.115, 1.28, 0), vec(s*.30, 1.06, 0), shoulder, elbow, 136);
    transforms["forearm" + side] = fit(vec(s*.30, 1.06, 0), vec(s*.42, .85, .015), elbow, wrist, 136);
    transforms["hand" + side] = fit(vec(s*.42, .85, .015), socket, wrist, palm, 115);
    transforms["thigh" + side] = fit(vec(s*.075, .88, 0), vec(s*.10, .49, 0), world(body[`hi${side}`]), knee, 146);
    transforms["shin" + side] = fit(vec(s*.10, .49, 0), vec(s*.12, .12, 0), knee, ankle, 141);
    transforms["foot" + side] = translate(ankle).multiply(new Matrix4().makeRotationY(body.face * Math.PI / 2))
      .multiply(new Matrix4().makeScale(100, 100, 100)).multiply(new Matrix4().makeTranslation(-s*.12, -.12, 0));
    transforms["eye" + side] = face.clone().multiply(around(vec(0, 1.653, .19), new Matrix4().makeScale(1, 1 - .95 * blink, 1)));
    transforms["brow" + side] = face.clone().multiply(around(vec(s*.09, 1.74, .19), new Matrix4().makeRotationZ(s * effort * .33)));
  }
  // Scene traversal is parent first. Solve local matrices from absolute targets
  // every frame, so the same pose is produced for seeks and parallel renders.
  for (const { bone, bind } of rig.joints) {
    const target = transforms[bone.name];
    if (!target) continue;
    bone.matrixAutoUpdate = false;
    bone.matrix.copy(bone.parent!.matrixWorld).invert().multiply(target).multiply(bind);
    bone.updateMatrixWorld(true);
  }
}

export const SignatureActor: React.FC<{ rig: Rig; body: Body; t: number; rival?: boolean; asleep?: boolean }> = ({ rig, body, t, rival = false, asleep }) => {
  poseActor(rig, body, t, rival, asleep);
  return <primitive object={rig.scene} dispose={null} />;
};
