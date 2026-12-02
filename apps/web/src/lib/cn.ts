/** Join class names, skipping falsy values. Tailwind classes here are written conflict-free, so no merge step. */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
