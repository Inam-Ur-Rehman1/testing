# v4 study — non-race formats (user, 2026-12-07) — STUDIED ONLY, not built

Source: a research summary the user pasted (from another assistant) after the v3 merge. View counts are as given there,
not verified here. Study the MECHANICS only — never copy the benchmark's characters, lines, titles, art or signature
payoff. Build only when the user clearly says create / make it / start.

## Why
The user wants to stop adding wheel / block / box / mountain / rope variations. These two are visually different from
every race layout (no track, no % pills, no left-to-right race).

## 1. Underdog comeback ("laughed at → keeps going → returns as the hero")
Benchmark (mechanics only): "They Laughed. He Kept Going." — MindFrame Animation, 3.72M in 3 days (as given):
https://www.youtube.com/watch?v=H-Un3CblJr4
- Beats that fit the v3 clock (≈ 19.3 s): 0:00 rejected / laughed at (fails a tryout, cut from the group) → ~0:04 the others
  relax / party while the underdog trains alone in the rain → ~0:13 slips in the mud, gets back up (= our `slip`) → ~0:17–18.3
  returns transformed and helps the same people who laughed → 0.4 s pose + 2–3 word stamp → 0.6 s prompt.
- Originality: our own setting / payoff (NOT the firefighter rescue, NOT "KEEP GOING." as the stamp, NOT "They laughed" in
  the title). One winner, 2–3 mockers, no % pills — the progress read could be a DAY counter or a training montage.
- Open questions: no-voice emotional read in 0.5 s; how the "return" reads without words; how it rotates (variants =
  setting × the comeback role) so it never repeats.

## 2. Rising-flood / closing-chamber survival
- 4 traits locked in a chamber; rising water (or closing walls) IS the progress bar / timer.
- Roles: panics and wastes energy · rages and snaps the valve handle · freezes · DISCIPLINE turns the rusty valve / opens
  the hatch at ≈ 18.3 s.
- Must look clearly different from `escape-chase` (which already has a flood hazard but is a horizontal run).
- Variants: water / sand / closing walls × hatch / valve / ladder.

## 3. "Chaotic personality contrast" (reference only)
MindsetEvolving, 2.09M (as given): https://www.youtube.com/watch?v=Oja48D9B06g — hyper-speed racer crashes, rage character
snaps the equipment, CALM never changes pace. We already have surge / rage (`rageOf`) / steady roles; the lesson is to make
the chaos bigger and the calm one visibly unchanged.

## Decisions (user, 2026-12-07, after the v3 merge)
- **Rotation (a):** rope, mountain and smart-vs-hard KEEP running (rope 60.8 % stayed to watch); just never add new wheel /
  block / box / hiking variations.
- **Who builds what (after the 1:40 PM PKT v3 check):** Codex builds Underdog Comeback + Rising-Flood Chamber from this
  note, plus the two-builder boundary in AGENTS.md / CLAUDE.md. Claude Code does #3 (bigger chaotic personality contrast)
  on the existing layouts, on its own branch. Neither touches the other's branch.
- **Underdog originality:** no firefighter, no house fire, no "They laughed" title, no "KEEP GOING." stamp. Use original
  career / team comebacks: cut from the squad / rejected → a DAY 1 → DAY 365 solo grind → returns as the captain /
  paramedic / lead engineer. It must read silently in 0.5 s through posture (slumped → upright) and lighting (cold rain →
  warm gold).
- **Registering a new layout (Claude's suggestion A, "add-only"):** Codex may ADD new lines for its layout in
  race_studio.py, RaceStudio.tsx (one import + one map entry), spec.ts (a RaceSpec field) and tests (a new test class),
  but never edit or refactor existing lines. Still to be confirmed by the user in the boundary PR.
