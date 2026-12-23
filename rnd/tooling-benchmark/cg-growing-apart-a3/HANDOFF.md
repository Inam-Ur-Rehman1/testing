# Growing Apart

## Account 3 animated revision · December 23

04 · The lamplit stepwell. Shifting light crosses the stairs while the floating lamps bob, their flames flicker and reflected highlights break into moving ripples.

The included JPEG is an identity and composition reference only. The rendered scene uses procedural layers. The shared SVG redraw preserves the swept hair on A and the curls on B. Each has a mobile hip, breathing torso, separate head and jaw, jointed shoulder, elbow, wrist and fingers. The active jaw follows the measured voice envelope only inside the matching speaker's recorded window. Word onsets accent hand movement. Listeners shift their weight and nod near phrase endings. No captions, signage or overlays.

## Gate 1 evidence

See contact.jpg for the squeeze, release and embrace. Hands meet by 1.58 s and release by 5.52 s. The offer at 61.18 s gets a response at 64.45 s. Both lean in and wrap arms at the 65.68 s fabric cue.

Run python3 motion_test.py for the isolated poses and per-turn checks in motion-proof.png and motion-proof.json. The sheet alternates A and B at peak speech without camera motion. Run python3 preview.py to check review-only.mp4 and regenerate proof.jpg. This 360×640 preview has 4080 frames at 60 fps. The unchanged approved AAC measures -14.02 LUFS and -4.24 dBTP. The source transcript covers 146 words. Keep the staged audio and metadata intact.

## Dot 3 independent Gate 2

Use Python 3, cairocffi, NumPy, Pillow and FFmpeg with libx264. In a clean checkout run

    sha256sum -c SHA256SUMS
    python3 motion_test.py
    python3 film.py cg-growing-apart-a3.mp4
    python3 check.py cg-growing-apart-a3.mp4

Check full HD, frame cadence, color, audio packet identity, independent speech recognition, mix and synchronization. Inspect jaw and hand motion at the timestamps in timing.json, speaker switches, listener reactions, silhouette edges, atmospheric motion and metadata. Log failures with timestamps. Only on independent PASS, check duplicates and use [two person convo](https://drive.google.com/drive/folders/1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41). Return the held TXT, JSON and revised MP4 at their original IDs, preserving the approved metadata. Verify parent, sizes and SHA-256 and record links in Section 5. Keep Parents held. Never deliver the preview.
