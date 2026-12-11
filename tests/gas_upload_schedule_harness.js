// Runs apps-script/coachflow-upload-schedule.gs against a mocked ScriptApp (used by tests/test_workflow_guards.py).
// argv: <gs file> <JSON list of existing clock-trigger handler names> [UPLOAD_FUNCTION override]
const fs = require("fs"), vm = require("vm");
const [gsFile, existingJson, override] = process.argv.slice(2);
const logs = [], deleted = [];
let triggers = JSON.parse(existingJson).map((fn) => ({ fn, kind: "every 4h", getHandlerFunction: () => fn, getEventType: () => "CLOCK" }));
const ctx = {
  Logger: { log: (m) => logs.push(m) },
  ScriptApp: {
    EventType: { CLOCK: "CLOCK" },
    getProjectTriggers: () => triggers.slice(),
    deleteTrigger: (t) => { deleted.push(t.fn); triggers = triggers.filter((x) => x !== t); },
    newTrigger: (fn) => ({ timeBased: () => { const o = { fn };
      const b = { atHour: (h) => { o.h = h; return b; }, nearMinute: (m) => { o.m = m; return b; }, everyDays: (d) => { o.d = d; return b; },
        inTimezone: (z) => { o.z = z; return b; }, create: () => { triggers.push({ fn, kind: `day ${o.h}:${o.m} ${o.z} every ${o.d}`,
          getHandlerFunction: () => fn, getEventType: () => "CLOCK" }); } };
      return b; } }) },
  Error, JSON, Math, String,
};
vm.createContext(ctx);
let src = fs.readFileSync(gsFile, "utf8");
if (override) src = src.replace("const UPLOAD_FUNCTION = '';", `const UPLOAD_FUNCTION = '${override}';`);
vm.runInContext(src, ctx);
let error = null;
try { vm.runInContext("useFourUploadsADay();", ctx); } catch (e) { error = e.message; }
console.log(JSON.stringify({ error, deleted, triggers: triggers.map((t) => `${t.fn} ${t.kind}`), logs }));
