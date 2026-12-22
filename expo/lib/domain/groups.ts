export type GroupingBy = "size" | "count";

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** How many groups `total` students make: `n` groups, or groups of at least `n` students so that nobody is left alone. */
export function groupCount(total: number, by: GroupingBy, n: number): number {
  if (total === 0) return 0;
  const wanted = Math.max(1, Math.floor(n));
  return Math.max(1, Math.min(total, by === "count" ? wanted : Math.floor(total / wanted)));
}

/**
 * Splits students into random groups whose sizes differ by one at most.
 * By size, the students left over join the other groups instead of forming a smaller one.
 */
export function makeGroups(studentIds: readonly string[], by: GroupingBy, n: number, random: () => number = Math.random): string[][] {
  const count = groupCount(studentIds.length, by, n);
  const groups: string[][] = Array.from({ length: count }, () => []);
  shuffle(studentIds, random).forEach((id, i) => groups[i % count].push(id));
  return groups;
}
