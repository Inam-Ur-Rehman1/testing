Cave private QA media for exact render commit 083c223 (tree 7ba90078). Remove-before-merge: the next commit deletes this folder.
Master: cave-083c223-master.mp4, 11869359 B, SHA-256 1501cd489ed290c8adda8ab9c4022879ee59a8bd71da4e21a9ff7c0a1a348196
Rebuild: xxd -r -p cave-083c223-master.mp4.part00a.hex > m.mp4; cat cave-083c223-master.mp4.part00b cave-083c223-master.mp4.part{01..03} >> m.mp4; sha256sum m.mp4
Baked 3D layer public/race/cave-3d.mp4 at this head: SHA-256 40a259e5c4f3106668e045f41aa337124d90f1269b8ebd9e7b35ba775247beb7 (3,723 frames).
Proof frames (cave-083c223-proof-frames.png): F0 0.00 s equal start · F2394 39.9 s the choice (DETERMINATION turns back a few steps from its own exit) · F2892 48.2 s the result (the pair leave through the exit that lit as they reached it; OBSESSION stays by its lit exit).
