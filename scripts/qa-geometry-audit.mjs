// Local QA-tools pilot (Codex / owner, Dec 9 2026 — NOT a production gate): a Chromium/Playwright geometry + rendered-state
// audit of one race fixture. It bundles the project at --root (any checkout, e.g. a PR's exact SHA), opens the real Remotion
// bundle at 1080×1920, seeks native 60 fps frames with Remotion's own page hooks and measures what is actually painted:
//   · text glyph boxes (DOM Range rects of the rendered text nodes) against their clipping tile and the x 100–880 column;
//   · the displayed scoreboard leader / scores against the fixture's score state (ties must never name one leader);
//   · the rotated end stamp's true outline (corner probes inside the transformed banner) against the winner's painted feet
//     (bright winner-coloured pixels, measured with the stamp hidden).
// Missing or ambiguous selectors are BLOCKED, never PASS. Evidence (report.json + annotated PNGs) stays local, in --out.
//
// Usage: node scripts/qa-geometry-audit.mjs --root <checkout> --fixture <fixture.json> [--out output/qa-audit/<tag>]
// Pilot checks (puck-target): tie 0–1.583 s · leader transitions 7.55–7.85 s and 16.55–16.85 s · winner banner 18.783–19.283 s.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ROOT = path.resolve(arg("--root", "."));
const FIXTURE = path.resolve(ROOT, arg("--fixture"));
const video = JSON.parse(fs.readFileSync(FIXTURE, "utf8"));
const r = video.race;
const OUT = path.resolve(arg("--out", `output/qa-audit/${video.id}`));
fs.mkdirSync(OUT, { recursive: true });

const { bundle } = require(path.join(ROOT, "node_modules/@remotion/bundler"));
const { selectComposition } = require(path.join(ROOT, "node_modules/@remotion/renderer"));
const { chromium } = require("playwright");

// ---- expected state, from the fixture's own layout code at --root (bundled with esbuild, like the unit tests) -----------
const esbuild = require(path.join(ROOT, "node_modules/esbuild"));
const exp = path.join(OUT, "_expected.cjs");
esbuild.buildSync({ stdin: { contents: `export { scoreAt } from "./src/templates/race/Puck.tsx";`, resolveDir: ROOT, loader: "ts" },
  outfile: exp, bundle: true, platform: "node", format: "cjs", jsx: "automatic", logLevel: "error" });
process.on("unhandledRejection", () => {}); // the bundle also loads web fonts, which Node can't fetch
const { scoreAt } = require(exp);
const N = r.racers.length;
const expectAt = (t) => { const sc = r.racers.map((_, k) => scoreAt(k, t)), m = Math.max(...sc), top = sc.filter((v) => v === m).length;
  return { scores: sc.map(String), leader: top > 1 ? null : r.racers[sc.indexOf(m)].name }; };

