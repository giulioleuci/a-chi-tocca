import { parsePoolKey } from "../domain/rules";
import type { AppState, ExtractionHistoryEntity } from "../domain/types";
import { newId } from "../ids";
import { classStudents } from "../selectors";
import { commit, getState } from "./core";
import { dropSlot } from "./draws";

type Entity = { id: string; deletedAt?: number };

/**
 * Removes an entity. One with calls in the log is hidden (`deletedAt`), not erased, so the log stays readable.
 */
function remove<T extends Entity>(items: T[], gone: (item: T) => boolean, inLog: boolean, now: number): T[] {
  if (!inLog) return items.filter((item) => !gone(item));
  return items.map((item) => (gone(item) && !item.deletedAt ? { ...item, deletedAt: now } : item));
}

function inLog(s: AppState, test: (r: ExtractionHistoryEntity) => boolean): boolean {
  return s.history.some(test);
}

/** Drops the students on the board when the list they were drawn from is gone. */
function stagingUnless(s: AppState, gone: (pool: ReturnType<typeof parsePoolKey>) => boolean) {
  return s.staging && gone(parsePoolKey(s.staging.poolKey)) ? null : s.staging;
}

// Subjects

export function addSubject(name: string): string {
  const state = getState();
  const id = newId("sub");
  commit({ ...state, subjects: [...state.subjects, { id, name }] });
  return id;
}

export function renameSubject(id: string, name: string) {
  const state = getState();
  commit({ ...state, subjects: state.subjects.map((x) => (x.id === id ? { ...x, name } : x)) });
}

export function deleteSubject(id: string) {
  const state = getState();
  commit({
    ...state,
    subjects: remove(state.subjects, (x) => x.id === id, inLog(state, (r) => r.subjectId === id), Date.now()),
    classes: state.classes.map((c) => ({ ...c, subjectIds: c.subjectIds.filter((x) => x !== id) })),
    studentSubjects: state.studentSubjects.filter((x) => x.subjectId !== id),
    staging: stagingUnless(state, (pool) => pool.subjectId === id),
  });
}

// Classes

export function addClass(name: string, subjectIds: string[]): string {
  const state = getState();
  const id = newId("cls");
  commit({ ...state, classes: [...state.classes, { id, name, subjectIds }] });
  return id;
}

export function updateClass(id: string, name: string, subjectIds: string[]) {
  const state = getState();
  const current = state.classes.find((c) => c.id === id);
  if (!current) return;
  const students = classStudents(state, id).map((s) => s.id);
  const inClass = new Set(students);
  const added = subjectIds.filter((x) => !current.subjectIds.includes(x));
  const removed = new Set(current.subjectIds.filter((x) => !subjectIds.includes(x)));
  const kept = state.studentSubjects.filter((x) => !(inClass.has(x.studentId) && removed.has(x.subjectId)));
  const links = state.settings.autoAssignSubjects
    ? added.flatMap((subjectId) => students.map((studentId) => ({ studentId, subjectId })))
    : [];
  commit({
    ...state,
    classes: state.classes.map((c) => (c.id === id ? { ...c, name, subjectIds } : c)),
    studentSubjects: [...kept, ...links],
  });
}

export function deleteClass(id: string) {
  const state = getState();
  const now = Date.now();
  const keep = inLog(state, (r) => r.classId === id);
  const inClass = new Set(state.students.filter((s) => s.classId === id).map((s) => s.id));
  commit({
    ...state,
    classes: remove(state.classes, (c) => c.id === id, keep, now),
    students: remove(state.students, (s) => s.classId === id, keep, now),
    studentSubjects: state.studentSubjects.filter((x) => !inClass.has(x.studentId)),
    staging: stagingUnless(state, (pool) => pool.classId === id),
  });
}

// Students

/** Adds students to a class; with the option on, each one takes all the class's subjects. */
export function addStudents(classId: string, names: string[]): number {
  const state = getState();
  const current = state.classes.find((c) => c.id === classId);
  if (!current) return 0;
  const existing = new Set(classStudents(state, classId).map((s) => s.name.toLocaleLowerCase("it")));
  const students = names
    .filter((name) => !existing.has(name.toLocaleLowerCase("it")))
    .map((name) => ({ id: newId("stu"), classId, name }));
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
  const state = getState();
  commit({
    ...state,
    students: state.students.map((s) => (s.id === id ? { ...s, name } : s)),
    studentSubjects: [
      ...state.studentSubjects.filter((x) => x.studentId !== id),
      ...subjectIds.map((subjectId) => ({ studentId: id, subjectId })),
    ],
  });
}

export function deleteStudent(id: string) {
  const state = getState();
  commit({
    ...state,
    students: remove(state.students, (s) => s.id === id, inLog(state, (r) => r.studentId === id), Date.now()),
    studentSubjects: state.studentSubjects.filter((x) => x.studentId !== id),
    staging: dropSlot(state, id, false).staging,
  });
}
