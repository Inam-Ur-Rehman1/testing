# I Need To Win · private motion test

![Two stickmen sprint past one another](Win-stickman.gif)

[Download the four-second preview with sound](https://github.com/Inam-Ur-Rehman1/testing/raw/codex/win-stickman/rnd/win-motion/Win-stickman-preview.mp4)

The two-lane sprint tests character proportions, foot placement and headband movement. It is an original staging proposal. The reference shot list and Adam narration are pending. No production registration, publishing or schedule changes.

For Linux, install Node, FFmpeg and the URW Base 35 fonts, run `npm install --no-save @napi-rs/canvas@1.2.1` in this directory and run `bash render.sh`. Outputs go to the repository's output directory. Music comes from phonk-heavy-7, with tap and air-whoosh from public/sfx.

## Approved style and movement checks

The owner approved the stickman style in the original four-second sample on Dec 16 PKT. That sample and its GIF are preserved. The updated [phone MP4](https://github.com/Inam-Ur-Rehman1/testing/raw/codex/win-stickman/rnd/win-motion/Win-phone.mp4) uses the two runners’ individual ground contacts for sound, shadows and stride speed. The updated render script writes Win-stickman-stride.mp4 at 1080 × 1920 and Win-phone.mp4 at 540 × 960. Both use 60 fps. Run `node test.cjs` to check contacts and joint bounds.

### Source timing notes

Drive reference PLfveHG66m8 has 41.667 seconds of picture at 30 fps, equivalent to 2,500 frames at 60 fps. Only the audio was accessible for review. The following times are approximate sound transitions, with no visual actions inferred. The reference audio is excluded from the build.

| Seconds | Audible event |
| --- | --- |
| 0–5.8 | Fast, bright rhythmic opening |
| 5.8–15.5 | Sustained high tone with a descending tail |
| 15.5–18.4 | Reverb fades into short isolated chirps and ticks |
| 18.4–21.1 | Repeated short bursts |
| 21.1–24 | Rising wash of noise |
| 24–33.2 | Heavy beat returns |
| 33.2–33.8 | Brief break |
| 33.8–41.7 | Beat returns and fades at the end |

The runner setup is a motion study. Verify the original shots and ending before writing the episode or generating narration.