// ---- the real bundle, served locally ------------------------------------------------------------------------------------
const serveDir = await bundle({ entryPoint: path.join(ROOT, "src/index.ts") });
const server = http.createServer((q, s) => {
  const p = path.join(serveDir, decodeURIComponent(q.url.split("?")[0]) === "/" ? "index.html" : decodeURIComponent(q.url.split("?")[0]));
  fs.readFile(p, (e, b) => { if (e) { s.writeHead(404); s.end(); return; }
    s.writeHead(200, { "content-type": p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : "application/octet-stream" }); s.end(b); });
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/index.html`;
const comp = await selectComposition({ serveUrl: serveDir, id: "preview", inputProps: { video } });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: comp.width, height: comp.height }, deviceScaleFactor: 1 });
const props = JSON.stringify({ video });
await page.addInitScript(([p]) => { window.remotion_inputProps = p; window.remotion_initialFrame = 0; window.remotion_attempt = 0; window.remotion_audioEnabled = false;
  window.remotion_videoEnabled = true; window.remotion_logLevel = "error"; window.remotion_isMainTab = true; window.process = { env: { NODE_ENV: "production" } }; }, [props]);
await page.goto(url);
await page.waitForFunction(() => typeof window.remotion_setBundleMode === "function");
await page.evaluate(([c, p]) => window.remotion_setBundleMode({ type: "composition", compositionName: c.id, serializedResolvedPropsWithSchema: p,
  compositionDurationInFrames: c.durationInFrames, compositionFps: c.fps, compositionHeight: c.height, compositionWidth: c.width,
  compositionDefaultCodec: c.defaultCodec, compositionDefaultOutName: c.defaultOutName, compositionDefaultVideoImageFormat: c.defaultVideoImageFormat,
  compositionDefaultPixelFormat: c.defaultPixelFormat, compositionDefaultProResProfile: c.defaultProResProfile, compositionDefaultSampleRate: c.defaultSampleRate }), [comp, props]);
const seek = async (frame) => {
  await page.evaluate(([f, id]) => { window.remotion_renderReady = false; window.remotion_setFrame(f, id, 0); }, [frame, comp.id]);
  await page.waitForFunction(() => window.remotion_renderReady === true, null, { timeout: 30000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
};

// ---- in-page probes ------------------------------------------------------------------------------------------------------
// every visible text node with its glyph rects (unrounded), the element that clips/frames it and its painted opacity
const probeBoard = () => page.evaluate(({ names }) => {
  const R = (b) => ({ x0: b.left, y0: b.top, x1: b.right, y1: b.bottom });
  const textRect = (el) => { const g = document.createRange(); g.selectNodeContents(el); const rs = [...g.getClientRects()].filter((q) => q.width > 0);
    return rs.length ? { x0: Math.min(...rs.map((q) => q.left)), y0: Math.min(...rs.map((q) => q.top)), x1: Math.max(...rs.map((q) => q.right)), y1: Math.max(...rs.map((q) => q.bottom)) } : null; };
  const own = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
  const all = [...document.querySelectorAll("div")];
  const label = all.filter((d) => ["LEADS", "SCORE"].includes(own(d)) && d.parentElement && d.parentElement.children.length === 2);
  if (label.length !== 1) return { blocked: `hub label selector matched ${label.length} elements` };
  const tile = label[0].parentElement, valueEl = [...tile.children].find((c) => c !== label[0]);
  const bw = parseFloat(getComputedStyle(tile).borderLeftWidth) || 0, T = R(tile.getBoundingClientRect());
  const cells = names.map((n) => {
    const hits = all.filter((d) => own(d) === n && d.getBoundingClientRect().top < 420 && !tile.contains(d)); // not the hub's own leader name
    if (hits.length !== 1) return { name: n, blocked: `cell name selector matched ${hits.length}` };
    let c = hits[0]; while (c && !(parseFloat(getComputedStyle(c).borderLeftWidth) > 0)) c = c.parentElement;
    const val = c ? [...c.querySelectorAll("div")].find((d) => d !== hits[0] && own(d) !== "" && own(d) !== n) : null;
    return { name: n, tile: c ? R(c.getBoundingClientRect()) : null, value: val ? own(val) : null };
  });
  return { label: own(label[0]), value: own(valueEl), glyph: textRect(valueEl), tile: T, inner: { x0: T.x0 + bw, y0: T.y0 + bw, x1: T.x1 - bw, y1: T.y1 - bw }, cells };
}, { names: r.racers.map((x) => x.name) });

// the stamp banner's true (rotated) outline: four zero-size probes pinned to the banner's border-box corners
const probeStamp = (hide) => page.evaluate(({ words, hide }) => {
  const spans = [...document.querySelectorAll("div,span")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && words.includes(n.textContent.trim())));
  const roots = new Set(); spans.forEach((s) => { let e = s; while (e && !/rotate|matrix/.test(e.style.transform || "")) e = e.parentElement; if (e) roots.add(e); });
  if (roots.size !== 1) return { blocked: `stamp root selector matched ${roots.size}` };
  const root = [...roots][0], box = [...root.children].find((c) => parseFloat(getComputedStyle(c).borderTopWidth) > 0);
  if (!box) return { blocked: "stamp banner box not found" };
  if (hide) { root.dataset.qaHidden = "1"; root.style.visibility = "hidden"; return { hidden: true }; }
  const pts = [["0", "0"], ["100%", "0"], ["100%", "100%"], ["0", "100%"]].map(([l, t]) => {
    const p = document.createElement("div"); p.style.cssText = `position:absolute;left:${l};top:${t};width:0;height:0;margin:0;border:0;padding:0`;
    box.appendChild(p); const b = p.getBoundingClientRect(); p.remove(); return [b.left, b.top]; });
  return { poly: pts, top: Math.min(...pts.map((q) => q[1])) };
}, { words: r.stamp.split(/\s+/), hide });
const unhide = () => page.evaluate(() => document.querySelectorAll("[data-qa-hidden]").forEach((e) => { e.style.visibility = ""; delete e.dataset.qaHidden; }));

// the winner's lowest painted pixel in its lane (bright winner colour), measured on a screenshot with the stamp hidden
const lane = (() => { const w = r.racers.findIndex((x) => x.winner); return [{ l: 116, r: 355 }, { l: 380, r: 619 }, { l: 644, r: 875 }][w]; })();
const winRGB = r.racers.find((x) => x.winner).color.split(",").map(Number);
const canvasPage = await browser.newPage();
const feetBottom = async () => {
  const png = await page.screenshot({ clip: { x: lane.l, y: 1100, width: lane.r - lane.l, height: 400 } });
  return canvasPage.evaluate(async ([b64, rgb, x0, y0]) => {
    const im = new Image(); im.src = `data:image/png;base64,${b64}`; await im.decode();
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d"); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let ymax = -1, xs = [];
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4;
      if (Math.abs(d[i] - rgb[0]) < 40 && Math.abs(d[i + 1] - rgb[1]) < 45 && d[i + 2] < rgb[2] + 90 && d[i] > 200) { if (y > ymax) { ymax = y; xs = [x]; } else if (y === ymax) xs.push(x); } }
    return ymax < 0 ? null : { y: y0 + ymax + 1, x0: x0 + Math.min(...xs), x1: x0 + Math.max(...xs) + 1 };
  }, [png.toString("base64"), winRGB, lane.l, 1100]);
};

const annotate = async (file, boxes) => {
  await page.evaluate((bs) => bs.forEach((b) => { const d = document.createElement("div"); d.className = "qa-ann";
    if (b.poly) { d.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:99999"; d.innerHTML = `<svg width="1080" height="1920" style="position:absolute;left:0;top:0"><polygon points="${b.poly.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${b.c}" stroke-width="3"/></svg>`; }
    else d.style.cssText = `position:fixed;left:${b.x0}px;top:${b.y0}px;width:${b.x1 - b.x0}px;height:${Math.max(1, b.y1 - b.y0)}px;outline:3px solid ${b.c};pointer-events:none;z-index:99999`;
    document.body.appendChild(d); }), boxes);
  await page.screenshot({ path: path.join(OUT, file) });
  await page.evaluate(() => document.querySelectorAll(".qa-ann").forEach((e) => e.remove()));
};

// ---- the checks ----------------------------------------------------------------------------------------------------------
const fps = comp.fps, frames = (a, b) => { const out = []; for (let f = Math.round(a * fps); f <= Math.round(b * fps); f++) out.push(f); return out; };
const results = [], push = (check, frame, status, detail) => results.push({ check, frame, t: +(frame / fps).toFixed(3), status, ...detail });
const COL = { x0: 100, x1: 880 }, CLEAR = 16;

const boardCheck = async (check, f, { leaderOnly = false } = {}) => {
  await seek(f);
  const b = await probeBoard(), e = expectAt(f / fps);
  if (b.blocked || b.cells.some((c) => c.blocked || c.value === null)) return push(check, f, "BLOCKED", { reason: b.blocked ?? b.cells.find((c) => c.blocked || c.value === null) });
  const fails = [];
  const shown = b.label === "LEADS" ? b.value : null;
  if (e.leader === null && shown !== null) fails.push(`tie (${e.scores.join("-")}) but the hub names ${shown}`);
  if (e.leader !== null && shown !== e.leader) fails.push(`hub shows ${b.label} ${b.value}, fixture leader ${e.leader}`);
  b.cells.forEach((c, i) => { if (c.value !== e.scores[i]) fails.push(`${c.name} shows ${c.value}, fixture ${e.scores[i]}`); });
  if (!leaderOnly) {
    const g = b.glyph, I = b.inner, next = b.cells[0].tile;
    if (!g) fails.push("hub value has no painted glyphs");
    else {
      if (g.x0 < I.x0 || g.x1 > I.x1) fails.push(`hub glyphs x ${g.x0.toFixed(2)}–${g.x1.toFixed(2)} leave the tile's inner x ${I.x0.toFixed(2)}–${I.x1.toFixed(2)}`);
      if (g.x0 < COL.x0 || g.x1 > COL.x1) fails.push(`hub glyphs leave the x 100–880 column`);
      if (next && g.x1 > next.x0) fails.push(`hub glyphs reach x ${g.x1.toFixed(2)}, past the ${b.cells[0].name} card's left edge ${next.x0.toFixed(2)}`);
    }
  }
  push(check, f, fails.length ? "FAIL" : "PASS", { shown: `${b.label} ${b.value}`, expected: e.leader ?? "TIED", scores: b.cells.map((c) => c.value), glyph: b.glyph, inner: b.inner, fails });
  if (fails.length && !results.some((x) => x.check === check && x.png)) { results.at(-1).png = `${check}-${f}.png`; await annotate(`${check}-${f}.png`, [{ ...b.inner, c: "#22d3ee" }, ...(b.glyph ? [{ ...b.glyph, c: "#ef4444" }] : []), ...(b.cells[0].tile ? [{ ...b.cells[0].tile, c: "#a3e635" }] : [])]); }
};

