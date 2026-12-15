# EGO vs TALENT · The Lunch Bet

Private review of [PR #85](https://github.com/Inam-Ur-Rehman1/testing/pull/85) at `a2cb32f71334f35f6a1ca75a422275817ba0b99b` (tree `af2579638c9d9a43ad3cb72685a947b13a6bc791`). Keep the review files out of main and the upload folders.

## Watch the review

From this folder in a local checkout, run the following in Git Bash or Linux.

```sh
sha256sum -c SHA256SUMS &&
cat Ego.mp4.part-* > Ego-vs-Talent.mp4 &&
sha256sum -c master.sha256
```

The 25 parts reconstruct one 77,483,169-byte H.264 video with AAC audio. The cut is 40.500 seconds, 1080 × 1920, 60 fps, 2,430 frames. The full master and separate stream hashes, 21 dialogue cues and measured levels are included. The image below samples the encoded file.

![Sixteen moments from the private review](storyboard.jpg)

## Review notes

The lunch bet uses am_eric for EGO and am_liam for TALENT, with phonk-heavy-3. The two-voice version follows the scene direction in 52610f2. The drill score and later test grade are separate. The final cut widens both desks, lifts the page from its edge, clears the timer and practice-pad framing, and fills the floor under the overhead shots.

Full decode and audio audition completed. Integrated loudness was −14.05 LUFS with −2.07 dBTP. No black interval of at least 100 ms, silence of at least 250 ms below −50 dB or freeze of at least 500 ms was detected. Visual checks used sampled frames. The compressed card sweep, stylized hands and synthetic speech remain review items. No release, schedule or upload is included.
