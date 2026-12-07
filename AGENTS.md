# CoachFlow Studio — agent instructions

## Two-Builder Boundary

- **Daily brief first:** Before every future task, read the latest brief and active queue in [CoachFlow Daily Brief & Viral Log](https://docs.google.com/document/d/1rhfjC-bjmEg5LJzuvYAsvNUypUsuKtpTuxXk_FgM9Zw/edit). If Google Drive cannot be accessed directly, ask the owner to paste the latest brief before editing any code. Treat benchmark metrics as supplied research unless independently verified.

- **Codex** owns new non-race story/survival scenes, their dedicated helpers/tests/examples/assets, and this boundary in `AGENTS.md` and `CLAUDE.md`. Current assignments: Underdog Comeback and Rising-Flood Chamber. Minimal top-level registration in `src/Root.tsx`, `src/Video.tsx`, `src/types.ts`, and `src/timing.ts` is allowed; do not refactor unrelated behavior.
- **Claude Code** owns the core Remotion engine/physics, `RaceStudio.tsx`, `ik.ts`, `zones.ts`, `spec.ts`, `scripts/race_studio.py`, `auto-generate-daily.py`, audio mastering, workflows, and existing v3 templates. Codex must not edit those files. Claude must not rebuild Codex-assigned scenes or edit Codex's branch. Automatic production rotation/integration remains Claude-owned.
- **Both** fetch latest `main` before starting, use separate branches/PRs, never edit the other's branch, and update from latest `main` before merging. Merge only when the owner explicitly says **"merge"**. Keep the repository private. Do not force-push `main`.
- Keep boundary text identical in both files. Preserve the other builder's separate documentation blocks. If registration requires protected-file changes, provide an integration handoff instead of crossing ownership.
- New scenes are silent, original, 1080x1920 at 60 fps, ~19.3 s, with HUD y=220..360, action y>=430 and key content x=100..880. No voice, handles, watermarks, brand cards, race tracks or percentage pills. Show every functional material from frame 0 and retain moved/broken parts. Changes affect new videos only; never change delivered/uploaded videos or put test renders in Drive.
- This feature's local still renders/audits are explicitly requested by the owner. Do not trigger GitHub render workflows, spend generation credits, or deliver previews.
