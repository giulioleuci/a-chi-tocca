import { parsePoolKey } from "./rules";
import type { Cycle, ExtractionHistoryEntity, PoolState } from "./types";

type History = readonly ExtractionHistoryEntity[];

/** What a round hands to the one that follows it: its name and the students left out of it. */
type Inherited = Pick<Cycle, "name" | "excluded">;

function fresh(cycleNumber: number, now: number, from: Inherited = {}): Cycle {
  const name = from.name?.trim();
  const excluded = from.excluded ?? [];
  return {
    cycleNumber,
    ...(name ? { name } : null),
    startedAt: now,
    resets: {},
    closedAt: null,
    ...(excluded.length > 0 ? { excluded } : null),
  };
}

const isActive = (cycle: Cycle) => cycle.closedAt === null;

function patch(pool: PoolState, cycleNumber: number, change: (cycle: Cycle) => Cycle): PoolState {
  return { ...pool, cycles: pool.cycles.map((c) => (c.cycleNumber === cycleNumber ? change(c) : c)) };
}

/** A list nobody has drawn from yet: one active round. */
export function newPool(now: number): PoolState {
  return { current: 1, cycles: [fresh(1, now)] };
}

/** The round in use. */
export function currentCycle(pool: PoolState): Cycle {
  return pool.cycles.find((c) => c.cycleNumber === pool.current) ?? fresh(pool.current, 0);
}

/** The number a brand new round takes: one more than every round the list has ever had. */
export function nextCycleNumber(pool: PoolState, history: History): number {
  return Math.max(0, ...pool.cycles.map((c) => c.cycleNumber), ...history.map((r) => r.cycleNumber)) + 1;
}

/**
 * Makes sure the round in use is an active one: otherwise the latest active round takes its place, and when
 * none is left a new one starts (taking over what `from` hands on, if given).
 */
export function ensureActive(pool: PoolState, history: History, now: number, from?: Inherited): PoolState {
  if (pool.cycles.some((c) => c.cycleNumber === pool.current && isActive(c))) return pool;
  const latest = pool.cycles.filter(isActive).sort((a, b) => b.cycleNumber - a.cycleNumber)[0];
  return latest ? { ...pool, current: latest.cycleNumber } : startCycle(pool, history, now, from);
}

/** Adds a new active round and puts it in use; the others stay as they are. */
export function startCycle(pool: PoolState, history: History, now: number, from?: Inherited): PoolState {
  const cycle = fresh(nextCycleNumber(pool, history), now, from);
  return { current: cycle.cycleNumber, cycles: [...pool.cycles, cycle] };
}

/** Puts another active round in use. A closed round has to be reopened first. */
export function selectCycle(pool: PoolState, cycleNumber: number): PoolState {
  return pool.cycles.some((c) => c.cycleNumber === cycleNumber && isActive(c)) ? { ...pool, current: cycleNumber } : pool;
}

/**
 * Closes a round: it stays in the log and can be reopened. When it was the one in use, another active round
 * takes over; the last active round is followed by a new one with the same name and the same students left out.
 */
export function closeCycle(pool: PoolState, cycleNumber: number, history: History, now: number): PoolState {
  const closing = pool.cycles.find((c) => c.cycleNumber === cycleNumber);
  if (!closing || !isActive(closing)) return pool;
  return ensureActive(patch(pool, cycleNumber, (c) => ({ ...c, closedAt: now })), history, now, closing);
}

/** Closes the round in use and starts its follow-up, with the same name and the same students left out. */
export function succeedCycle(pool: PoolState, history: History, now: number): PoolState {
  const closing = currentCycle(pool);
  return startCycle(patch(pool, closing.cycleNumber, (c) => ({ ...c, closedAt: now })), history, now, closing);
}

/** Leaves a student out of a round for good, or lets them back in. */
export function setExcluded(pool: PoolState, cycleNumber: number, studentId: string, out: boolean): PoolState {
  return patch(pool, cycleNumber, ({ excluded = [], ...rest }) => {
    const next = excluded.filter((id) => id !== studentId);
    if (out) next.push(studentId);
    return next.length > 0 ? { ...rest, excluded: next } : rest;
  });
}

/** Makes a closed round active again, with its calls, and puts it in use. The other active rounds stay active. */
export function reopenCycle(pool: PoolState, cycleNumber: number): PoolState {
  return selectCycle(patch(pool, cycleNumber, (c) => ({ ...c, closedAt: null })), cycleNumber);
}

/** Names a round; an empty name takes the name away. */
export function renameCycle(pool: PoolState, cycleNumber: number, name: string): PoolState {
  return patch(pool, cycleNumber, ({ name: _old, ...rest }) => (name.trim() ? { ...rest, name: name.trim() } : rest));
}

/** Removes a round. `history` is the list's log without that round's records. */
export function deleteCycle(pool: PoolState, cycleNumber: number, history: History, now: number): PoolState {
  return ensureActive({ ...pool, cycles: pool.cycles.filter((c) => c.cycleNumber !== cycleNumber) }, history, now);
}

/** Rounds the log mentions but no list holds (data saved before rounds were kept) join their list as closed rounds. */
export function adoptLoggedCycles(pools: Record<string, PoolState>, history: History): Record<string, PoolState> {
  const adopted = { ...pools };
  for (const [key, pool] of Object.entries(pools)) {
    const { classId, subjectId } = parsePoolKey(key);
    const known = new Set(pool.cycles.map((c) => c.cycleNumber));
    const stamps = new Map<number, number[]>();
    for (const r of history) {
      if (r.classId !== classId || r.subjectId !== subjectId || known.has(r.cycleNumber)) continue;
      stamps.set(r.cycleNumber, [...(stamps.get(r.cycleNumber) ?? []), r.timestamp]);
    }
    if (stamps.size === 0) continue;
    const orphans = [...stamps].map(([cycleNumber, times]) => ({
      cycleNumber,
      startedAt: Math.min(...times),
      resets: {},
      closedAt: Math.max(...times),
    }));
    adopted[key] = { ...pool, cycles: [...orphans, ...pool.cycles] };
  }
  return adopted;
}

export interface CycleSummary {
  cycleNumber: number;
  name?: string;
  active: boolean;
  /** The active round the teacher is drawing from. */
  current: boolean;
  closedAt: number | null;
  calls: number;
  firstCallAt: number | null;
  lastCallAt: number | null;
  /** Students left out of the round for good. */
  excluded: string[];
}

/** Every round of a list: the active ones first, then the closed ones, each group from the latest. */
export function listCycles(pool: PoolState, history: History): CycleSummary[] {
  return [...pool.cycles]
    .sort((a, b) => Number(isActive(b)) - Number(isActive(a)) || b.cycleNumber - a.cycleNumber)
    .map((cycle) => {
      const calls = history.filter((r) => r.cycleNumber === cycle.cycleNumber && r.status === "CONFIRMED").map((r) => r.timestamp);
      return {
        cycleNumber: cycle.cycleNumber,
        name: cycle.name,
        active: isActive(cycle),
        current: cycle.cycleNumber === pool.current,
        closedAt: cycle.closedAt,
        calls: calls.length,
        firstCallAt: calls.length > 0 ? Math.min(...calls) : null,
        lastCallAt: calls.length > 0 ? Math.max(...calls) : null,
        excluded: cycle.excluded ?? [],
      };
    });
}
