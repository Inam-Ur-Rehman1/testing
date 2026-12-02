# Channel compliance, anti-repetition & 9:16 safe zones — BUILT 2026-12-01

Asked by the user (2026-12-01) to remove template / repetition risk under YouTube's Inauthentic Content policy, keep every
video advertiser-friendly, and keep text + characters clear of TikTok / Shorts / Reels overlays.

## What was built
- **11 metaphors** across the 4 archetypes (table in CLAUDE.md): stone-wheel, brick-staircase, mountain-tunnel, bridge-gap,
  maze-breakthrough · block-stack, balance-scale · rolling-timeline, seed-growth · tension-line, puppet-strings.
- **Rotation:** archetype ≠ previous, metaphor not in the last 7, palette (5 spotlight accents) not in the last 2, opening
  camera move (5) ≠ previous, hook style ≠ previous. A 33-day simulation from the current history has zero violations.
- **Compliance gate** in `scripts/auto-generate-daily.py`: inauthentic content, educational value (named principle +
  actionable insight), advertiser-friendly filter, honest metadata (3–5 hashtags), caption fit, runtime. Tests in
  `tests/test_compliance_gate.py`. Uploader sets `selfDeclaredMadeForKids=false`, `containsSyntheticMedia` from
  `YOUTUBE_SYNTHETIC_MEDIA` (default false) and refuses anything the gate did not pass. Target: the owner's own YouTube
  channel (setup: `docs/youtube-setup.md`). Drive gets only the MP4s.
- **Captions +20 %** (60 / 53 px Inter ExtraBold), ≤ 2 balanced lines, measured with real font metrics.
- **Safe window** y 190–1560, text x 140–940 (≤ 800 px), characters ≤ x 940, end card centred at y ≈ 875.
  `scripts/audit-safe-zones.py` checks it automatically (debug boxes: red = characters, green = text).

## Topic pool
35 topics (2 per day-1-to-100 metaphor, 4–5 per other metaphor) → ~33 days of runway. Add more when the generator warns
(< 8 unused). Keep principles accurate (no invented numbers; cite only well-known findings, softened).
