import type { ExtractionHistoryEntity, PoolState } from "./types";

type History = readonly ExtractionHistoryEntity[];

/** A list nobody has drawn from yet. */
export function newPool(now: number): PoolState {
  return { cycleNumber: 1, cycleStartedAt: now, resets: {}, closed: [] };
}

/** The number a brand new round takes: one more than every round the list has ever had. */
export function nextCycleNumber(pool: PoolState, history: History): number {
  return Math.max(pool.cycleNumber, ...pool.closed.map((c) => c.cycleNumber), ...history.map((r) => r.cycleNumber)) + 1;
}

/**
 * Makes `target` the round in progress: a new number closes the current round, the number of a closed round reopens it.
 *
 * The round left behind is saved as closed when it has records; an empty one is simply dropped.
 */
export function switchCycle(pool: PoolState, target: number, history: History, now: number): PoolState {
  if (target === pool.cycleNumber) return pool;
  const reopened = pool.closed.find((c) => c.cycleNumber === target);
  const others = pool.closed.filter((c) => c.cycleNumber !== target && c.cycleNumber !== pool.cycleNumber);
  const used = history.some((r) => r.cycleNumber === pool.cycleNumber);
  return {
    cycleNumber: target,
    cycleStartedAt: now,
    resets: reopened?.resets ?? {},
    closed: used ? [...others, { cycleNumber: pool.cycleNumber, closedAt: now, resets: pool.resets }] : others,
  };
}

export interface CycleSummary {
  cycleNumber: number;
  open: boolean;
  /** Null for the round in progress, and for rounds closed before closing was recorded. */
  closedAt: number | null;
  calls: number;
  firstCallAt: number | null;
  lastCallAt: number | null;
}

/** Every round of a list, the one in progress first, then the closed ones from the latest. */
export function listCycles(pool: PoolState, history: History): CycleSummary[] {
  const numbers = new Set([pool.cycleNumber, ...pool.closed.map((c) => c.cycleNumber), ...history.map((r) => r.cycleNumber)]);
  return [...numbers]
    .sort((a, b) => b - a)
    .map((cycleNumber) => {
      const calls = history.filter((r) => r.cycleNumber === cycleNumber && r.status === "CONFIRMED").map((r) => r.timestamp);
      return {
        cycleNumber,
        open: cycleNumber === pool.cycleNumber,
        closedAt: pool.closed.find((c) => c.cycleNumber === cycleNumber)?.closedAt ?? null,
        calls: calls.length,
        firstCallAt: calls.length > 0 ? Math.min(...calls) : null,
        lastCallAt: calls.length > 0 ? Math.max(...calls) : null,
      };
    })
    .sort((a, b) => Number(b.open) - Number(a.open));
}
