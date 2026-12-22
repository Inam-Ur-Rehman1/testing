# Losing a Father

Account 3 → Dot 3. Gate 1 review copy only. Use the 17:27 PKT six-act standard for this new script. Bittersweet. DaXZNx7o67w uses a 61-second bedside farewell and the father's legacy. This original 120-second story shows what the son will pass on through a bedtime call. No source footage, dialogue or soundtrack reused.

## Independent Gate 2
Work from this folder in a clean checkout. Requires Python 3, numpy, cairocffi, Pillow, Liberation fonts, FFmpeg with libx264 and Tesseract. Use the exact staged master.m4a. mix.flac is the lossless mix before limiting. Do not regenerate voices.

    sha256sum -c SHA256SUMS
    python3 film.py cg-losing-a-father-a3.mp4
    python3 check.py cg-losing-a-father-a3.mp4
    python3 ocr.py
    python3 scripts/gate1_dialogue_check.py script.json final-whisper.json

Generate final-whisper.json from the actual MP4 audio with a text or transcript field before the last command. Review all 7,200 frames and audio independently using Gate 2 and the eight-area matrix. Check full decode, BT.709 1080×1920 CFR60, AAC copy, sync, captions, levels, artifacts and phone readability. Log any failure with timestamp and evidence. Only on PASS and after checking duplicates, deliver matching TXT, JSON and MP4 directly to https://drive.google.com/drive/folders/1SEX4gTVVFu4t1br3KOLNeyyFArnRjT41 and post IDs, sizes and hashes in Section 5.

The renderer uses six 1,200-frame segments. Run the same command after an interruption. Completed segments are verified before reuse. The final mux copies master.m4a. Never deliver review-only.mp4 or any intermediate segment. Check the exact MP4 on mute and with sound before release, including the joins every 20 seconds.

## Gate 1

- Read dialogue.json for the six-act script and script.json for the caption and voice lock. No exact turn repeated across the five other local Account 3 script files checked, including Growing Apart and First Year Without Him.
- 0–15 s. The red recorder button introduces the son's fourth attempt to preserve his father's voice. 15–45 s. The son works nights and sends his daughter recordings too. 45–70 s. Dad suggests pairing them. The daughter has stopped listening because the bear cannot answer her.
- 70–85 s. A water sip at 74.35 s precedes Dad's admission. The son admits that starting over delays goodbye. 85–100 s. He chooses a live call during his break. 100–120 s. He will answer the difficult question and stay on the line. At 113.98 s he saves the conversation instead of a perfect performance.
- The locked two-shot keeps both reactions visible. Check the mouth envelope, tears at 81 and 101 s, straw alignment before turn 16, phone clearance, CoachFlow plaque and green save mark. No cuts or added branding.
- Full mixed-track listening pass. Kokoro US am_fenrir and am_michael, CoachFlow Official.mp3 with the original water and switch cues. Four ambiguous lines retaken. Exact 272-word Whisper, script and caption match. AAC 256 kbps target, −14.00 LUFS, −4.43 dBTP, minimum turn buffer 369 ms. SHA256SUMS includes mix.flac before limiting and the approved master.
- Review at 360×640 CFR60. Both streams begin at zero and last 120 s. Full decode and frame scan passed, 7,200 frames with identical AAC packets to master. See proof.jpg, all 47 caption cards in cards.jpg and six-frame windows in motion.jpg. The native-size render and its independent checks belong to Dot 3.

## Replacement for 9703300

Use the new master and picture together. The official track (Drive 1JFxZPNEA_jUY_HnUP2XVjaRIKjb2Qlgi, place as official.mp3 in the takes folder only for rebuilding) replaces the old bed from dry speech with a two-second equal-power loop crossfade. No changes to script, speech timing, sip or switch cues. Full two-minute MP4 listening and decode passed. Whisper beam 5 split halfway into two words (99.45%, isolated exact), beam 3 matched 272/272 and passed the unchanged dialogue checker. Both reports included.

Check tap.jpg and the phone at frames 6838–6857. The son reaches, taps on 6839 and withdraws to reveal the saved check. Native 120-frame test verified BT.709 matrix, transfer and primaries. Six new chunks are keyed to changed source and master. Verify all color tags on the final mux, listen and recheck before any delivery. Only the corrected full-size release belongs in Drive.
