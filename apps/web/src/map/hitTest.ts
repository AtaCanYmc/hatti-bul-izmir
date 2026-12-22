/** Tap tolerance in CSS px: fingers miss by more than mice do (F14). */
export const HIT_RADIUS = { coarse: 24, fine: 12 } as const;

/** The candidate closest to the point, if it is within `radius` px. On a tie the earlier candidate wins. */
export function nearestWithin<T extends { x: number; y: number }>(
  point: { x: number; y: number },
  candidates: readonly T[],
  radius: number,
): T | undefined {
  const limit = radius * radius;
  let best: T | undefined;
  let bestDist = Infinity;
  for (const c of candidates) {
    const d = (c.x - point.x) ** 2 + (c.y - point.y) ** 2;
    if (d <= limit && d < bestDist) {
      best = c;
      bestDist = d;
    }
  }
  return best;
}
