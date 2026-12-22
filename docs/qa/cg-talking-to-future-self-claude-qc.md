# #7 cg-talking-to-future-self-claude — 7-point pre-release QC + Gate 1 / Gate 2 sign-off (Dec 22 2026)

Delivered master: GitHub run 51020712687 artifact `daily-video-cg-talking-to-future-self-claude` (mp4 34,321,535 bytes, json 356, txt 395),
in coachflow-studio Incoming at 2:45 PM PKT (Drive mp4 `1EzOOthNVman_8_fT5B3-pkZ-9Pus7pps`, json `1IhS1GICCE4ffGtJTEi4sTzK4ghMw4TSI`,
txt `1Go3yG-PMDR031O_YINUwY0iZ0x2kKikm`, the txt added by hand because the installed Apps Script saves only the pair).

| # | Check | Result |
|---|---|---|
| 1 | Dialogue vs locked script | PASS: 48/48 clips word for word (Stage 3.5, local + CI runner); Gate 1 check 302/302 on the clips, 300/302 on the master (scene 21 "It's the best" heard as "They're the best" under the music; the clip itself is exact) |
| 2 | Subtitles | PASS: word-timed from the voiced words, ≤ 2 balanced lines in the y 1470 band (no one-word widow), pale blue for the star, amber accents |
| 3 | Lip-sync | PASS: mouths driven by the per-word timings; line onsets on the master vs the fixture: 48/48 matched, constant −85 ms Whisper bias in both halves (no drift) |
| 4 | Audio | PASS: −14.0 LUFS, −3.1 dBTP, no silence > 1.5 s, AAC 196 kb/s; 2 sips with the sip sound after the kid's last word (65.77 s, 140.27 s) |
| 5 | Visual / technical | PASS: 1080×1920, 60/1 CFR, yuv420p, BT.709, 9876 frames, 164.600 s; no black or frozen frames (blackdetect / freezedetect); CoachFlow banner legible in every frame; both figures, captions and the banner inside x 100–880 (the toy cabinet and mug at x 834–976 are set dressing) |
| 6 | Metadata / delivery | PASS: trio with identical base names; zero #shorts, zero episode / build numbering; licence line commercial:apache-2.0 |
| 7 | Bug log | Pre-merge local render (fixed before release): 136–164 s star overlapped the grown-up's head → moved; 152 s "me?" widow → balanced 2-line captions; −14.7 LUFS → +0.7 dB trim; CI runner heard scene 24 "Whoa" as "well" → "Wait,". Post-release: none |

Gate 2 privacy: no reference watermark, handle, local path or debug overlay. Duplicate check: the slug is new in Incoming and Uploaded.

**Sign-off: PASS** (Claude Code, Dec 22 2026, 2:50 PM PKT).
