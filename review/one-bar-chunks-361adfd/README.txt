One Bar private QA media for exact render commit 361adfd (tree 24f95657). Remove-before-merge: the next commit deletes this folder.
Master: one-bar-361adfd-master.mp4, 31,077,452 B, SHA-256 4e5ced4476a601fb7c29f71cefa8048e2881ce350c7916a6b822ac2e3616265a
Rebuild: printf from part00a.hex (xxd -r -p), then cat part00b part01 ... part10 in order; check with sha256sum.
  xxd -r -p one-bar-361adfd-master.mp4.part00a.hex > m.mp4; cat one-bar-361adfd-master.mp4.part00b one-bar-361adfd-master.mp4.part{01..10} >> m.mp4
Baked 3D layer is unchanged since 44b5c36 (blob 200c9b49, SHA-256 5f0c3e1b6e8a6d815ffcbaef374081e4192bb64f93e1ff6e1ba0be223a50d769); its chunks are in commit 7fedd62 under review/one-bar-chunks/.
