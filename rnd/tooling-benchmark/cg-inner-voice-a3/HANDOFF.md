# My Inner Voice Rejected Me Before They Could

## Account 3 animated revision · December 23

02 · Unfinished bridge. A flock crosses the sunrise with independent wingbeats above drifting valley fog. The two voices face one another over the gap in the speaker’s plans.

The included JPEG is an identity and composition reference only. The rendered scene uses procedural layers. The shared SVG redraw preserves the swept hair on A and the curls on B. Each has a planted hip, breathing torso, separate head and jaw, jointed shoulder, elbow, wrist and fingers. The active jaw follows the measured voice envelope only inside the matching speaker's recorded window. Word onsets accent hand movement. Listeners shift their weight and nod near phrase endings. No captions, signage or overlays.

## Gate 1 evidence

Run python3 motion_test.py for the isolated poses and per-turn checks in motion-proof.png and motion-proof.json. The sheet alternates A and B at peak speech without camera motion. Run python3 preview.py to check review-only.mp4 and regenerate proof.jpg. This 360×640 preview has 3240 frames at 60 fps. The unchanged approved AAC measures -14.00 LUFS and -4.42 dBTP. The source transcript covers 131 words. Keep the staged audio and metadata intact.

## Dot 3 independent Gate 2

Use Python 3, cairocffi, NumPy, Pillow and FFmpeg with libx264. In a clean checkout run

    sha256sum -c SHA256SUMS
    python3 motion_test.py
    python3 film.py cg-inner-voice-a3.mp4
    python3 check.py cg-inner-voice-a3.mp4

Check full HD, frame cadence, color, audio packet identity, independent speech recognition, mix and synchronization. Inspect jaw and hand motion at the timestamps in timing.json, speaker switches, listener reactions, silhouette edges, atmospheric motion and metadata. Log failures with timestamps. Only on independent PASS, check duplicates and use [two person convo](https://drive.google.com/drive/folders/1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41). Return the held TXT, JSON and revised MP4 at their original IDs, preserving the approved metadata. Verify parent, sizes and SHA-256 and record links in Section 5. Keep Parents held. Never deliver the preview.