for (const f of frames(0, 1.583)) await boardCheck("tie-hud", f, { leaderOnly: false });
for (const f of [...frames(7.55, 7.85), ...frames(16.55, 16.85)]) await boardCheck("leader-transition", f);
for (const f of frames(18.783, Math.min(19.283, (comp.durationInFrames - 1) / fps))) {
  await seek(f);
  const s = await probeStamp(false);
  if (s.blocked) { push("winner-banner", f, "BLOCKED", { reason: s.blocked }); continue; }
  await probeStamp(true); const feet = await feetBottom(); await unhide();
  if (!feet) { push("winner-banner", f, "BLOCKED", { reason: "winner feet not found in its lane" }); continue; }
  // the banner outline's lowest top edge over the feet's x span (rotated: use the polygon's top edge at those x)
  const [a, b2] = [s.poly[0], s.poly[1]], yAt = (x) => a[1] + ((b2[1] - a[1]) * (x - a[0])) / (b2[0] - a[0]);
  const top = Math.min(yAt(feet.x0), yAt(feet.x1)), gap = top - feet.y;
  const status = gap >= CLEAR ? "PASS" : "FAIL";
  push("winner-banner", f, status, { feet, bannerTopUnderFeet: top, gap, poly: s.poly, fails: status === "FAIL" ? [`banner top ${top.toFixed(2)} is ${gap.toFixed(2)} px below the feet (need ≥ ${CLEAR})`] : [] });
  if (!results.some((x) => x.check === "winner-banner" && x.png) && (status === "FAIL" || f === Math.round(18.783 * fps))) {
    results.at(-1).png = `winner-banner-${f}.png`;
    await annotate(`winner-banner-${f}.png`, [{ poly: s.poly, c: "#ef4444" }, { x0: feet.x0, x1: feet.x1, y0: feet.y - 2, y1: feet.y, c: "#22d3ee" }]);
  }
}
await browser.close(); server.close(); fs.rmSync(exp, { force: true });

const verdict = (c) => { const xs = results.filter((x) => x.check === c); return xs.some((x) => x.status === "BLOCKED") ? "BLOCKED" : xs.some((x) => x.status === "FAIL") ? "FAIL" : "PASS"; };
const checks = Object.fromEntries(["tie-hud", "leader-transition", "winner-banner"].map((c) => [c, { verdict: verdict(c), frames: results.filter((x) => x.check === c).length,
  failing: results.filter((x) => x.check === c && x.status !== "PASS").map((x) => x.frame) }]));
const overall = Object.values(checks).some((c) => c.verdict === "BLOCKED") ? "BLOCKED" : Object.values(checks).some((c) => c.verdict === "FAIL") ? "FAIL" : "PASS";
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ video: video.id, root: ROOT, fps, overall, checks, results }, null, 2));
console.log(JSON.stringify({ overall, checks: Object.fromEntries(Object.entries(checks).map(([k, v]) => [k, `${v.verdict} (${v.frames} frames, ${v.failing.length} not passing)`])), out: OUT }, null, 1));
