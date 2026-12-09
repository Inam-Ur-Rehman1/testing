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
// Pilot checks (puck-target ONLY; other layouts need their own approved assertions): tie 0–1.583 s · leader transitions
// 7.55–7.85 s and 16.55–16.85 s · winner banner 18.783–19.283 s.
// Exit codes (report.json is always written first): 0 PASS · 1 FAIL · 3 BLOCKED (missing / hidden element, missing window
// sample, wrong layout, short composition) · 2 ERROR (any unexpected runtime error — never swallowed).
// Setup (reproducible): `npm ci` in --root (Remotion 4.0.548 + esbuild from its lockfile) and Playwright PLAYWRIGHT_PIN with
// its own Chromium build: in the cloud image both are pre-installed (/opt/pw-browsers/chromium-1243); elsewhere
// `npm i --no-save playwright@1.63.0 && npx playwright install chromium`. `--chromium <path>` overrides the browser binary.
// The bundle is served on 127.0.0.1 only, from the bundle directory only (GET / HEAD; anything outside it is 403).
// report.json records the audit script SHA, the target commit SHA (+ dirty flag), the fixture path + sha256, slot, the
// scene and music seeds (labelled separately), and the runtime (node, playwright, chromium, start / end, seconds).
// Provenance (gate eligibility needs BOTH the audit tree and the target verified to a full 40-hex Git commit SHA):
//   · a clean Git checkout whose top level IS the supplied root (--root for the target; the script's own repo for the
//     audit) — verified SHA = HEAD; or
//   · a Git snapshot manifest (`--manifest <file>` target, `--audit-manifest <file>` audit), made from a clean checkout with
//     `node scripts/qa-geometry-audit.mjs --write-manifest <out.json> --root <checkout>`. It carries the raw Git commit
//     object + every tracked path / mode / sha256. The tool checks sha1(commit object) = the declared full SHA, then
//     rebuilds the Git tree hash from the files ON DISK (blob hashes, modes, nesting) and requires it to equal the commit's
//     tree — so the snapshot is complete and byte-identical to that commit, not just a matching checksum list. Any
//     mismatch, missing / extra-listed / unsafe path, unsupported mode or incomplete list = BLOCKED.
//   `--expect-target <sha>` / `--expect-audit <sha>` = the declared SHAs; recorded next to the verified SHAs, and a
//   mismatch is BLOCKED. `--gate`: anything unverified is BLOCKED; without --gate the report says gateEligible: false.
// Without --out (or before the fixture is known) report.json goes to output/qa-audit/<fixture id>/ — or
// output/qa-audit/_error/ for an early error.
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const PLAYWRIGHT_PIN = "1.63.0";
const EXIT = { PASS: 0, FAIL: 1, ERROR: 2, BLOCKED: 3 };
const started = new Date();
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
let OUT = arg("--out") ? path.resolve(arg("--out")) : null, meta = { runtime: {} }, browser, server;
const ignored = [];
const finish = (overall, extra = {}) => {
  const ended = new Date();
  Object.assign(meta.runtime, { ended: ended.toISOString(), seconds: +((ended - started) / 1000).toFixed(1) });
  if (OUT) { fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ overall, exitCode: EXIT[overall], ...meta, ignoredRejections: ignored, ...extra }, null, 2)); }
  return EXIT[overall];
};
const die = (overall, reason) => {
  console.error(`qa-geometry-audit: ${overall}: ${reason}`);
  const code = finish(overall, { reason: String(reason) });
  Promise.resolve(browser?.close()).catch(() => {}).finally(() => { server?.close(); process.exit(code); });
};
// The bundle also asks Node to load its web fonts, which can't be fetched here: only those rejections are tolerated
// (recorded in report.json); anything else — including a bad --root / --fixture — is an ERROR (exit 2), never FAIL.
// Only this exact message for a concrete bundled font URL is tolerated (Node's fetch can't resolve the bundle's relative
// /fonts/<file>.woff2 URLs); generic "fetch failed" or any other font-ish text is an ERROR.
const FONT_NOISE = /^TypeError: Failed to parse URL from \/fonts\/[\w.-]+\.(woff2?|ttf|otf)$/;
process.on("unhandledRejection", (e) => { const m = String(e?.stack ?? e), first = m.split("\n")[0].trim();
  if (FONT_NOISE.test(first)) { ignored.push(first); return; } die("ERROR", `unhandled rejection: ${m}`); });
process.on("uncaughtException", (e) => die("ERROR", `uncaught exception: ${e?.stack ?? e}`));
const halt = (overall, reason) => { OUT ??= path.resolve("output/qa-audit/_error"); die(overall, reason); return new Promise(() => {}); }; // stops here

