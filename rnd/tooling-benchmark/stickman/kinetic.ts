export type Shot = {
  frame: number;
  x: number;
  y: number;
  zoom: number;
  move?: "push" | "snap" | "whip";
};
type Hit = { frame: number; frames: 2 | 3 | 4; pixels: number };
export function kinetic(
  frame: number,
  shots: readonly [Shot, ...Shot[]],
  hits: readonly Hit[] = [],
  pixelsPerUnit = 1,
) {
  if (
    !(pixelsPerUnit > 0) ||
    shots.some(
      (s, i) => !(s.zoom > 0) || (i > 0 && s.frame <= shots[i - 1].frame),
    )
  )
    throw Error("Use ascending frames and positive scales");
  let a = shots[0],
    b = a;
  for (const s of shots) {
    b = s;
    if (frame < s.frame) break;
    a = s;
  }
  const t = b === a ? 0 : (frame - a.frame) / (b.frame - a.frame);
  const smooth = t * t * (3 - 2 * t);
  const pan =
    b.move === "whip"
      ? t < 0.5
        ? 16 * t ** 5
        : 1 - 16 * (1 - t) ** 5
      : smooth;
  const z = b.move === "snap" ? 1 - (1 - t) ** 5 : smooth;
  const zoom = a.zoom + (b.zoom - a.zoom) * z;
  let x = -(a.x + (b.x - a.x) * pan) * zoom,
    y = -(a.y + (b.y - a.y) * pan) * zoom;
  for (const h of hits) {
    const i = frame - h.frame;
    if (i < 0 || i >= h.frames) continue;
    const amount = (h.pixels * (1 - i / h.frames)) / pixelsPerUnit;
    x += amount * (i % 2 ? -1 : 1) * 0.8;
    y += amount * (i % 2 ? 1 : -1) * 0.6;
  }
  return { x, y, zoom };
}
