/**
 * CoachFlow trend scout (Claude Code, 2026-12-07) — a FREE daily list of viral niche Shorts for Gemini's brief.
 *
 * Runs in the owner's Google account as its own Apps Script project (separate from "CoachFlow Drive delivery").
 * Uses the built-in YouTube advanced service (Services → + → YouTube Data API v3) — no API key, nothing in the repo.
 * Once a day: search.list per keyword (100 units each) + one videos.list per keyword (1 unit) ≈ 606 of the free
 * 10,000 units/day. Keeps Shorts (≤ 180 s) uploaded in the last 30 days with ≥ 500K views and writes the EXACT API
 * numbers into the "Trends" sheet — one row per video, refreshed every day, sorted by views per day. Nothing estimated.
 *
 * Setup (once): paste this file into a new Apps Script project, add the YouTube Data API v3 service, run setup().
 */
const SCOUT = {
  keywords: ["stickman race", "who escapes stickman", "discipline vs motivation", "stickman elimination challenge",
             "stickman survival", "motivation vs discipline vs obsession"],
  // niche guard: the title must read like a trait contest / mindset story, and never a game / art / unrelated clip
  niche: /\b(vs|who|discipline|motivation|obsession|mindset|ego|haters?|escape[sd]?|survive[sd]?|race)\b/i,
  offNiche: /\b(minecraft|roblox|fortnite|bedwars?|gta|drawing|draw|art|compilation|tutorial|asmr|job|business|money|prank)\b/i,
  days: 30,            // uploaded in the last 30 days
  minViews: 500000,    // proven viral only
  maxSeconds: 180,     // YouTube Shorts length limit
  sheetName: "Trends",
  header: ["Views/day", "Views", "Likes", "Like rate", "Title", "Channel", "Uploaded", "Seconds", "Link", "Keyword",
           "First seen", "Checked at"],
};

function setup() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty("SHEET_ID")) {
    const ss = SpreadsheetApp.create("CoachFlow Trend Scout");
    props.setProperty("SHEET_ID", ss.getId());
  }
  ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === "scoutTrends").forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("scoutTrends").timeBased().everyDays(1).atHour(8).create(); // 08:00 in the project's time zone
  scoutTrends();
  Logger.log("Trend scout ready: " + SpreadsheetApp.openById(props.getProperty("SHEET_ID")).getUrl());
}

/** ISO 8601 duration (PT1M5S) → seconds. */
function isoSeconds_(d) {
  const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(d || "");
  return m ? (+(m[1] || 0)) * 86400 + (+(m[2] || 0)) * 3600 + (+(m[3] || 0)) * 60 + (+(m[4] || 0)) : Infinity;
}

/** The qualifying videos for every keyword (one entry per video, first keyword that found it). */
function collect_(now) {
  const after = new Date(now.getTime() - SCOUT.days * 86400000).toISOString();
  const found = {};
  SCOUT.keywords.forEach((kw) => {
    const search = YouTube.Search.list("id", { q: kw, type: "video", videoDuration: "short", order: "viewCount",
      publishedAfter: after, maxResults: 50, safeSearch: "strict" });
    const ids = (search.items || []).map((i) => i.id.videoId).filter((id) => id && !found[id]);
    if (!ids.length) return;
    const vids = YouTube.Videos.list("snippet,statistics,contentDetails", { id: ids.join(",") });
    (vids.items || []).forEach((v) => {
      const views = +(v.statistics.viewCount || 0), likes = v.statistics.likeCount == null ? "" : +v.statistics.likeCount;
      const secs = isoSeconds_(v.contentDetails.duration), up = new Date(v.snippet.publishedAt);
      if (views < SCOUT.minViews || secs > SCOUT.maxSeconds || now - up > SCOUT.days * 86400000) return;
      if (!SCOUT.niche.test(v.snippet.title) || SCOUT.offNiche.test(v.snippet.title)) return;
      const age = Math.max((now - up) / 86400000, 1 / 24); // days, at least one hour
      found[v.id] = [Math.round(views / age), views, likes, likes === "" ? "" : +(likes / views).toFixed(4), v.snippet.title,
        v.snippet.channelTitle, v.snippet.publishedAt, secs, "https://www.youtube.com/shorts/" + v.id, kw];
    });
  });
  return found;
}

function scoutTrends() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const now = new Date(), stamp = now.toISOString();
    const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("SHEET_ID"));
    const sh = ss.getSheetByName(SCOUT.sheetName) || ss.insertSheet(SCOUT.sheetName);
    const old = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, SCOUT.header.length).getValues() : [];
    const firstSeen = {};
    old.forEach((r) => { firstSeen[r[8]] = r[10]; });
    const found = collect_(now);
    // refreshed videos get today's numbers; videos no longer returned keep their last checked row (Checked at shows when)
    const rows = {};
    old.filter((r) => SCOUT.niche.test(r[4]) && !SCOUT.offNiche.test(r[4])).forEach((r) => { rows[r[8]] = r; }); // drops old off-niche rows too
    Object.keys(found).forEach((id) => { const r = found[id]; rows[r[8]] = r.concat([firstSeen[r[8]] || stamp, stamp]); });
    const out = Object.keys(rows).map((k) => rows[k]).sort((a, b) => b[0] - a[0]);
    sh.clearContents();
    sh.getRange(1, 1, 1, SCOUT.header.length).setValues([SCOUT.header]);
    if (out.length) sh.getRange(2, 1, out.length, SCOUT.header.length).setValues(out);
    sh.setFrozenRows(1);
    Logger.log(`Trend scout: ${Object.keys(found).length} qualifying Shorts today, ${out.length} rows in the sheet.`);
  } finally {
    lock.releaseLock();
  }
}
