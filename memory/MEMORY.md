# Memory index — coachflow-studio

Read the relevant note before building anything new. These are study notes; building needs the user's clear go-ahead
(create / make it / start).

| Note | What it holds |
|---|---|
| [day100-split-stickman-format.md](day100-split-stickman-format.md) | The "Overthinker vs Doer" DAY 1 → DAY 100 split-screen stickman format (no-voice and voiceover versions), originality rule, original metaphors, build plan — **built 2026-12-01** as the 4 viral archetypes |
| [channel-compliance-and-safe-zones.md](channel-compliance-and-safe-zones.md) | 11 metaphors, anti-repetition rotation, YouTube compliance gate, +20 % captions and the 9:16 safe window — **built 2026-12-01** |
| [viral-shorts-research.md](viral-shorts-research.md) | Viral Dark Psychology / stickman Shorts data: silent comparisons (4–13M views, 10–26 s) vs narrated Dark Psychology (1–2M views, higher like rates, 29–58 s); story > list; suggested silent-vs-voice A/B test |

## Standing user rules (short)
- "Learn / study / check" = study only; create only on a clear "create / make it / start". Act, then report.
- No handle, no @-mention, no watermark, no Part 1 / Part 2. Every video ends with a 2-line payoff that loops back into the
  hook + a 0.9 s "COACHFLOW" brand sting (user, 2026-12-02; replaced the 1.5 s "FOLLOW / FOR MORE" card).
- Music bed: no hard cut — `cinematic-rise.mp3` peaks on the payoff, plays to the last frame (videos up to 25 s) and
  fades out smoothly over the final 0.5 s of the COACHFLOW sting (user, 2026-12-02).
- Narration must sound like a real person on a studio mic: ElevenLabs **Declan Sage** (kqVT88a5QfII1HNAEPTJ, user's
  pick 2026-12-02) on **eleven_v4** {stability .32, similarity .78}; automatic fallback to eleven_multilingual_v2 with
  + style .42 + speaker boost; studio-mic finish (80 Hz HPF, +2 dB @ 180 Hz, light comp, edges trimmed only past 150 ms).
- **Licensed narration only** (user, 2026-12-02: "use only licensed"): paid ElevenLabs plan verified every run, no
  fallback voice; edge-tts removed from code + repo; unlicensed clips are re-voiced. All edge-tts videos were removed
  from Drive on 2026-12-02 (14 MP4s, incl. the 4 starters the Apps Script had already posted to YouTube).
- Scripts: creator-to-camera lines — contractions, "..." beat pauses, situation first then the term; never "Term: …".
- Daily videos use the 4 viral archetypes × 11 metaphors (see CLAUDE.md), topics ONLY from the 4 proven pillars
  (config/topic-pillars.json: overthinking vs action, consistency vs perfectionism, covert manipulation defense, social
  power & focus). Retention format (2026-12-02): hook ≤ 7 words on screen at frame 0, 35–50 words in 15–22 s, loop ending.
- Shorts / TikTok SEO sidecar (user, 2026-12-02, modelled on 10M+ stickman Shorts): title = a contrast ("Excuses vs Daily
  Habits: 100 Days") or a Why / How question with an everyday keyword — never jargon ("Present Bias") or "Problem? /
  Explained / Signs" framing; description = SEO sentence / Try this / #discipline #motivation #mindset #stickman #shorts
  (#darkpsychology for manipulation videos); tags = discipline, motivation, mindset, stickman / dark psychology, <keyword>;
  pinned_comment.
- Every script teaches one named psychology principle with an actionable takeaway and passes the compliance gate.
- All text and characters stay inside the 9:16 safe window (y 190–1560, text x 140–940).
- Timeline rows count up inside the DAY 1 → DAY 100 counter and finish on DAY 100 (user, 2026-12-02, after a "DAY 365"
  row under "DAY 100" that I had written on 2026-12-01). To fix a video already made today: daily workflow → **remake**
  (same topic, colours, camera move and file name); the owner deletes the old pair from Drive first.
- Never use Google Flow. Don't copy another creator's exact concepts or text — use the format with original ideas.
- ElevenLabs credits are OK to use where needed. The account is on the paid **Starter** plan (annual, since
  2026-12-02): commercial licence, ~37.8k credits/month (a daily video ≈ 350), Voice Library narrators usable via API.
- The GitHub repo must be private before pushing.
- Delivery = each MP4 + a matching `<video-id>.json` (title / 3-line description / 5 tags / pinned_comment — see the SEO
  rule above) to Google Drive `Video Studio/coachflow-studio`; the owner's Google Apps Script
  uploads to YouTube from there (2026-12-02). No YouTube upload from GitHub. The upload to Drive is automatic and independent: the owner's Apps Script "CoachFlow Drive delivery"
  (apps-script/coachflow-drive-delivery.gs, hourly) pulls each new daily artifact from GitHub with a read-only token —
  no chat or Claude task involved (user, 2026-12-02: "don't leave any dependency"). The YouTube uploader Apps Script
  (owner's, unchanged) posts one video a day at 7 PM and moves posted pairs into "Uploaded".
- Daily schedule: 13:37 UTC + a 16:23 UTC backup slot (GitHub dropped the first scheduled run, 2026-12-02); the
  one-a-day check makes the backup a no-op when the video already exists.
- YouTube upload is switched off **for now** (user, 2026-12-02). To bring it back, restore `scripts/upload-youtube.py`,
  the workflow upload step and `docs/youtube-setup.md` from commit `975533a`. The Drive folder is shared (Editor) with the
  owner's YouTube channel account.
