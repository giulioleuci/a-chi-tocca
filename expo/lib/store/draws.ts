import { nextCycleNumber, switchCycle } from "../domain/cycles";
import { dayIndex, drawStudents, type DrawResult } from "../domain/extraction";
import { parsePoolKey } from "../domain/rules";
import type { AppState, ExtractionHistoryEntity, HistoryStatus } from "../domain/types";
import { newId } from "../ids";
import { poolHistory, poolMembers, poolRules, poolState } from "../selectors";
import { commit, getState } from "./core";

/** Saves the list's current round, so records written next carry the right round number. */
function withPool(s: AppState, key: string, now: number): AppState {
  const pool = poolState(s, key, now);
  return pool === s.pools[key] ? s : { ...s, pools: { ...s.pools, [key]: pool } };
}

/** The data with the list's round up to date, and the moment the change happens. */
function open(key: string): { s: AppState; now: number } {
  const now = Date.now();
  return { s: withPool(getState(), key, now), now };
}

function record(s: AppState, key: string, studentId: string, status: HistoryStatus, now: number, manual = false): AppState {
  const { classId, subjectId } = parsePoolKey(key);
  const entry: ExtractionHistoryEntity = {
    id: newId("his"),
    timestamp: now,
    studentId,
    classId,
    subjectId,
    status,
    cycleNumber: s.pools[key].cycleNumber,
    ...(manual ? { manual: true } : null),
  };
  return { ...s, history: [...s.history, entry] };
}

function drawInput(s: AppState, key: string, now: number) {
  const pool = s.pools[key];
  const history = poolHistory(s, key);
  return {
    studentIds: poolMembers(s, key).map((x) => x.id),
    history,
    rules: poolRules(s, key),
    cycle: { cycleNumber: pool.cycleNumber, cycleStartedAt: pool.cycleStartedAt },
    resets: pool.resets,
    now,
    nextCycleNumber: nextCycleNumber(pool, history),
  };
}

/** Takes a student off the board; `discard` also keeps them out of this draw's replacements. */
export function dropSlot(s: AppState, studentId: string, discard: boolean): AppState {
  if (!s.staging) return s;
  const slots = s.staging.slots.filter((x) => x.studentId !== studentId);
  const discarded = discard ? [...s.staging.discarded, studentId] : s.staging.discarded;
  return { ...s, staging: slots.length > 0 ? { ...s.staging, slots, discarded } : null };
}

function withoutStaging(s: AppState, key: string): AppState {
  return s.staging?.poolKey === key ? { ...s, staging: null } : s;
}

export function selectPool(key: string) {
  const state = getState();
  if (state.settings.lastPoolKey === key) return;
  commit({ ...state, settings: { ...state.settings, lastPoolKey: key } });
}

export function setBatchSize(batchSize: number) {
  const state = getState();
  commit({ ...state, settings: { ...state.settings, batchSize } });
}

// Drawing

/** Draws students for a list and holds them on the board until each is saved, replaced or set aside. */
export function draw(key: string, count: number): DrawResult {
  const { s, now } = open(key);
  const result = drawStudents(drawInput(s, key, now), count);
  commit({
    ...s,
    pools: { ...s.pools, [key]: switchCycle(s.pools[key], result.cycle.cycleNumber, poolHistory(s, key), now) },
    staging: result.picked.length > 0 ? { poolKey: key, slots: result.picked, discarded: [] } : null,
    settings: { ...s.settings, lastPoolKey: key },
  });
  return result;
}

export function saveStaged(studentId: string) {
  const staging = getState().staging;
  if (!staging) return;
  const { s, now } = open(staging.poolKey);
  commit(dropSlot(record(s, staging.poolKey, studentId, "CONFIRMED", now), studentId, false));
}

export function saveAllStaged() {
  const staging = getState().staging;
  if (!staging) return;
  const { s, now } = open(staging.poolKey);
  const saved = staging.slots.reduce((acc, slot, i) => record(acc, staging.poolKey, slot.studentId, "CONFIRMED", now + i), s);
  commit({ ...saved, staging: null });
}

