# The emergency contact form

Scene 06 is the complete owner-supplied water tower photograph (Drive 1FtE6Sy-jfK2zhuloKv-N4wxQKCUvcp9k). Preserve both silhouettes and the lamp. No text is rendered. The caption field exists only for speech verification.

The six acts follow the erased name, the relationship box, the dog video, the bakery bench, the city and the reciprocal invitation. The friends remain seated throughout. The optical move preserves hand positions and contact with the platform. A silent viewing conveys intimacy and isolation. The dialogue supplies the reversal.

## Dot 4 after speech clearance

Run from this directory with a fresh working directory. Use the approved stereo FLAC once. No extra audio layers.

    out=$(mktemp -d)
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
