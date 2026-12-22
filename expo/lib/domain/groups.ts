export type GroupingBy = "size" | "count";

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** How many groups `total` students make: `n` groups, or as few groups as hold everyone with `n` students at most in each. */
export function groupCount(total: number, by: GroupingBy, n: number): number {
  if (total === 0) return 0;
  const wanted = Math.max(1, Math.floor(n));
  return Math.max(1, Math.min(total, by === "count" ? wanted : Math.ceil(total / wanted)));
}

/**
 * Splits students into random groups whose sizes differ by one at most.
 * By size, `n` is the most a group can hold: when the students do not fill every group, some groups are one smaller.
 */
export function makeGroups(studentIds: readonly string[], by: GroupingBy, n: number, random: () => number = Math.random): string[][] {
  const count = groupCount(studentIds.length, by, n);
  const groups: string[][] = Array.from({ length: count }, () => []);
  shuffle(studentIds, random).forEach((id, i) => groups[i % count].push(id));
  return groups;
}

/** Moves a student into the group at `to`, or into a new last group when `to` is past the end. Emptied groups disappear. */
export function moveStudent(groups: readonly string[][], studentId: string, to: number): string[][] {
  if (!groups.some((g) => g.includes(studentId))) return groups.map((g) => [...g]);
  const next = groups.map((g) => g.filter((id) => id !== studentId));
  if (to >= next.length) next.push([studentId]);
  else next[Math.max(0, to)].push(studentId);
  return next.filter((g) => g.length > 0);
}

/** Makes two students trade places. */
export function swapStudents(groups: readonly string[][], a: string, b: string): string[][] {
  return groups.map((g) => g.map((id) => (id === a ? b : id === b ? a : id)));
}
