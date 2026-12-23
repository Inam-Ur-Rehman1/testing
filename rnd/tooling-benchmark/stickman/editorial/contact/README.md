# The emergency contact form

Scene 06 is the complete owner-supplied water tower illustration (Drive 1FtE6Sy-jfK2zhuloKv-N4wxQKCUvcp9k). Preserve both silhouettes and the lamp. No text is rendered. The JSON caption is publishing copy only. Use bash proof.sh "$out/review.mp4" after setup for the 2 fps overview and two 60 fps excerpts.

The six acts follow the erased name, the relationship box, the dog video, the bakery bench, the city and the reciprocal invitation. The friends remain seated throughout. Two articulated profiles share a fixed seat plane. Speech envelopes drive the jaws, timed accents drive the wrists and elbows, and the other speaker nods. Independent cloud, beacon, star, window, mist and lantern layers animate over the reconstructed tank. A silent viewing conveys intimacy and isolation. The dialogue supplies the reversal.

## Dot 4 after speech clearance

Run from this directory with a fresh working directory. Use the approved stereo FLAC once. No extra audio layers.

    out=$(mktemp -d)
    npm install --prefix "$out" --no-save @napi-rs/canvas@0.1.100
    export NODE_PATH="$out/node_modules"
    cp cg-emergency-contact-a4.flac "$out/"
    bash picture.sh "$out"
    bash mux.sh "$out"

Listen through the final AAC, verify speech and picture, and check the matching JSON and TXT before delivery. Never release a draft.

## Voice rebuild

Use the grief study Kokoro assets, phonemizer and Python dependencies. Give the workspace its own speech.npy. Use the local faster-whisper small.en model directory.

    python lock.py
    node prepare.cjs
    python speech.py "$workspace"
    python clean.py "$workspace"
    python verify.py "$workspace" "$model"
    bash master.sh "$workspace" "$music"
