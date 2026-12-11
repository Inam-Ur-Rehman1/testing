// Fails unless each tooling package is installed and its installed version equals the lockfile's (read from
// node_modules/<pkg>/package.json on disk: three's "exports" hides ./package.json from require()).
import fs from "node:fs";

const PKGS = ["@remotion/noise", "@remotion/paths", "@remotion/three", "three", "@react-three/fiber", "remotion"];
const lock = JSON.parse(fs.readFileSync("package-lock.json", "utf8")).packages;
let bad = 0;
for (const p of PKGS) {
  const want = lock[`node_modules/${p}`]?.version;
  let got;
  try { got = JSON.parse(fs.readFileSync(`node_modules/${p}/package.json`, "utf8")).version; } catch { got = undefined; }
  const ok = Boolean(want) && got === want;
  console.log(`${ok ? "OK  " : "FAIL"} ${p} installed ${got ?? "MISSING"} · lockfile ${want ?? "MISSING"}`);
  if (!ok) bad += 1;
}
process.exit(bad ? 1 : 0);
