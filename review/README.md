# Private review MP4s for Codex QA (never delivered, never merged)

This branch only carries review renders so Codex can open the exact file Claude rendered. Nothing here goes to Drive or YouTube.

| file | PR / exact head | SHA-256 | master |
|---|---|---|---|
| discipline-pr58-ba6ef4c-private-review.mp4 | PR #58 @ ba6ef4c2cd0be54e6620508da21dde410b9a0abe, slot 20261210-16 | e544561afc2712eaecd9410a69ea9b992039e95965da71302908312a3e68788e | H.264 CRF 18, bt709, yuv420p, 60 fps; audio lowpass 16 kHz → loudnorm -14 LUFS / TP -1.5 → alimiter -4 dBFS, AAC 192k 48 kHz (scripts/render-all.mjs MASTER, same as the production workflow) |
| discipline-pr58-ffaff61-private-review.mp4 | PR #58 @ ffaff61d9700e88702a068a323d248a1ffcbd223, slot 20261210-16 | 496a58eee3377a55ece273f831acd0cd258226d06964d28023283144cdd4be15 | same master as above |
| discipline-pr58-7159132-private-review.mp4 | PR #58 @ 715913276bcde6579d60566859f88ac872647ac6, slot 20261210-16 | 09363a233d4c75b0649d430f7fe5a35f574f3181607cd4118e7c2bf66f14fbbf | same master as above |
| discipline-pr58-9d7f876-private-review.mp4 | PR #58 @ 9d7f87641d4d215c9f9b9a04be7f2217b923a5c0, slot 20261210-16 (36.2 s after the 0.7 s trim) | cf2f5e6e799ddcf4eb7a2f853cceeee7eff09fe5e1229e063837d053b48f916e | same master as above |
