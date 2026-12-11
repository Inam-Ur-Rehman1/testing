// Proves the R&D tooling stays out of production: (1) no production source imports three / @remotion/three /
// @react-three/fiber or this folder, (2) the production bundle (src/index.ts, what every daily render ships) has no
// three.js code in it. Usage: node rnd/tooling-benchmark/check-isolation.mjs
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";

const fail = [];
const IMPORT = /from\s+["'](three|three\/.*|@remotion\/three|@react-three\/fiber)["']|require\(["'](three|@remotion\/three|@react-three\/fiber)["']\)|rnd\/tooling-benchmark/;
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (e.name === "node_modules" ? [] : walk(path.join(dir, e.name))) : [path.join(dir, e.name)]);
for (const root of ["src", "scripts"]) {
  for (const f of walk(root).filter((f) => /\.(tsx?|mjs|js|py)$/.test(f))) {
    if (IMPORT.test(fs.readFileSync(f, "utf8"))) fail.push(`${f} imports R&D tooling`);
  }
}
for (const f of walk(".github/workflows").filter((f) => !f.endsWith("tooling-rnd-check.yml"))) {
  if (fs.readFileSync(f, "utf8").includes("rnd/")) fail.push(`${f} references rnd/`);
}

const out = await bundle({ entryPoint: path.resolve("src/index.ts") });
const dir = out.startsWith("file://") ? new URL(out).pathname : out;
const js = walk(dir).filter((f) => f.endsWith(".js"));
// three.js engine code only ("ThreeCanvas" alone appears in Remotion's own studio hints, so it is not a marker).
const MARKERS = ["WebGLRenderer", "WebGLShadowMap", "react-three-fiber"];
for (const f of js) {
  const s = fs.readFileSync(f, "utf8");
  for (const m of MARKERS) if (s.includes(m)) fail.push(`production bundle ${path.basename(f)} contains "${m}"`);
}
console.log(`Checked src/ + scripts/ imports, other workflows, and ${js.length} production bundle file(s).`);
if (fail.length) { console.error(fail.join("\n")); process.exit(1); }
console.log("OK: R&D tooling is isolated from the production render path.");