const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const git = (dir, ...a) => { try { return execFileSync("git", ["-C", dir, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; } };
const SELF_FILE = fs.realpathSync(new URL(import.meta.url).pathname), SELF = path.dirname(SELF_FILE), AUDIT_TREE = path.resolve(SELF, "..");
const real = (d) => { try { return fs.realpathSync(d); } catch { return path.resolve(d); } };
const HEX40 = /^[0-9a-f]{40}$/;
// ---- Git object hashing (sha1 "type len\0body"), to tie a file snapshot to a commit without its .git ----------------------
const gitObj = (type, body) => crypto.createHash("sha1").update(Buffer.concat([Buffer.from(`${type} ${body.length}\0`), body])).digest();
const blobOf = (abs, mode) => gitObj("blob", mode === "120000" ? Buffer.from(fs.readlinkSync(abs)) : fs.readFileSync(abs));
const treeOf = (root, files) => {
  const top = { dirs: new Map(), files: [] };
  for (const f of files) { const parts = f.path.split("/"); let n = top;
    for (const d of parts.slice(0, -1)) { if (!n.dirs.has(d)) n.dirs.set(d, { dirs: new Map(), files: [] }); n = n.dirs.get(d); }
    n.files.push({ name: parts.at(-1), mode: f.mode, abs: path.join(root, f.path) }); }
  const hash = (n) => { const es = [...n.files.map((f) => ({ name: f.name, key: f.name, mode: f.mode, sha: blobOf(f.abs, f.mode) })),
    ...[...n.dirs].map(([d, c]) => ({ name: d, key: `${d}/`, mode: "40000", sha: hash(c) }))];
    es.sort((x, y) => Buffer.compare(Buffer.from(x.key), Buffer.from(y.key)));
    return gitObj("tree", Buffer.concat(es.flatMap((e) => [Buffer.from(`${e.mode} ${e.name}\0`), e.sha]))); };
  return hash(top).toString("hex");
};
const gitCheckout = (dir) => { const top = git(dir, "rev-parse", "--show-toplevel");
  if (!top) return { top: null, sha: null, dirty: null };
  return { top: real(top), sha: git(dir, "rev-parse", "HEAD"), dirty: !!git(dir, "status", "--porcelain", "--untracked-files=no") }; };
// --write-manifest: a Git snapshot manifest of a clean checkout's HEAD (run where .git exists; ship it with the file copy)
if (arg("--write-manifest")) {
  const dir = real(arg("--root", ".")), g = gitCheckout(dir);
  if (g.top !== dir) await halt("ERROR", `--write-manifest needs --root to be a Git top level (got ${g.top ?? "no Git checkout"})`);
  if (g.dirty) await halt("ERROR", "--write-manifest needs a clean checkout (tracked changes present)");
  const commitObject = execFileSync("git", ["-C", dir, "cat-file", "commit", g.sha]);
  const files = execFileSync("git", ["-C", dir, "ls-files", "-s", "-z"]).toString("utf8").split("\0").filter(Boolean).map((l) => {
    const [head, p] = l.split("\t"), [mode] = head.split(" "); const abs = path.join(dir, p);
    return { path: p, mode, sha256: mode === "120000" ? sha256(Buffer.from(fs.readlinkSync(abs))) : sha256(fs.readFileSync(abs)) }; });
  const m = { format: "coachflow-git-snapshot/1", commit: g.sha, commitObject: commitObject.toString("base64"), files };
  fs.writeFileSync(path.resolve(arg("--write-manifest")), JSON.stringify(m, null, 1));
  console.log(JSON.stringify({ wrote: path.resolve(arg("--write-manifest")), commit: g.sha, files: files.length }));
  process.exit(0);
}
const ROOT = path.resolve(arg("--root", "."));
if (!arg("--fixture")) await halt("ERROR", "--fixture is required");
const FIXTURE = path.resolve(ROOT, arg("--fixture"));
let fixtureText, video;
try { fixtureText = fs.readFileSync(FIXTURE, "utf8"); video = JSON.parse(fixtureText); } catch (e) { await halt("ERROR", `cannot read fixture ${FIXTURE}: ${e.message}`); }
const r = video.race;
OUT ??= path.resolve(`output/qa-audit/${video.id}`);
fs.mkdirSync(OUT, { recursive: true });

// ---- provenance + exit handling: report.json is written before every exit, and unexpected errors are never swallowed ---
// verify a Git snapshot manifest against the files under `tree`; null when none was given
const checkManifest = (file, tree, mustList) => {
  if (!file) return null;
  const raw = fs.readFileSync(path.resolve(file)), out = { file: path.resolve(file), sha256: sha256(raw), commit: null, tree: null, files: 0, verified: false, problems: [] };
  let m; try { m = JSON.parse(raw); } catch { out.problems.push("not JSON (sha256sum lists are no longer accepted: use --write-manifest)"); out.problemCount = 1; return out; }
  if (m.format !== "coachflow-git-snapshot/1") out.problems.push(`unknown format ${m.format}`);
  if (!HEX40.test(m.commit ?? "")) out.problems.push("commit is not a full 40-hex SHA");
  const obj = Buffer.from(m.commitObject ?? "", "base64");
  if (gitObj("commit", obj).toString("hex") !== m.commit) out.problems.push("sha1(commit object) ≠ declared commit");
  const treeSha = (obj.toString("utf8").match(/^tree ([0-9a-f]{40})$/m) ?? [])[1];
  if (!treeSha) out.problems.push("commit object has no tree line");
  out.commit = m.commit ?? null; out.tree = treeSha ?? null;
  const files = Array.isArray(m.files) ? m.files : []; out.files = files.length;
  const seen = new Set();
  for (const f of files) {
    const p = f.path ?? "";
    if (!p || p.startsWith("/") || p.split("/").some((x) => x === ".." || x === "." || x === "") || seen.has(p)) { out.problems.push(`unsafe or duplicate path: ${p}`); continue; }
    seen.add(p);
    if (!["100644", "100755", "120000"].includes(f.mode)) { out.problems.push(`unsupported mode ${f.mode}: ${p}`); continue; }
    const abs = path.join(tree, p);
    let st; try { st = fs.lstatSync(abs); } catch { out.problems.push(`missing: ${p}`); continue; }
    if ((f.mode === "120000") !== st.isSymbolicLink()) { out.problems.push(`type mismatch: ${p}`); continue; }
    const h = f.mode === "120000" ? sha256(Buffer.from(fs.readlinkSync(abs))) : sha256(fs.readFileSync(abs));
    if (h !== f.sha256) out.problems.push(`sha256 mismatch: ${p}`);
  }
  mustList.filter((x) => !seen.has(x)).forEach((x) => out.problems.push(`required file not in the commit: ${x}`));
  if (!out.problems.length) { const rebuilt = treeOf(tree, files); out.rebuiltTree = rebuilt;
    if (rebuilt !== treeSha) out.problems.push(`rebuilt Git tree ${rebuilt} ≠ commit tree ${treeSha} (incomplete or altered snapshot)`); }
  out.verified = out.problems.length === 0; out.problemCount = out.problems.length; out.problems = out.problems.slice(0, 20);
  return out;
};
const auditRel = path.relative(AUDIT_TREE, SELF_FILE), fixtureRel = path.relative(ROOT, FIXTURE);
let auditMan, targetMan;
try { auditMan = checkManifest(arg("--audit-manifest"), AUDIT_TREE, [auditRel]); targetMan = checkManifest(arg("--manifest"), real(ROOT), [fixtureRel, "src/templates/race/Puck.tsx"]); }
catch (e) { await halt("ERROR", `cannot read manifest: ${e.message}`); }
const provOf = (root, man, declared) => {
  const g = gitCheckout(root), problems = [];
  const gitOk = g.top === real(root) && g.dirty === false && HEX40.test(g.sha ?? "");
  if (g.top && g.top !== real(root)) problems.push(`Git top level ${g.top} is not the supplied root ${real(root)}`);
  if (man && !man.verified) problems.push(`manifest failed (${man.problemCount}): ${man.problems.slice(0, 3).join("; ")}`);
  if (gitOk && man?.verified && man.commit !== g.sha) problems.push(`manifest commit ${man.commit} ≠ checkout HEAD ${g.sha}`);
  const verifiedSha = problems.length ? null : man?.verified ? man.commit : gitOk ? g.sha : null;
  if (declared && verifiedSha && !verifiedSha.startsWith(declared.toLowerCase())) problems.push(`verified ${verifiedSha} ≠ declared ${declared}`);
  if (declared && !verifiedSha && !problems.length) problems.push(`declared ${declared} but nothing verified it (no clean Git top level, no manifest)`);
  const ok = !problems.length && !!verifiedSha;
  return { root: real(root), gitTop: g.top, gitHead: g.sha, dirty: g.dirty, declaredSha: declared ?? null, verifiedSha: ok ? verifiedSha : null,
    verifiedBy: !ok ? null : man?.verified && gitOk ? "git+manifest" : man?.verified ? "manifest" : "git", manifest: man, problems, verified: ok };
};
const pa = provOf(AUDIT_TREE, auditMan, arg("--expect-audit")), pt = provOf(ROOT, targetMan, arg("--expect-target"));
meta = {
  audit: { script: auditRel, scriptSha256: sha256(fs.readFileSync(SELF_FILE)), ...pa },
  target: { ...pt },
  provenance: { verified: pa.verified && pt.verified, gateEligible: pa.verified && pt.verified && HEX40.test(pa.verifiedSha ?? "") && HEX40.test(pt.verifiedSha ?? ""),
    gateMode: process.argv.includes("--gate"), auditSha: pa.verifiedSha, targetSha: pt.verifiedSha },
  fixture: { path: fixtureRel, sha256: sha256(fixtureText), id: video.id, layout: r?.layout,
    slot: video.slot ?? (video.id?.match(/(\d{8}-\d{2})$/) ?? [])[1] ?? null,
    seeds: { scene: r?.seed ?? video.seed ?? null, music: r?.music?.seed ?? null }, musicTrack: r?.music?.track ?? null },
  runtime: { node: process.version, playwright: null, playwrightPin: PLAYWRIGHT_PIN, chromium: null, started: started.toISOString() },
};
if (pa.problems.length || pt.problems.length) await halt("BLOCKED", `provenance check failed: ${[...pa.problems, ...pt.problems].join(" | ")}`);
if (!meta.provenance.verified) {
  if (meta.provenance.gateMode) await halt("BLOCKED", "--gate: provenance unverified (needs a clean Git top-level checkout or a verified Git snapshot manifest for BOTH the audit tree and the target)");
  console.error("warning: provenance unverified — this report is not gate-eligible (provenance.gateEligible: false)");
}
if (r?.layout !== "puck-target") await halt("BLOCKED", `pilot assertions are puck-target only; fixture layout is ${r?.layout}`);

const { bundle } = require(path.join(ROOT, "node_modules/@remotion/bundler"));
const { selectComposition } = require(path.join(ROOT, "node_modules/@remotion/renderer"));
const { chromium } = require("playwright");
meta.runtime.playwright = require("playwright/package.json").version;
if (meta.runtime.playwright !== PLAYWRIGHT_PIN) console.error(`warning: playwright ${meta.runtime.playwright}, pinned ${PLAYWRIGHT_PIN} (recorded in report.json)`);

// ---- expected state, from the fixture's own layout code at --root (bundled with esbuild, like the unit tests) -----------
const esbuild = require(path.join(ROOT, "node_modules/esbuild"));
const exp = path.join(OUT, "_expected.cjs");
esbuild.buildSync({ stdin: { contents: `export { scoreAt } from "./src/templates/race/Puck.tsx";`, resolveDir: ROOT, loader: "ts" },
  outfile: exp, bundle: true, platform: "node", format: "cjs", jsx: "automatic", logLevel: "error" });
const { scoreAt } = require(exp);
const N = r.racers.length;
const expectAt = (t) => { const sc = r.racers.map((_, k) => scoreAt(k, t)), m = Math.max(...sc), top = sc.filter((v) => v === m).length;
  return { scores: sc.map(String), leader: top > 1 ? null : r.racers[sc.indexOf(m)].name }; };

// ---- the real bundle, served locally ------------------------------------------------------------------------------------
const serveDir = await bundle({ entryPoint: path.join(ROOT, "src/index.ts") });
const BASE = fs.realpathSync(serveDir);
server = http.createServer((q, s) => {
  if (q.method !== "GET" && q.method !== "HEAD") { s.writeHead(405); s.end(); return; }
  let rel; try { rel = decodeURIComponent(new URL(q.url, "http://127.0.0.1").pathname); } catch { s.writeHead(400); s.end(); return; }
  const p = path.resolve(BASE, "." + (rel === "/" ? "/index.html" : rel));
  if (p !== BASE && !p.startsWith(BASE + path.sep)) { s.writeHead(403); s.end(); return; } // confined to the bundle directory
  fs.realpath(p, (e0, real) => { if (e0 || !(real === BASE || real.startsWith(BASE + path.sep))) { s.writeHead(e0 ? 404 : 403); s.end(); return; }
    fs.readFile(real, (e, b) => { if (e) { s.writeHead(404); s.end(); return; }
      s.writeHead(200, { "content-type": p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : "application/octet-stream" }); s.end(q.method === "HEAD" ? undefined : b); }); });
});
await new Promise((ok, ko) => { server.once("error", ko); server.listen(0, "127.0.0.1", ok); }); // loopback only, never all interfaces
const url = `http://127.0.0.1:${server.address().port}/index.html`;
const comp = await selectComposition({ serveUrl: serveDir, id: "preview", inputProps: { video } });

browser = await chromium.launch(arg("--chromium") ? { executablePath: arg("--chromium") } : {});
meta.runtime.chromium = browser.version();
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
  // painted = rendered (no display:none / visibility:hidden / opacity 0 on it or an ancestor) with a non-empty box
  const shown = (el) => !!el && el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true }) && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
  const all = [...document.querySelectorAll("div")];
  const label = all.filter((d) => ["LEADS", "SCORE"].includes(own(d)) && d.parentElement && d.parentElement.children.length === 2);
  if (label.length !== 1) return { blocked: `hub label selector matched ${label.length} elements` };
  const tile = label[0].parentElement, valueEl = [...tile.children].find((c) => c !== label[0]);
  if (!shown(tile) || !shown(label[0]) || !shown(valueEl)) return { blocked: "hub tile, label or value is not painted (hidden, transparent or zero-size)" };
  const bw = parseFloat(getComputedStyle(tile).borderLeftWidth) || 0, T = R(tile.getBoundingClientRect());
  const cells = names.map((n) => {
    const hits = all.filter((d) => own(d) === n && d.getBoundingClientRect().top < 420 && !tile.contains(d)); // not the hub's own leader name
    if (hits.length !== 1) return { name: n, blocked: `cell name selector matched ${hits.length}` };
    if (!shown(hits[0])) return { name: n, blocked: `cell name ${n} is not painted` };
    let c = hits[0]; while (c && !(parseFloat(getComputedStyle(c).borderLeftWidth) > 0)) c = c.parentElement;
    const val = c ? [...c.querySelectorAll("div")].find((d) => d !== hits[0] && own(d) !== "" && own(d) !== n) : null;
    if (val && !shown(val)) return { name: n, blocked: `cell value for ${n} is not painted` };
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
  if (!hide && !(box.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box.getBoundingClientRect().width > 0)) return { blocked: "stamp banner is not painted" };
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
// every window must be sampled in full: a composition too short for a window is BLOCKED, never silently trimmed
const WINDOWS = { "tie-hud": [[0, 1.583]], "leader-transition": [[7.55, 7.85], [16.55, 16.85]], "winner-banner": [[18.783, 19.283]] };
const lastFrame = comp.durationInFrames - 1;
const short = Object.entries(WINDOWS).flatMap(([c, ws]) => ws.filter(([, b]) => Math.round(b * fps) > lastFrame).map(([a, b]) => `${c} ${a}–${b} s`));
if (short.length) await halt("BLOCKED", `composition ends at frame ${lastFrame} (${(lastFrame / fps).toFixed(3)} s); unsampled window(s): ${short.join(", ")}`);
for (const f of frames(18.783, 19.283)) {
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
await browser.close(); browser = null; server.close(); fs.rmSync(exp, { force: true });

const verdict = (c) => { const xs = results.filter((x) => x.check === c); return xs.some((x) => x.status === "BLOCKED") ? "BLOCKED" : xs.some((x) => x.status === "FAIL") ? "FAIL" : "PASS"; };
const checks = Object.fromEntries(["tie-hud", "leader-transition", "winner-banner"].map((c) => [c, { verdict: verdict(c), frames: results.filter((x) => x.check === c).length,
  failing: results.filter((x) => x.check === c && x.status !== "PASS").map((x) => x.frame) }]));
// a missing window sample (a frame the window should cover with no result) is BLOCKED
const missing = Object.entries(WINDOWS).flatMap(([c, ws]) => { const want = ws.flatMap(([a, b]) => frames(a, b)), got = new Set(results.filter((x) => x.check === c).map((x) => x.frame));
  return want.filter((f) => !got.has(f)).map((f) => `${c}@${f}`); });
if (missing.length) checks.sampling = { verdict: "BLOCKED", frames: 0, failing: missing };
const overall = Object.values(checks).some((c) => c.verdict === "BLOCKED") ? "BLOCKED" : Object.values(checks).some((c) => c.verdict === "FAIL") ? "FAIL" : "PASS";
const code = finish(overall, { video: video.id, fps, checks, results });
console.log(JSON.stringify({ overall, exitCode: code, audit: meta.audit.verifiedSha, target: meta.target.verifiedSha, provenance: meta.provenance, checks: Object.fromEntries(Object.entries(checks).map(([k, v]) => [k, `${v.verdict} (${v.frames} frames, ${v.failing.length} not passing)`])), out: OUT }, null, 1));
process.exit(code);
