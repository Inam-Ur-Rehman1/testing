// Runs apps-script/coachflow-drive-delivery.gs against mocked Apps Script services (used by tests/test_workflow_guards.py).
const fs = require("fs"), path = require("path"), vm = require("vm");
const [gsFile, artifactsJson, unzDir, scenario] = process.argv.slice(2);
const props = {}, created = [], logs = [], dispatched = [];
// runs GitHub reports since the slot began
const RUN = (status, conclusion) => ({ status, conclusion, html_url: "https://github.com/x/actions/runs/1" });
const runsInSlot = { "slot-started": [RUN("completed", "success")], "slot-running": [RUN("in_progress", null)],
  "slot-failed": [RUN("completed", "failure")], "slot-cancelled": [RUN("completed", "cancelled")] }[scenario] || [];
let triggers = [];
const blob = (name, data) => ({ _n: name, _d: data, getName: () => name, getDataAsString: () => data.toString("utf8"),
  setName(n) { this._n = n; return this; }, setContentType(t) { this._t = t; return this; } });
const folderFiles = new Set(scenario === "already-in-drive" ? ["present-bias-scale-20261202.mp4"] : []);
const it = (arr) => { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; };
const ctx = {
  Logger: { log: (m) => logs.push(m) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k === "GITHUB_TOKEN" ? "tok" : props[k] || null), setProperty: (k, v) => { props[k] = v; } }) },
  ScriptApp: { getProjectTriggers: () => triggers, deleteTrigger: () => {}, newTrigger: (fn) => ({ timeBased: () => ({ everyHours: (h) => ({ create: () => triggers.push({ fn, p: `${h}h`, getHandlerFunction: () => fn }) }),
    everyMinutes: (m) => ({ create: () => triggers.push({ fn, p: `${m}min`, getHandlerFunction: () => fn }) }) }) }) },
  DriveApp: { getFolderById: () => ({ getName: () => "coachflow-studio", getFilesByName: (n) => it(folderFiles.has(n) ? [1] : []), getFolders: () => it([{ getFilesByName: () => it([]) }]),
    createFile: (b) => { created.push([b._n, b._t]); folderFiles.add(b._n); return b; } }) },
  UrlFetchApp: { fetch: (url, opts = {}) => {
    if (url.includes("/runs?")) return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ total_count: runsInSlot.length, workflow_runs: runsInSlot }) };
    if (url.endsWith("/dispatches")) {
      if (scenario === "read-only-token") return { getResponseCode: () => 403, getContentText: () => '{"message":"Resource not accessible by personal access token"}' };
      dispatched.push(JSON.parse(opts.payload).ref);
      if (scenario === "slot-failed") runsInSlot.unshift(RUN("completed", "failure")); // the retry runs and fails too
      return { getResponseCode: () => 204 };
    }
    if (url.includes("/actions/artifacts?")) return { getResponseCode: () => 200, getContentText: () => fs.readFileSync(artifactsJson, "utf8") };
    if (url.endsWith("/zip")) return { getResponseCode: () => 302, getAllHeaders: () => ({ Location: "https://blob.example/signed" }) };
    if (url === "https://blob.example/signed") return { getBlob: () => blob("a.zip", Buffer.from("zip")) };
    throw new Error("unexpected url " + url);
  } },
  Utilities: { unzip: () => fs.readdirSync(unzDir).map((f) => blob(f, fs.readFileSync(path.join(unzDir, f)))) },
  Date, JSON, Object, RegExp, Error, Math,
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(gsFile, "utf8"), ctx);
const realNow = Date.now;
if (scenario === "fresh-day") {
  // pretend setup ran yesterday (nothing marked) and the newest artifact is today's render
  ctx.Date.now = () => new Date(JSON.parse(fs.readFileSync(artifactsJson)).artifacts[0].created_at).getTime() + 3600e3;
  vm.runInContext("deliverDailyVideo(); deliverDailyVideo();", ctx);
} else if (scenario === "setup") {
  vm.runInContext("setup(); deliverDailyVideo();", ctx);
} else if (["missed-slot", "slot-started", "slot-running", "slot-cancelled", "read-only-token"].includes(scenario)) {
  ctx.Date.now = () => Date.parse("2026-12-03T10:20:00Z"); // 20 min into the 10 UTC slot (15:00 PKT)
  vm.runInContext("deliverDailyVideo(); deliverDailyVideo();", ctx);
} else if (scenario.startsWith("at-")) {
  // "at-<ISO time>": one check at that moment with no run listed — which slot (if any) does it start?
  ctx.Date.now = () => Date.parse(scenario.slice(3));
  vm.runInContext("deliverDailyVideo();", ctx);
} else if (scenario === "slot-failed") {
  // every 15-minute check sees the same failed run: exactly one retry, then it gives up
  ctx.Date.now = () => Date.parse("2026-12-03T10:20:00Z");
  vm.runInContext("deliverDailyVideo(); deliverDailyVideo(); deliverDailyVideo();", ctx);
} else if (scenario === "fast") {
  ctx.Date.now = () => new Date(JSON.parse(fs.readFileSync(artifactsJson)).artifacts[0].created_at).getTime() + 3600e3; // pinned: never ages out
  vm.runInContext("useFastDelivery(); deliverDailyVideo();", ctx);
} else {
  ctx.Date.now = () => new Date(JSON.parse(fs.readFileSync(artifactsJson)).artifacts[0].created_at).getTime() + 3600e3;
  vm.runInContext("deliverDailyVideo();", ctx);
}
Date.now = realNow;
console.log(JSON.stringify({ scenario, created, triggers: triggers.map((t) => `${t.fn} every ${t.p}`), handled: Object.keys(props).filter((k) => k.startsWith("artifact:")).length, dispatched, logs }, null, 1));
