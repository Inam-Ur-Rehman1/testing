// Renders every video in scripts.json to output/<id>.mp4 (video files only)
// Usage: node scripts/render-all.mjs            (all videos)
//        node scripts/render-all.mjs id1 id2    (only these ids)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const root = process.cwd();
export const MASTER = "lowpass=f=16000,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.63:level=false:attack=1:release=50";
const FULL_FFMPEG = (() => {
  try {
    const f = execFileSync("ffmpeg", ["-hide_banner", "-filters"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return /\balimiter\b/.test(f) && /\blowpass\b/.test(f) && /\bloudnorm\b/.test(f);
  } catch {
    return false;
  }
})();

function masterFilter(video) {
  const trim = video.race?.master_trim_db;
  if (trim === undefined) return FULL_FFMPEG ? MASTER : "loudnorm=I=-14:TP=-1.5:LRA=11";
  // ±1.5 dB: the -4 dBFS limiter keeps a +1.5 dB trim at or under -2.5 dBFS sample peak (true peak still ≤ -2.0 dBTP)
  if (!FULL_FFMPEG || !Number.isFinite(trim) || Math.abs(trim) > 1.5) {
    throw new Error(`${video.id}: master_trim_db needs full FFmpeg and a value between -1.5 and 1.5 dB`);
  }
  // A measured trim on a reviewed fixture compensates for the single-pass master and AAC round trip.
  return `${MASTER},volume=${trim}dB`;
}
const { videos } = JSON.parse(fs.readFileSync(path.join(root, "scripts.json"), "utf8"));
const only = process.argv.slice(2);
const list = only.length ? videos.filter((v) => only.includes(v.id)) : videos;
fs.mkdirSync(path.join(root, "output"), { recursive: true });

console.log(`Bundling…`);
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts") });

for (const [i, video] of list.entries()) {
  const t0 = Date.now();
  let audioFilter = masterFilter(video);
  const inputProps = { video };
  const composition = await selectComposition({ serveUrl, id: video.id, inputProps });
  const out = path.join(root, "output", `${video.id}.mp4`);
  const raw = path.join(root, "output", `${video.id}.raw.mp4`);
  // H.264, BT.709, yuv420p (user, 2026-12-03) — the colour space phones and YouTube expect; race videos come out at 60 fps
  const picture = { "cg-20-second-rule": "cg-20-second-rule.mp4", "cg-deep-foundation": "cg-deep-foundation.mp4", "cg-the-tiny-crack": "cg-the-tiny-crack.mp4", "cg-biosphere-stress-wood": "cg-biosphere-stress-wood.mp4", "cg-office-two-coins": "cg-office-two-coins.mp4", "cg-zeigarnik-start": "cg-zeigarnik-start.mp4", "cg-parkinsons-timer": "cg-parkinsons-timer.mp4", "lift-the-gate": "lift-the-gate-3d.mp4", "cg-heavy-reps": "cg-heavy-reps.mp4", "cycling-who-was-he-racing-for": "cycling261-3d.mp4", "work-smart-over-hard": "work-smart-3d.mp4", "axe-sharpening": "axe-sharpening-3d.mp4", "underground-escape": "underground-escape.mp4", "escalator-vs-stairs": "escalator-vs-stairs-3d.mp4", "cg-drop-the-rope": "cg-drop-the-rope-3d.mp4", "cg-who-clapped-when-you-fell": "cg-who-clapped-when-you-fell-3d.mp4" }[video.id];
  if (picture) {
    if (!FULL_FFMPEG) throw new Error(`${video.id} requires full FFmpeg for its reviewed master`);
    // Keep the reviewed Work Smart gain for its approved AAC mix.
    if (video.id === "work-smart-over-hard") audioFilter = MASTER + ",volume=1.24dB";
    // All bakes include the labels and camera moves. Keep their frames and mix the Studio audio separately.
    const mix = path.join(root, "output", video.id + ".wav");
    await renderMedia({ composition, serveUrl, codec: "wav", outputLocation: mix, inputProps });
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(root, "public", "race", picture),
      "-i", mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", raw]);
    fs.rmSync(mix);
  } else {
    await renderMedia({ composition, serveUrl, codec: "h264", crf: 18, colorSpace: "bt709", pixelFormat: "yuv420p", outputLocation: raw, inputProps, audioBitrate: "192k" });
  }
  // Normalize loudness for TikTok/Reels (-14 LUFS); the video stream is copied untouched. With a full ffmpeg (the workflows
  // install one) the mix is also low-passed at 16 kHz and brick-wall limited at -4 dBFS after loudnorm: the AAC encoder
  // pushed bright synth hats up to +4.8 dBFS (2026-12-04 measurement), and this keeps every decoded peak ≤ -1 dBFS.
  // Remotion's bundled ffmpeg has no lowpass / alimiter, so it keeps the plain loudnorm. The final AAC is 256 kbps stereo
  // 48 kHz (owner master spec, Dec 22 2026, 6:25 PM PKT).
  const [bin, pre] = FULL_FFMPEG ? ["ffmpeg", []] : ["npx", ["remotion", "ffmpeg"]];
  execFileSync(bin, [...pre, "-y", "-loglevel", "error", "-i", raw, "-c:v", "copy", "-af", audioFilter, "-ar", "48000", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", out], { stdio: "inherit" });
  fs.rmSync(raw);
  console.log(`[${i + 1}/${list.length}] ${video.id} → ${out} (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
}
