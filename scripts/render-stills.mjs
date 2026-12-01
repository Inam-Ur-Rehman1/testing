// Quick visual check: renders PNG stills of a video at given seconds.
// Usage: node scripts/render-stills.mjs <video-id> 1 5 9 13
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const [id, ...secs] = process.argv.slice(2);
const { videos } = JSON.parse(fs.readFileSync("scripts.json", "utf8"));
const video = videos.find((v) => v.id === id);
const inputProps = video ? { video } : {};
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id, inputProps });
fs.mkdirSync("output/stills", { recursive: true });
for (const s of secs.length ? secs : ["1"]) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(Number(s) * composition.fps));
  const out = `output/stills/${id}-${s}s.png`;
  await renderStill({ composition, serveUrl, frame, output: out, inputProps });
  console.log(out);
}
