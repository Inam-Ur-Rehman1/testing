# AdviceStudy · builder review

Official music revision uses 37 words at 148 spoken wpm. The full Whisper Small English
decode and seven separate decodes of the checked-in stereo mix match the
locked words and captions. See whisper.json for the transcript and SHA-256.
At 00:09.08 the first mix's “And then?” was ambiguous in isolation. The
replacement “What comes next?” passes in context and in isolation.

From this directory run

```sh
python3 scripts/gate1_dialogue_check.py locked.json whisper.json
```

For final QC repeat with an independent transcript of the MP4 in the same
turns format. The checker lives inside the design directory to keep the
production scripts unchanged.

- Sound. Listened to all seven turns. Distinct voices, clear consonants,
  one listener cue under the opening question. 19.000 s, stereo 48 kHz,
  −14.0 LUFS, −3.63 dBTP. No silence over 1.5 s at −60 dBFS.
- Picture and continuity. Two figures, one room, rain, a steady lamp and
  a deliberate cut to the father's portrait at 13.20 s. No flash, stunt,
  personal details, unrelated logos, embedded links or credits.
- Rights. Original geometry, dialogue and the owner-supplied CoachFlow Official track. Kokoro synthetic
  voices and the repository's synthesized sip from generate-audio-assets.py.
  Reference footage and sound are absent from the study.
- Accessibility. High contrast English captions, one speaker per turn.
  The echo and final spoken line support the visual reveal. No separate
  descriptive audio, translations or alternate tracks.
- Metadata. Same-stem JSON and TXT accompany the source. Main must check
  the final AAC mix, playback, cuts, sync, color, metadata and complete
  delivery trio against the rendered master before release.
