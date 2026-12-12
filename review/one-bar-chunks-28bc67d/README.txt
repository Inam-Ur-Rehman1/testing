One Bar private QA media for exact render commit 28bc67d (tree 5e733bb3). Remove-before-merge: the next commit deletes this folder.
Master: one-bar-28bc67d-master.mp4, 31,169,531 B, SHA-256 fea6432d15696603cd7eb38b7a890b73c36cd500fa9d5f40086621d19b4a8124
Rebuild: xxd -r -p one-bar-28bc67d-master.mp4.part00a.hex > m.mp4; cat one-bar-28bc67d-master.mp4.part00b one-bar-28bc67d-master.mp4.part{01..10} >> m.mp4; sha256sum m.mp4
Baked 3D layer unchanged since 44b5c36 (blob 200c9b49, SHA-256 5f0c3e1b6e8a6d815ffcbaef374081e4192bb64f93e1ff6e1ba0be223a50d769); its chunks are in commit 7fedd62 under review/one-bar-chunks/.
