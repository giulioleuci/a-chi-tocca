import { dayIndex } from "./extraction";
import type { ExtractionHistoryEntity } from "./types";

export interface Waiting {
  studentId: string;
  totalCalls: number;
  lastCalledAt: number | null;
  /** Whole days since the last call; null for a student never called. */
  days: number | null;
}

/**
 * The students of a list from the one waiting longest: never called first, then by the oldest last call.
 * Between students called the same day, the one with fewer calls comes first. The given order breaks ties.
 */
export function waitingOrder(studentIds: readonly string[], history: readonly ExtractionHistoryEntity[], now: number): Waiting[] {
  const today = dayIndex(now);
  const rows = studentIds.map((studentId): Waiting => {
    const calls = history.filter((r) => r.studentId === studentId && r.status === "CONFIRMED").map((r) => r.timestamp);
    const lastCalledAt = calls.length > 0 ? Math.max(...calls) : null;
    return { studentId, totalCalls: calls.length, lastCalledAt, days: lastCalledAt === null ? null : today - dayIndex(lastCalledAt) };
  });
  const wait = (w: Waiting) => w.days ?? Number.POSITIVE_INFINITY;
  return rows
    .map((row, i) => ({ row, i }))
    .sort((a, b) => wait(b.row) - wait(a.row) || a.row.totalCalls - b.row.totalCalls || a.i - b.i)
    .map((x) => x.row);
}
