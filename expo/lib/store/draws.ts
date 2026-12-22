import * as cycles from "../domain/cycles";
import { dayIndex, drawStudents, type DrawResult } from "../domain/extraction";
import { parsePoolKey } from "../domain/rules";
import type { AppState, ExtractionHistoryEntity, HistoryStatus, PoolState } from "../domain/types";
import { newId } from "../ids";
import { cycleState, poolHistory, poolMembers, poolRules, poolState } from "../selectors";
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

function record(
  s: AppState,
  key: string,
  studentId: string,
  status: HistoryStatus,
  now: number,
  flags: { manual?: true; volunteer?: true } = {},
): AppState {
  const { classId, subjectId } = parsePoolKey(key);
  const entry: ExtractionHistoryEntity = {
    id: newId("his"),
    timestamp: now,
    studentId,
    classId,
    subjectId,
    status,
    cycleNumber: s.pools[key].current,
    ...flags,
  };
  return { ...s, history: [...s.history, entry] };
}

function drawInput(s: AppState, key: string, now: number) {
  const pool = s.pools[key];
  const history = poolHistory(s, key);
  const cycle = cycles.currentCycle(pool);
  return {
    studentIds: poolMembers(s, key).map((x) => x.id),
    history,
    rules: poolRules(s, key),
    cycle: cycleState(cycle),
    resets: cycle.resets,
    excluded: cycle.excluded,
    now,
    nextCycleNumber: cycles.nextCycleNumber(pool, history),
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

/** The draw on the board, if this student is still waiting on it: a second tap on a leaving card does nothing. */
function stagedWith(studentId: string) {
  const staging = getState().staging;
  return staging?.slots.some((x) => x.studentId === studentId) ? staging : null;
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
  const before = getState().pools[key]?.current;
  const { s, now } = open(key);
  const pool = s.pools[key];
  const result = drawStudents(drawInput(s, key, now), count);
  if (before !== undefined && before !== pool.current) result.warnings.push("CYCLE_EXPIRED");
  // Everyone had been called: the round is closed and its follow-up takes the draw.
  const finished = result.cycle.cycleNumber !== pool.current;
  commit({
    ...s,
    pools: { ...s.pools, [key]: finished ? cycles.succeedCycle(pool, poolHistory(s, key), now) : pool },
    staging: result.picked.length > 0 ? { poolKey: key, slots: result.picked, discarded: [] } : null,
    settings: { ...s.settings, lastPoolKey: key },
  });
  return result;
}

export function saveStaged(studentId: string) {
  const staging = stagedWith(studentId);
  if (!staging) return;
  const { s, now } = open(staging.poolKey);
  commit(dropSlot(record(s, staging.poolKey, studentId, "CONFIRMED", now), studentId, false));
}

export function saveAllStaged() {
  const staging = getState().staging;
  if (!staging) return;
  const { s, now } = open(staging.poolKey);
  // A student taken out of the subject while waiting on the board is not on screen: no call for them.
  const members = new Set(poolMembers(s, staging.poolKey).map((x) => x.id));
  const saved = staging.slots.filter((x) => members.has(x.studentId)).reduce((acc, slot, i) => record(acc, staging.poolKey, slot.studentId, "CONFIRMED", now + i), s);
  commit({ ...saved, staging: null });
}

/** Sets a drawn student aside as absent: no call is counted. */
export function absentStaged(studentId: string) {
  const staging = stagedWith(studentId);
  if (!staging) return;
  const { s, now } = open(staging.poolKey);
  commit(dropSlot(record(s, staging.poolKey, studentId, "ABSENT", now), studentId, true));
}

/** Swaps a drawn student for another free one. Returns false when nobody else is available. */
export function replaceStaged(studentId: string): boolean {
  const staging = stagedWith(studentId);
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
  commit(record(s, key, studentId, "CONFIRMED", now, { manual: true }));
}

/** Counts a call for a student who offered to be called; if they were waiting on the board, they leave it. */
export function markVolunteer(key: string, studentId: string) {
  const { s, now } = open(key);
  const saved = record(s, key, studentId, "CONFIRMED", now, { manual: true, volunteer: true });
  commit(s.staging?.poolKey === key ? dropSlot(saved, studentId, false) : saved);
}

/** Removes the student's latest call of the current round. */
export function unmarkCalled(key: string, studentId: string) {
  const { s } = open(key);
  const cycleNumber = s.pools[key].current;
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
  const rounds = pool.cycles.map((c) => (c.cycleNumber === pool.current ? { ...c, resets: { ...c.resets, [studentId]: now } } : c));
  commit({ ...s, pools: { ...s.pools, [key]: { ...pool, cycles: rounds } } });
}

/**
 * Leaves a student out of the round in use for good, or lets them back in. A student left out while waiting
 * on the board leaves it.
 */
export function toggleExcluded(key: string, studentId: string) {
  const { s } = open(key);
  const pool = s.pools[key];
  const out = !(cycles.currentCycle(pool).excluded ?? []).includes(studentId);
  const next = { ...s, pools: { ...s.pools, [key]: cycles.setExcluded(pool, pool.current, studentId, out) } };
  commit(out && s.staging?.poolKey === key ? dropSlot(next, studentId, true) : next);
}

type DayMark = "ABSENT" | "JUSTIFIED";

function marksToday(s: AppState, key: string, studentId: string, mark: DayMark, now: number): ExtractionHistoryEntity[] {
  const today = dayIndex(now);
  return poolHistory(s, key).filter((r) => r.studentId === studentId && r.status === mark && dayIndex(r.timestamp) === today);
}

function withoutRecords(s: AppState, records: ExtractionHistoryEntity[]): AppState {
  const drop = new Set(records.map((r) => r.id));
  return { ...s, history: s.history.filter((r) => !drop.has(r.id)) };
}

/** Sets or removes today's mark for a student; a student marked while waiting on the board leaves it. */
function toggleToday(key: string, studentId: string, mark: DayMark) {
  const { s, now } = open(key);
  const existing = marksToday(s, key, studentId, mark, now);
  if (existing.length > 0) commit(withoutRecords(s, existing));
  else commit(dropSlot(record(s, key, studentId, mark, now, { manual: true }), studentId, true));
}

export function isAbsentToday(s: AppState, key: string, studentId: string, now: number): boolean {
  return marksToday(s, key, studentId, "ABSENT", now).length > 0;
}

export function toggleAbsentToday(key: string, studentId: string) {
  toggleToday(key, studentId, "ABSENT");
}

// Justifications

function justificationsLeft(s: AppState, key: string, studentId: string): number {
  const used = poolHistory(s, key).filter((r) => r.studentId === studentId && r.status === "JUSTIFIED").length;
  return poolRules(s, key).maxJustifications - used;
}

export function isJustifiedToday(s: AppState, key: string, studentId: string, now: number): boolean {
  return marksToday(s, key, studentId, "JUSTIFIED", now).length > 0;
}

/**
 * Uses one of the student's justifications for today, or gives it back when today's is already used.
 * Returns false when the student has none left.
 */
export function toggleJustifiedToday(key: string, studentId: string): boolean {
  const s = getState();
  if (!isJustifiedToday(s, key, studentId, Date.now()) && justificationsLeft(s, key, studentId) <= 0) return false;
  toggleToday(key, studentId, "JUSTIFIED");
  return true;
}

/** Sets a drawn student aside as justified: no call is counted. Returns false when they have no justification left. */
export function justifyStaged(studentId: string): boolean {
  const staging = stagedWith(studentId);
  if (!staging) return false;
  const { s, now } = open(staging.poolKey);
  if (justificationsLeft(s, staging.poolKey, studentId) <= 0) return false;
  commit(dropSlot(record(s, staging.poolKey, studentId, "JUSTIFIED", now), studentId, true));
  return true;
}

/** Gives every student of the list all their justifications back, for a new term. */
export function clearJustifications(key: string) {
  const s = getState();
  commit(withoutRecords(s, poolHistory(s, key).filter((r) => r.status === "JUSTIFIED")));
}

// Rounds

interface RoundChange {
  pool: PoolState;
  history: ExtractionHistoryEntity[];
  now: number;
}

/** Applies a change to a list's rounds. Students waiting on the board are dropped when another round comes into use. */
function changeRounds(key: string, change: (input: RoundChange) => PoolState, keep: (r: ExtractionHistoryEntity) => boolean = () => true): number {
  const { s, now } = open(key);
  const { classId, subjectId } = parsePoolKey(key);
  const inPool = (r: ExtractionHistoryEntity) => r.classId === classId && r.subjectId === subjectId;
  const history = s.history.filter((r) => !inPool(r) || keep(r));
  const pool = change({ pool: s.pools[key], history: history.filter(inPool), now });
  const next = { ...s, history, pools: { ...s.pools, [key]: pool } };
  commit(pool.current === s.pools[key].current ? next : withoutStaging(next, key));
  return pool.current;
}

/** Starts a new active round next to the others and puts it in use. Returns its number. */
export function startCycle(key: string, name?: string): number {
  return changeRounds(key, ({ pool, history, now }) => cycles.startCycle(pool, history, now, { name }));
}

/** Puts another active round in use. */
export function selectCycle(key: string, cycleNumber: number) {
  changeRounds(key, ({ pool }) => cycles.selectCycle(pool, cycleNumber));
}

/** Closes a round, which stays in the log and can be reopened. */
export function closeCycle(key: string, cycleNumber: number) {
  changeRounds(key, ({ pool, history, now }) => cycles.closeCycle(pool, cycleNumber, history, now));
}

/** Makes a closed round active again and puts it in use; the other active rounds stay active. */
export function reopenCycle(key: string, cycleNumber: number) {
  changeRounds(key, ({ pool }) => cycles.reopenCycle(pool, cycleNumber));
}

export function renameCycle(key: string, cycleNumber: number, name: string) {
  changeRounds(key, ({ pool }) => cycles.renameCycle(pool, cycleNumber, name));
}

/** Removes a round together with its calls. */
export function deleteCycle(key: string, cycleNumber: number) {
  changeRounds(
    key,
    ({ pool, history, now }) => cycles.deleteCycle(pool, cycleNumber, history, now),
    (r) => r.cycleNumber !== cycleNumber,
  );
}

export function clearPoolHistory(key: string) {
  const state = getState();
  const drop = new Set(poolHistory(state, key).map((r) => r.id));
  const pools = { ...state.pools };
  delete pools[key];
  commit(withoutStaging({ ...state, history: state.history.filter((r) => !drop.has(r.id)), pools }, key));
}
