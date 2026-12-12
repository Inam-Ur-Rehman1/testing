One Bar private QA media for exact render commit c18a1d3 (tree bc3f29f8). Remove-before-merge: the next commit deletes this folder.
Master: one-bar-c18a1d3-master.mp4, 31,166,314 B, SHA-256 c9c64bfc29b446f1ea1283742de72a007621e2513a9d0da7e4ea51082991c494
Rebuild: xxd -r -p one-bar-c18a1d3-master.mp4.part00a.hex > m.mp4; cat one-bar-c18a1d3-master.mp4.part00b one-bar-c18a1d3-master.mp4.part{01..10} >> m.mp4; sha256sum m.mp4
regrip-frames: F2436 40.6 s, F2460 41.0, F2478 41.3, F2490 41.5, F2520 42.0.
Baked 3D layer unchanged since 44b5c36 (SHA-256 5f0c3e1b6e8a6d815ffcbaef374081e4192bb64f93e1ff6e1ba0be223a50d769; chunks in 7fedd62 review/one-bar-chunks/).
