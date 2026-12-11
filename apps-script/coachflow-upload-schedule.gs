/**
 * CoachFlow Studio — YouTube uploader schedule, 4 videos a day (owner, Dec 11 2026).
 *
 * PASTE THIS INTO YOUR EXISTING YOUTUBE UPLOADER PROJECT (script.google.com, the channel account), as a new file next to
 * your uploader code. It does not upload anything itself and does not change your uploader code: it only moves the
 * uploader's time trigger from every 4 hours to 4 fixed times a day, about one hour after each render:
 *
 *   render (GitHub)   03:00   09:00   15:00   21:00 PKT
 *   in Drive by       ~03:45  ~09:45  ~15:45  ~21:45 PKT (the "CoachFlow Drive delivery" script, every 15 minutes)
 *   upload            04:08   10:08   16:08   22:08 PKT  ← these triggers (Google runs each within ±15 minutes)
 *
 * HOW (2 minutes): + (Add a file) → Script → name it "upload-schedule" → paste this file → Save → choose
 * `useFourUploadsADay` in the toolbar → Run → read the log. It finds your uploader's current timer by itself. If the log
 * says it can't tell which function uploads, type that function's name into UPLOAD_FUNCTION below and run it again.
 * To check: Triggers (alarm clock icon) should list 4 "Day timer" rows for your upload function and no "Hour timer".
 */

const UPLOAD_FUNCTION = '';            // leave empty to use the function your current timer runs, e.g. 'uploadFromDrive'
const UPLOAD_HOURS_PKT = [4, 10, 16, 22];
const UPLOAD_MINUTE = 8;
const UPLOAD_TIMEZONE = 'Asia/Karachi';

/** Replaces the uploader's time trigger(s) with 4 daily ones at 04:08 / 10:08 / 16:08 / 22:08 PKT. Safe to run again. */
function useFourUploadsADay() {
  const clocks = ScriptApp.getProjectTriggers().filter(function (t) {
    return t.getEventType() === ScriptApp.EventType.CLOCK;
  });
  let fn = UPLOAD_FUNCTION;
  if (!fn) {
    const names = clocks.map(function (t) { return t.getHandlerFunction(); })
      .filter(function (n, i, all) { return all.indexOf(n) === i; });
    if (names.length !== 1) {
      throw new Error((names.length ? 'Found timers for ' + names.join(', ') : 'Found no timer') +
                      ' — type your upload function\'s name into UPLOAD_FUNCTION at the top of this file, Save, and run again.');
    }
    fn = names[0];
  }
  clocks.filter(function (t) { return t.getHandlerFunction() === fn; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  UPLOAD_HOURS_PKT.forEach(function (h) {
    ScriptApp.newTrigger(fn).timeBased().atHour(h).nearMinute(UPLOAD_MINUTE).everyDays(1).inTimezone(UPLOAD_TIMEZONE).create();
  });
  Logger.log('Uploader "' + fn + '" now runs 4 times a day at ' + UPLOAD_HOURS_PKT.map(function (h) {
    return ('0' + h).slice(-2) + ':' + ('0' + UPLOAD_MINUTE).slice(-2);
  }).join(' / ') + ' PKT (±15 min). Old timer(s) removed.');
}
