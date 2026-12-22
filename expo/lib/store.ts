import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { dayIndex, drawStudents, type DrawResult } from "./domain/extraction";
import { parsePoolKey } from "./domain/rules";
import type { AppState, ExtractionHistoryEntity, GroupingMode, HistoryStatus, PoolState, RuleConfig } from "./domain/types";
import { newId } from "./ids";
import { createSampleState, emptyState } from "./sample";
import { appStateSchema, backupSchema } from "./schemas";
import { classStudents, poolCycle, poolHistory, poolMembers, poolRules } from "./selectors";

const STORAGE_KEY = "achitocca.state.v1";

let state: AppState = emptyState();
let ready = false;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

function commit(next: AppState) {
  state = next;
  notify();
  // Written at once: a call saved a moment before the app closes must not be lost.
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

AsyncStorage.getItem(STORAGE_KEY)
  .then((raw) => {
    const parsed = raw ? appStateSchema.safeParse(JSON.parse(raw)) : null;
    state = parsed?.success ? parsed.data : createSampleState(Date.now());
  })
  .catch(() => {
    state = createSampleState(Date.now());
  })
  .finally(() => {
    ready = true;
    notify();
  });

export function getState(): AppState {
  return state;
}

/** Everything the app keeps on the phone; screens re-render when it changes. */
export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/** False for the few milliseconds the saved data takes to load. */
export function useStoreReady(): boolean {
  return useSyncExternalStore(subscribe, () => ready, () => ready);
}

/** The data as it is now, to put back with `restore` when the person taps Undo. */
export function snapshot(): AppState {
  return state;
}

export function restore(previous: AppState) {
  commit(previous);
}

// Lists and rounds

/** Saves the list's current round, so records written next carry the right round number. */
function withPool(s: AppState, key: string, now: number): AppState {
  const { resets, ...cycle } = poolCycle(s, key, now);
  const saved = s.pools[key];
  if (saved && saved.cycleNumber === cycle.cycleNumber && saved.cycleStartedAt === cycle.cycleStartedAt) return s;
  return { ...s, pools: { ...s.pools, [key]: { ...cycle, resets } } };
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
  return {
    studentIds: poolMembers(s, key).map((x) => x.id),
    history: poolHistory(s, key),
    rules: poolRules(s, key),
    cycle: { cycleNumber: pool.cycleNumber, cycleStartedAt: pool.cycleStartedAt },
    resets: pool.resets,
    now,
  };
}

export function selectPool(key: string) {
  if (state.settings.lastPoolKey === key) return;
  commit({ ...state, settings: { ...state.settings, lastPoolKey: key } });
}

export function setBatchSize(batchSize: number) {
  commit({ ...state, settings: { ...state.settings, batchSize } });
}

/** Draws students for a list and holds them on the board until each is saved, replaced or set aside. */
export function draw(key: string, count: number): DrawResult {
  const now = Date.now();
  let s = withPool(state, key, now);
  const result = drawStudents(drawInput(s, key, now), count);
  const pool: PoolState = {
    ...result.cycle,
    resets: result.cycle.cycleNumber === s.pools[key].cycleNumber ? s.pools[key].resets : {},
  };
  s = {
    ...s,
    pools: { ...s.pools, [key]: pool },
    staging: result.picked.length > 0 ? { poolKey: key, slots: result.picked, discarded: [] } : null,
    settings: { ...s.settings, lastPoolKey: key },
  };
  commit(s);
  return result;
}

function dropSlot(s: AppState, studentId: string, discard: boolean): AppState {
  if (!s.staging) return s;
  const slots = s.staging.slots.filter((x) => x.studentId !== studentId);
  const discarded = discard ? [...s.staging.discarded, studentId] : s.staging.discarded;
  return { ...s, staging: slots.length > 0 ? { ...s.staging, slots, discarded } : null };
}

export function saveStaged(studentId: string) {
  if (!state.staging) return;
  const now = Date.now();
  const key = state.staging.poolKey;
  commit(dropSlot(record(withPool(state, key, now), key, studentId, "CONFIRMED", now), studentId, false));
}

export function saveAllStaged() {
  if (!state.staging) return;
  const now = Date.now();
  const key = state.staging.poolKey;
  let s = withPool(state, key, now);
  state.staging.slots.forEach((slot, i) => {
    s = record(s, key, slot.studentId, "CONFIRMED", now + i);
  });
  commit({ ...s, staging: null });
}

/** Sets a drawn student aside as absent: no call is counted. */
export function absentStaged(studentId: string) {
  if (!state.staging) return;
  const now = Date.now();
  const key = state.staging.poolKey;
  commit(dropSlot(record(withPool(state, key, now), key, studentId, "ABSENT", now), studentId, true));
}

/** Swaps a drawn student for another free one. Returns false when nobody else is available. */
export function replaceStaged(studentId: string): boolean {
  const staging = state.staging;
  if (!staging) return false;
  const now = Date.now();
  const key = staging.poolKey;
  let s = withPool(state, key, now);
  const exclude = [...staging.slots.map((x) => x.studentId), ...staging.discarded];
  const result = drawStudents(drawInput(s, key, now), 1, { exclude, allowNewCycle: false });
  const next = result.picked[0];
  if (!next) return false;
  s = record(s, key, studentId, "REPLACED", now);
  commit({
    ...s,
    staging: {
      ...staging,
      slots: staging.slots.map((x) => (x.studentId === studentId ? next : x)),
      discarded: [...staging.discarded, studentId],
    },
  });
  return true;
}

export function cancelStaging() {
  if (state.staging) commit({ ...state, staging: null });
}

/** Counts a call for a student by hand. */
export function markCalled(key: string, studentId: string) {
  const now = Date.now();
  commit(record(withPool(state, key, now), key, studentId, "CONFIRMED", now, true));
}

/** Removes the student's latest call of the current round. */
export function unmarkCalled(key: string, studentId: string) {
  const now = Date.now();
  const s = withPool(state, key, now);
  const cycleNumber = s.pools[key].cycleNumber;
  const last = poolHistory(s, key)
    .filter((r) => r.studentId === studentId && r.status === "CONFIRMED" && r.cycleNumber === cycleNumber)
    .sort((a, b) => b.timestamp - a.timestamp)[0];
  if (!last) return;
  commit({ ...s, history: s.history.filter((r) => r.id !== last.id) });
}

/** Puts one student back in the round: earlier calls stay in the log but no longer count. */
export function resetStudent(key: string, studentId: string) {
  const now = Date.now();
  const s = withPool(state, key, now);
  const pool = s.pools[key];
  commit({ ...s, pools: { ...s.pools, [key]: { ...pool, resets: { ...pool.resets, [studentId]: now } } } });
}

export function isAbsentToday(s: AppState, key: string, studentId: string, now: number): boolean {
  const today = dayIndex(now);
  return poolHistory(s, key).some((r) => r.studentId === studentId && r.status === "ABSENT" && dayIndex(r.timestamp) === today);
}

export function toggleAbsentToday(key: string, studentId: string) {
  const now = Date.now();
  const s = withPool(state, key, now);
  if (isAbsentToday(s, key, studentId, now)) {
    const today = dayIndex(now);
    const drop = new Set(
      poolHistory(s, key)
        .filter((r) => r.studentId === studentId && r.status === "ABSENT" && dayIndex(r.timestamp) === today)
        .map((r) => r.id),
    );
    commit({ ...s, history: s.history.filter((r) => !drop.has(r.id)) });
  } else {
    commit(dropSlot(record(s, key, studentId, "ABSENT", now, true), studentId, true));
  }
}

export function newCycle(key: string) {
  const now = Date.now();
  const s = withPool(state, key, now);
  commit({
    ...s,
    pools: { ...s.pools, [key]: { cycleNumber: s.pools[key].cycleNumber + 1, cycleStartedAt: now, resets: {} } },
    staging: s.staging?.poolKey === key ? null : s.staging,
  });
}

export function clearPoolHistory(key: string) {
  const drop = new Set(poolHistory(state, key).map((r) => r.id));
  const pools = { ...state.pools };
  delete pools[key];
  commit({
    ...state,
    history: state.history.filter((r) => !drop.has(r.id)),
    pools,
    staging: state.staging?.poolKey === key ? null : state.staging,
  });
}

// Classes, subjects and students

function used(s: AppState, test: (r: ExtractionHistoryEntity) => boolean): boolean {
  return s.history.some(test);
}

export function addSubject(name: string): string {
  const id = newId("sub");
  commit({ ...state, subjects: [...state.subjects, { id, name }], settings: { ...state.settings, sample: state.settings.sample } });
  return id;
}

export function renameSubject(id: string, name: string) {
  commit({ ...state, subjects: state.subjects.map((x) => (x.id === id ? { ...x, name } : x)) });
}

/** A subject with calls in the log is hidden, not erased, so the log stays readable. */
export function deleteSubject(id: string) {
  const keep = used(state, (r) => r.subjectId === id);
  commit({
    ...state,
    subjects: keep
      ? state.subjects.map((x) => (x.id === id ? { ...x, deletedAt: Date.now() } : x))
      : state.subjects.filter((x) => x.id !== id),
    classes: state.classes.map((c) => ({ ...c, subjectIds: c.subjectIds.filter((x) => x !== id) })),
    studentSubjects: state.studentSubjects.filter((x) => x.subjectId !== id),
    staging: state.staging && parsePoolKey(state.staging.poolKey).subjectId === id ? null : state.staging,
  });
}

export function addClass(name: string, subjectIds: string[]): string {
  const id = newId("cls");
  commit({ ...state, classes: [...state.classes, { id, name, subjectIds }] });
  return id;
}

export function updateClass(id: string, name: string, subjectIds: string[]) {
  const current = state.classes.find((c) => c.id === id);
  if (!current) return;
  const students = classStudents(state, id).map((s) => s.id);
  const inClass = new Set(students);
  const added = subjectIds.filter((x) => !current.subjectIds.includes(x));
  const removed = new Set(current.subjectIds.filter((x) => !subjectIds.includes(x)));
  let studentSubjects = state.studentSubjects.filter((x) => !(inClass.has(x.studentId) && removed.has(x.subjectId)));
  if (state.settings.autoAssignSubjects) {
    studentSubjects = [...studentSubjects, ...added.flatMap((subjectId) => students.map((studentId) => ({ studentId, subjectId })))];
  }
  commit({
    ...state,
    classes: state.classes.map((c) => (c.id === id ? { ...c, name, subjectIds } : c)),
    studentSubjects,
  });
}

export function deleteClass(id: string) {
  const now = Date.now();
  const keep = used(state, (r) => r.classId === id);
  const inClass = new Set(state.students.filter((s) => s.classId === id).map((s) => s.id));
  commit({
    ...state,
    classes: keep ? state.classes.map((c) => (c.id === id ? { ...c, deletedAt: now } : c)) : state.classes.filter((c) => c.id !== id),
    students: keep
      ? state.students.map((s) => (s.classId === id && !s.deletedAt ? { ...s, deletedAt: now } : s))
      : state.students.filter((s) => s.classId !== id),
    studentSubjects: state.studentSubjects.filter((x) => !inClass.has(x.studentId)),
    staging: state.staging && parsePoolKey(state.staging.poolKey).classId === id ? null : state.staging,
  });
}

/** Adds students to a class; with the option on, each one takes all the class's subjects. */
export function addStudents(classId: string, names: string[]): number {
  const current = state.classes.find((c) => c.id === classId);
  if (!current) return 0;
  const existing = new Set(classStudents(state, classId).map((s) => s.name.toLocaleLowerCase("it")));
  const fresh = names.filter((name) => !existing.has(name.toLocaleLowerCase("it")));
  const students = fresh.map((name) => ({ id: newId("stu"), classId, name }));
  const links = state.settings.autoAssignSubjects
    ? students.flatMap((s) => current.subjectIds.map((subjectId) => ({ studentId: s.id, subjectId })))
    : [];
  commit({
    ...state,
    students: [...state.students, ...students],
    studentSubjects: [...state.studentSubjects, ...links],
  });
  return students.length;
}

export function updateStudent(id: string, name: string, subjectIds: string[]) {
  commit({
    ...state,
    students: state.students.map((s) => (s.id === id ? { ...s, name } : s)),
    studentSubjects: [
      ...state.studentSubjects.filter((x) => x.studentId !== id),
      ...subjectIds.map((subjectId) => ({ studentId: id, subjectId })),
    ],
  });
}

/** A student with calls in the log is hidden, not erased, so the log keeps their name. */
export function deleteStudent(id: string) {
  const keep = used(state, (r) => r.studentId === id);
  commit({
    ...state,
    students: keep
      ? state.students.map((s) => (s.id === id ? { ...s, deletedAt: Date.now() } : s))
      : state.students.filter((s) => s.id !== id),
    studentSubjects: state.studentSubjects.filter((x) => x.studentId !== id),
    staging: state.staging ? dropSlot(state, id, false).staging : null,
  });
}

// Settings, rules and backup

export function setGroupingMode(groupingMode: GroupingMode) {
  if (state.settings.groupingMode === groupingMode) return;
  commit({ ...state, staging: null, settings: { ...state.settings, groupingMode, lastPoolKey: null } });
}

export function setAutoAssignSubjects(autoAssignSubjects: boolean) {
  commit({ ...state, settings: { ...state.settings, autoAssignSubjects } });
}

/** Changes the general rules (`scope` null), or the ones of a class or of one list. */
export function setRules(scope: string | null, patch: Partial<RuleConfig>) {
  if (scope === null) {
    commit({ ...state, rules: { ...state.rules, ...patch } });
    return;
  }
  commit({ ...state, ruleOverrides: { ...state.ruleOverrides, [scope]: { ...state.ruleOverrides[scope], ...patch } } });
}

export function clearRuleOverride(scope: string) {
  const ruleOverrides = { ...state.ruleOverrides };
  delete ruleOverrides[scope];
  commit({ ...state, ruleOverrides });
}

/** Removes the example classes and their log; rules and settings stay. */
export function clearSampleData() {
  commit({ ...emptyState(), rules: state.rules, settings: { ...state.settings, sample: false, lastPoolKey: null } });
}

export function exportBackup(): string {
  return JSON.stringify({ app: "a-chi-tocca", exportedAt: Date.now(), data: { ...state, staging: null } }, null, 2);
}

/** Replaces everything with a backup file's content. Returns false when the file is not a valid backup. */
export function importBackup(text: string): boolean {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return false;
  }
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) return false;
  commit({ ...parsed.data.data, staging: null, settings: { ...parsed.data.data.settings, sample: false } });
  return true;
}
