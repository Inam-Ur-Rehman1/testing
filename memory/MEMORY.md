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
- No handle, no @-mention, no watermark, no Part 1 / Part 2. Every video ends with a 2-line payoff + 1.5 s "FOLLOW / FOR MORE" card.
- Narration must sound like a real person on a studio mic: ElevenLabs George (JBFqnCBsd6RMkjVDRZzb), eleven_v3 with
  automatic fallback to eleven_multilingual_v2, stability .30 / similarity .75 / style .45, studio-mic finish (80 Hz HPF,
  +2 dB @ 180 Hz, light comp). No silent edge-tts fallback (2026-12-02).
- Scripts: creator-to-camera lines — contractions, "..." beat pauses, situation first then the term; never "Term: …".
- Daily videos use the 4 viral archetypes × 11 metaphors (see CLAUDE.md).
- Every script teaches one named psychology principle with an actionable takeaway and passes the compliance gate.
- All text and characters stay inside the 9:16 safe window (y 190–1560, text x 140–940).
- Never use Google Flow. Don't copy another creator's exact concepts or text — use the format with original ideas.
- ElevenLabs credits are OK to use where needed (free tier, 10,000/month ≈ 30 daily videos; no commercial license on the
  free tier; Voice Library voices need a paid plan for API use).
- The GitHub repo must be private before pushing.
- Delivery = each MP4 + a matching `<video-id>.json` (title < 70 chars incl. #shorts, 2-line description + 3–4 hashtags,
  tags shorts/psychology/mindset/<topic>) to Google Drive `Video Studio/coachflow-studio`; the owner's Google Apps Script
  uploads to YouTube from there (2026-12-02). No YouTube upload from GitHub.
- YouTube upload is switched off **for now** (user, 2026-12-02). To bring it back, restore `scripts/upload-youtube.py`,
  the workflow upload step and `docs/youtube-setup.md` from commit `975533a`. The Drive folder is shared (viewer) with the
  owner's YouTube channel account.
