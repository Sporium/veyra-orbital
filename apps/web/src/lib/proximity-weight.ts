/** Variable-font weight for a letter `distance` px from the pointer: 800 under it, 200 beyond `radius`. */
export function proximityWeight(distance: number, radius: number, min = 200, max = 800): number {
  const t = Math.max(0, 1 - distance / radius);
  const eased = t * t * (3 - 2 * t);
  return Math.round(min + (max - min) * eased);
}
