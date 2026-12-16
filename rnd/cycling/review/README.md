# Private review • I Need To Win

This commit holds the QA export only. Use the clip from this commit for review.
The production branch keeps only source assets and the verified baked picture.

From this directory on Linux or macOS with GNU coreutils, run

    cat master.part-* > cycling-who-was-he-racing-for.mp4
    sha256sum -c SHA256SUMS

Compare the final hash with the audio and video verification record in PR #97.
Do not send these files to the intake folder.
