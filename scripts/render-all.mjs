// Renders every video in scripts.json to output/<id>.mp4 and writes output/captions.md
// Usage: node scripts/render-all.mjs            (all videos)
//        node scripts/render-all.mjs id1 id2    (only these ids)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const root = process.cwd();
const { videos } = JSON.parse(fs.readFileSync(path.join(root, "scripts.json"), "utf8"));
const only = process.argv.slice(2);
const list = only.length ? videos.filter((v) => only.includes(v.id)) : videos;
fs.mkdirSync(path.join(root, "output"), { recursive: true });

console.log(`Bundling…`);
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts") });

for (const [i, video] of list.entries()) {
  const t0 = Date.now();
  const inputProps = { video };
  const composition = await selectComposition({ serveUrl, id: video.id, inputProps });
  const out = path.join(root, "output", `${video.id}.mp4`);
  const raw = path.join(root, "output", `${video.id}.raw.mp4`);
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 18, outputLocation: raw, inputProps, audioBitrate: "192k" });
  // Normalize loudness for TikTok/Reels (-14 LUFS) using Remotion's bundled ffmpeg; video stream is copied untouched
  execFileSync("npx", ["remotion", "ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], { stdio: "inherit" });
  fs.rmSync(raw);
  console.log(`[${i + 1}/${list.length}] ${video.id} → ${out} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}

const md = ["# Captions & hashtags", ""];
for (const v of list) {
  md.push(`## ${v.title ?? v.id}`, "", `**File:** \`${v.id}.mp4\``, "", "**Caption (copy-paste):**", "", "```", `${v.description ?? v.caption}`, "", v.hashtags.join(" "), "```", "", "**On-screen script:**", "");
  v.scenes.forEach((s, n) => md.push(`${n + 1}. ${s.text}  _(${s.caption ?? s.visual ?? ""})_`));
  md.push("", "---", "");
}
fs.writeFileSync(path.join(root, "output", "captions.md"), md.join("\n"));
console.log("Wrote output/captions.md");
