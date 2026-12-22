import { currentCycle, ensureActive, listCycles, newPool, succeedCycle, type CycleSummary } from "./domain/cycles";
import { computeStatuses, dayIndex, resolveCycle, type CycleState, type StudentStatus } from "./domain/extraction";
import { parsePoolKey, poolKey, resolveRules } from "./domain/rules";
import { waitingOrder } from "./domain/waiting";
import type { AppState, Cycle, ExtractionHistoryEntity, PoolState, RuleConfig, StudentEntity } from "./domain/types";

export interface PoolInfo {
  key: string;
  classId: string;
  subjectId: string | null;
  className: string;
  subjectName: string | null;
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "it", { sensitivity: "base" });

export function activeClasses(state: AppState) {
  return state.classes.filter((c) => !c.deletedAt).sort(byName);
}

export function activeSubjects(state: AppState) {
  return state.subjects.filter((s) => !s.deletedAt).sort(byName);
}

export function classStudents(state: AppState, classId: string): StudentEntity[] {
  return state.students.filter((s) => s.classId === classId && !s.deletedAt).sort(byName);
}

/** The lists the teacher draws from: one per class and subject, or one per class. */
export function listPools(state: AppState): PoolInfo[] {
  const subjects = new Map(activeSubjects(state).map((s) => [s.id, s.name]));
  const pools: PoolInfo[] = [];
  for (const c of activeClasses(state)) {
    const own = c.subjectIds.filter((id) => subjects.has(id));
    if (state.settings.groupingMode === "classSubject" && own.length > 0) {
      for (const subjectId of own) {
        pools.push({ key: poolKey(c.id, subjectId), classId: c.id, subjectId, className: c.name, subjectName: subjects.get(subjectId) ?? null });
      }
    } else {
      pools.push({ key: poolKey(c.id, null), classId: c.id, subjectId: null, className: c.name, subjectName: null });
    }
  }
  return pools;
}

export function poolLabel(pool: PoolInfo): string {
  return pool.subjectName ? `${pool.className} · ${pool.subjectName}` : pool.className;
}

export function poolMembers(state: AppState, key: string): StudentEntity[] {
  const { classId, subjectId } = parsePoolKey(key);
  const students = classStudents(state, classId);
  if (!subjectId) return students;
  const enrolled = new Set(state.studentSubjects.filter((x) => x.subjectId === subjectId).map((x) => x.studentId));
  return students.filter((s) => enrolled.has(s.id));
}

export function poolHistory(state: AppState, key: string): ExtractionHistoryEntity[] {
  const { classId, subjectId } = parsePoolKey(key);
  return state.history.filter((r) => r.classId === classId && r.subjectId === subjectId);
}

export function poolRules(state: AppState, key: string): RuleConfig {
  const { classId, subjectId } = parsePoolKey(key);
  return resolveRules(state.rules, state.ruleOverrides, classId, subjectId);
}

/** A round in the shape the draw rules read. */
export function cycleState(cycle: Cycle): CycleState {
  return { cycleNumber: cycle.cycleNumber, cycleStartedAt: cycle.startedAt };
}

/** The list's rounds as of `now`: when the round in use has expired, it is already closed and its follow-up in use. */
export function poolState(state: AppState, key: string, now: number): PoolState {
  const history = poolHistory(state, key);
  const pool = ensureActive(state.pools[key] ?? newPool(now), history, now);
  const expired = resolveCycle(cycleState(currentCycle(pool)), poolRules(state, key), now).expired;
  return expired ? succeedCycle(pool, history, now) : pool;
}

export function poolCycles(state: AppState, key: string, now: number): CycleSummary[] {
  return listCycles(poolState(state, key, now), poolHistory(state, key));
}

/** The list the teacher last worked on, or the first one. */
export function currentPoolKey(state: AppState, pools: PoolInfo[] = listPools(state)): string | null {
  return pools.find((p) => p.key === state.settings.lastPoolKey)?.key ?? pools[0]?.key ?? null;
}

/** Position in the class register: the alphabetical order of the class. */
export function registerNumbers(state: AppState, classId: string): Map<string, number> {
  return new Map(classStudents(state, classId).map((s, i) => [s.id, i + 1]));
}

export interface PoolRow {
  student: StudentEntity;
  number: number;
  status: StudentStatus;
}

export interface PoolView {
  info: PoolInfo;
  rules: RuleConfig;
  /** The round in use. */
  cycle: Cycle;
  rows: PoolRow[];
  /** Students who take part in the round: everyone but those left out of it. */
  total: number;
  /** Students whose round is done. */
  done: number;
  /** Students called today, in the order they were called. */
  today: PoolRow[];
}

export function poolView(state: AppState, key: string, now: number): PoolView | null {
  const info = listPools(state).find((p) => p.key === key);
  if (!info) return null;
  const members = poolMembers(state, key);
  const history = poolHistory(state, key);
  const rules = poolRules(state, key);
  const cycle = currentCycle(poolState(state, key, now));
  const statuses = computeStatuses({
    studentIds: members.map((s) => s.id),
    history,
    rules,
    cycle: cycleState(cycle),
    resets: cycle.resets,
    excluded: cycle.excluded,
    now,
  });
  const numbers = registerNumbers(state, info.classId);
  const rows = members.map((student, i) => ({ student, number: numbers.get(student.id) ?? i + 1, status: statuses[i] }));
  const taking = rows.filter((r) => r.status.state !== "excluded");
  const today = dayIndex(now);
  const calledToday = history
    .filter((r) => r.status === "CONFIRMED" && dayIndex(r.timestamp) === today)
    .sort((a, b) => a.timestamp - b.timestamp);
  const seen = new Set<string>();
  const todayRows: PoolRow[] = [];
  for (const r of calledToday) {
    const row = rows.find((x) => x.student.id === r.studentId);
    if (row && !seen.has(r.studentId)) {
      seen.add(r.studentId);
      todayRows.push(row);
    }
  }
  return {
    info,
    rules,
    cycle,
    rows,
    total: taking.length,
    done: taking.filter((r) => r.status.callsInCycle >= rules.callsPerCycle).length,
    today: todayRows,
  };
}

/** The students of a list marked absent today, whatever the absence rule says. */
export function absentToday(state: AppState, key: string, now: number): Set<string> {
  const today = dayIndex(now);
  return new Set(poolHistory(state, key).filter((r) => r.status === "ABSENT" && dayIndex(r.timestamp) === today).map((r) => r.studentId));
}

export interface WaitingRow {
  row: PoolRow;
  totalCalls: number;
  /** Whole days since the last call in this list; null for a student never called. */
  days: number | null;
}

/** The list's students from the one who has waited longest for a call. */
export function waitingRows(state: AppState, view: PoolView): WaitingRow[] {
  const rows = new Map(view.rows.map((row) => [row.student.id, row]));
  return waitingOrder([...rows.keys()], poolHistory(state, view.info.key), Date.now()).flatMap((w) => {
    const row = rows.get(w.studentId);
    return row ? [{ row, totalCalls: w.totalCalls, days: w.days }] : [];
  });
}
