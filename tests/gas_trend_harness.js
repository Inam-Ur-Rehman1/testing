// Runs apps-script/coachflow-trend-scout.gs against mocked Apps Script services (used by tests/test_workflow_guards.py).
const fs = require("fs"), vm = require("vm");
const [gsFile] = process.argv.slice(2);
const NOW = Date.parse("2026-12-07T12:00:00Z"), day = 86400000, iso = (d) => new Date(NOW - d * day).toISOString();
const VIDS = {
  a: { title: "Discipline vs Ego: Who Escapes?", views: 3000000, likes: 60000, dur: "PT45S", up: iso(3) },   // keep: viral, fresh, short
  b: { views: 400000, likes: 9000, dur: "PT30S", up: iso(2) },     // drop: under 500K
  c: { views: 9000000, likes: 1, dur: "PT12M", up: iso(5) },       // drop: not a Short
  f: { title: "MINECRAFT STICKMAN BEDWAR", views: 9000000, likes: 5, dur: "PT50S", up: iso(4) }, // drop: off-niche
  d: { views: 2000000, likes: 30000, dur: "PT1M10S", up: iso(40) }, // drop: older than 30 days
  e: { title: "Motivation vs Obsession race", views: 800000, likes: null, dur: "PT58S", up: iso(10) },    // keep: likes hidden → blank, never invented
};
const calls = { search: 0, videos: 0 }, sheet = { rows: [] }, props = { SHEET_ID: "s1" };
const sh = { getLastRow: () => sheet.rows.length, getRange: (r, c, n, m) => ({ getValues: () => sheet.rows.slice(r - 1, r - 1 + n),
  setValues: (v) => { v.forEach((row, i) => { sheet.rows[r - 1 + i] = row; }); } }), clearContents: () => { sheet.rows = []; }, setFrozenRows: () => {} };
const ctx = {
  Date: class extends Date { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } },
  Logger: { log: () => {} }, Math, JSON, Object,
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
  SpreadsheetApp: { openById: () => ({ getSheetByName: () => sh, insertSheet: () => sh }) },
  YouTube: {
    Search: { list: (part, o) => { calls.search++; calls.opts = o; return { items: Object.keys(VIDS).map((id) => ({ id: { videoId: id } })) }; } },
    Videos: { list: (part, o) => { calls.videos++; return { items: o.id.split(",").map((id) => ({ id, snippet: { title: VIDS[id].title || "Who wins " + id, channelTitle: "C", publishedAt: VIDS[id].up },
      statistics: { viewCount: String(VIDS[id].views), ...(VIDS[id].likes == null ? {} : { likeCount: String(VIDS[id].likes) }) }, contentDetails: { duration: VIDS[id].dur } })) }; } },
  },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(gsFile, "utf8"), ctx);
vm.runInContext("scoutTrends(); scoutTrends();", ctx); // a second day must not duplicate rows
console.log(JSON.stringify({ calls, header: sheet.rows[0], rows: sheet.rows.slice(1) }));
