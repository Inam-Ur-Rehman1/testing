# Private review MP4s for Codex QA (never delivered, never merged)

This branch only carries review renders so Codex can open the exact file Claude rendered. Nothing here goes to Drive or YouTube.

| file | PR / exact head | SHA-256 | master |
|---|---|---|---|
| discipline-pr58-ba6ef4c-private-review.mp4 | PR #58 @ ba6ef4c2cd0be54e6620508da21dde410b9a0abe, slot 20261210-16 | e544561afc2712eaecd9410a69ea9b992039e95965da71302908312a3e68788e | H.264 CRF 18, bt709, yuv420p, 60 fps; audio lowpass 16 kHz → loudnorm -14 LUFS / TP -1.5 → alimiter -4 dBFS, AAC 192k 48 kHz (scripts/render-all.mjs MASTER, same as the production workflow) |
