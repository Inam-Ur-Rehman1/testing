# I Need To Win

The committed picture is an original 2,500-frame Three.js scene at 1080×1920, 60 fps.
The renderer samples articulated joints, wheels, hand contacts and cameras in 3D.
Frame ranges in plan.json are half-open. The family shots use the son's viewpoint
when showing both parents. No source frames, audio or third-party marks are included.

The race fixture supplies the final Adam timings. The voice array in plan.json
records the draft. The conformed clips in public/voiceovers use the commercial
Adam recording from Testing Actions run 49729652649. The commissioned backing
track is phonk-heavy-7 from public/audio/race-tracks.json. The FLAC contains the
voices, score and effects together. Play it only once.

## Local review

Use Node 22+, a C++17 compiler, FFmpeg with libx264, and the URW Base35 fonts
on Linux. In this directory run npm ci, node audit.cjs, npm test, then npm run
build to regenerate the picture. To reproduce the mix from the checked-in clips,
run python3 audio.py with NumPy and SciPy installed. The optional --conform flag
is for the original, unprocessed voice takes only.

The production path uses the existing reviewed-picture map and the Studio WAV
mix. Keep all private test renders outside Drive. Check both the untouched
picture hash and the final decoded loudness after the AAC round trip.