/** Sets a drawn student aside as absent: no call is counted. */
export function absentStaged(studentId: string) {
  const staging = getState().staging;
  if (!staging) return;
  const { s, now } = open(staging.poolKey);
  commit(dropSlot(record(s, staging.poolKey, studentId, "ABSENT", now), studentId, true));
}

/** Swaps a drawn student for another free one. Returns false when nobody else is available. */
export function replaceStaged(studentId: string): boolean {
  const staging = getState().staging;
  if (!staging) return false;
  const key = staging.poolKey;
  const { s, now } = open(key);
  const exclude = [...staging.slots.map((x) => x.studentId), ...staging.discarded];
  const next = drawStudents(drawInput(s, key, now), 1, { exclude, allowNewCycle: false }).picked[0];
  if (!next) return false;
  commit({
    ...record(s, key, studentId, "REPLACED", now),
    staging: {
      ...staging,
      slots: staging.slots.map((x) => (x.studentId === studentId ? next : x)),
      discarded: [...staging.discarded, studentId],
    },
  });
  return true;
}

export function cancelStaging() {
  const state = getState();
  if (state.staging) commit({ ...state, staging: null });
}

// Corrections by hand

/** Counts a call for a student by hand. */
export function markCalled(key: string, studentId: string) {
  const { s, now } = open(key);
  commit(record(s, key, studentId, "CONFIRMED", now, true));
}

/** Removes the student's latest call of the current round. */
export function unmarkCalled(key: string, studentId: string) {
  const { s } = open(key);
  const cycleNumber = s.pools[key].cycleNumber;
  const last = poolHistory(s, key)
    .filter((r) => r.studentId === studentId && r.status === "CONFIRMED" && r.cycleNumber === cycleNumber)
    .sort((a, b) => b.timestamp - a.timestamp)[0];
  if (!last) return;
  commit({ ...s, history: s.history.filter((r) => r.id !== last.id) });
}

/** Puts one student back in the round: earlier calls stay in the log but no longer count. */
export function resetStudent(key: string, studentId: string) {
  const { s, now } = open(key);
  const pool = s.pools[key];
  commit({ ...s, pools: { ...s.pools, [key]: { ...pool, resets: { ...pool.resets, [studentId]: now } } } });
}

function absencesToday(s: AppState, key: string, studentId: string, now: number): ExtractionHistoryEntity[] {
  const today = dayIndex(now);
  return poolHistory(s, key).filter((r) => r.studentId === studentId && r.status === "ABSENT" && dayIndex(r.timestamp) === today);
}

export function isAbsentToday(s: AppState, key: string, studentId: string, now: number): boolean {
  return absencesToday(s, key, studentId, now).length > 0;
}

export function toggleAbsentToday(key: string, studentId: string) {
  const { s, now } = open(key);
  const drop = new Set(absencesToday(s, key, studentId, now).map((r) => r.id));
  if (drop.size > 0) commit({ ...s, history: s.history.filter((r) => !drop.has(r.id)) });
  else commit(dropSlot(record(s, key, studentId, "ABSENT", now, true), studentId, true));
}

// Rounds

function goToCycle(key: string, target: (s: AppState) => number): number {
  const { s, now } = open(key);
  const pool = switchCycle(s.pools[key], target(s), poolHistory(s, key), now);
  commit(withoutStaging({ ...s, pools: { ...s.pools, [key]: pool } }, key));
  return pool.cycleNumber;
}

/** Closes the round in progress, which stays in the log, and starts a new one. Returns the new round's number. */
export function closeCycle(key: string): number {
  return goToCycle(key, (s) => nextCycleNumber(s.pools[key], poolHistory(s, key)));
}

/** Makes a closed round the one in progress again; the round it replaces is closed and saved. */
export function reopenCycle(key: string, cycleNumber: number) {
  goToCycle(key, () => cycleNumber);
}

export function clearPoolHistory(key: string) {
  const state = getState();
  const drop = new Set(poolHistory(state, key).map((r) => r.id));
  const pools = { ...state.pools };
  delete pools[key];
  commit(withoutStaging({ ...state, history: state.history.filter((r) => !drop.has(r.id)), pools }, key));
}
