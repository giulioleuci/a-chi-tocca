import { DEFAULT_RULES, parsePoolKey, poolKey } from "./domain/rules";
import type { AppState, ExtractionHistoryEntity, HistoryStatus, PoolState } from "./domain/types";

const CLASS_3A = [
  "Amato Chiara", "Barbieri Tommaso", "Bianchi Giulia", "Colombo Matteo", "Conti Sara", "De Luca Alessandro",
  "Esposito Martina", "Ferrari Luca", "Fontana Beatrice", "Galli Davide", "Greco Aurora", "Lombardi Federico",
  "Marino Elisa", "Moretti Simone", "Ricci Francesca", "Romano Lorenzo", "Rossi Marco", "Villa Noemi",
];
const CLASS_5B = [
  "Bruno Andrea", "Caruso Ginevra", "Costa Riccardo", "D'Angelo Sofia", "Fabbri Pietro", "Gatti Alice",
  "Leone Gabriele", "Mancini Emma", "Martini Nicolò", "Pellegrini Vittoria", "Rinaldi Edoardo", "Serra Camilla",
  "Testa Leonardo", "Vitale Anna",
];

export function emptyState(): AppState {
  return {
    version: 1,
    classes: [],
    subjects: [],
    students: [],
    studentSubjects: [],
    history: [],
    pools: {},
    rules: DEFAULT_RULES,
    ruleOverrides: {},
    settings: { groupingMode: "classSubject", autoAssignSubjects: true, lastPoolKey: null, batchSize: 1, sample: false, themeMode: "system", accent: "lavagna" },
    staging: null,
  };
}

/** Two example classes with a few weeks of calls behind them, so the first launch shows the app at work. */
export function createSampleState(now: number): AppState {
  let seed = 20260312;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const shuffle = <T,>(items: T[]) => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const moment = (daysAgo: number, hour: number, minute: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, minute, 0, 0);
    return Math.min(d.getTime(), now - 20 * 60_000);
  };

  const state = emptyState();
  state.settings.sample = true;
  state.subjects = [
    { id: "sub_mat", name: "Matematica" },
    { id: "sub_fis", name: "Fisica" },
    { id: "sub_sto", name: "Storia" },
  ];
  state.classes = [
    { id: "cls_3a", name: "3A", subjectIds: ["sub_mat", "sub_fis"] },
    { id: "cls_5b", name: "5B", subjectIds: ["sub_mat", "sub_sto"] },
  ];
  const ids3a = CLASS_3A.map((_, i) => `stu_3a_${i + 1}`);
  const ids5b = CLASS_5B.map((_, i) => `stu_5b_${i + 1}`);
  state.students = [
    ...CLASS_3A.map((name, i) => ({ id: ids3a[i], classId: "cls_3a", name })),
    ...CLASS_5B.map((name, i) => ({ id: ids5b[i], classId: "cls_5b", name })),
  ];
  for (const c of state.classes) {
    for (const s of state.students.filter((x) => x.classId === c.id)) {
      for (const subjectId of c.subjectIds) state.studentSubjects.push({ studentId: s.id, subjectId });
    }
  }

  let n = 0;
  const history: ExtractionHistoryEntity[] = [];
  const add = (
    classId: string,
    subjectId: string,
    studentId: string,
    daysAgo: number,
    cycleNumber: number,
    status: HistoryStatus = "CONFIRMED",
  ) => {
    n += 1;
    history.push({
      id: `his_sample_${n}`,
      timestamp: moment(daysAgo, 8 + (n % 5), 10 + ((n * 7) % 45)),
      studentId,
      classId,
      subjectId,
      status,
      cycleNumber,
    });
  };
  const pools: Record<string, PoolState> = {};
  const start = (classId: string, subjectId: string, cycleNumber: number, daysAgo: number) => {
    const startedAt = moment(daysAgo, 8, 0);
    const cycles = Array.from({ length: cycleNumber }, (_, i) => ({
      cycleNumber: i + 1,
      startedAt,
      resets: {},
      closedAt: i + 1 < cycleNumber ? startedAt : null,
    }));
    pools[poolKey(classId, subjectId)] = { current: cycleNumber, cycles };
  };

  // 3A · Matematica: a first round done, the second under way, one call already made today.
  const firstRound = [31, 31, 29, 29, 27, 27, 24, 24, 22, 22, 20, 20, 17, 17, 15, 15, 13, 13];
  shuffle(ids3a).forEach((id, i) => add("cls_3a", "sub_mat", id, firstRound[i], 1));
  const second = shuffle(ids3a);
  [9, 9, 7, 6, 3, 1, 1, 0].forEach((daysAgo, i) => add("cls_3a", "sub_mat", second[i], daysAgo, 2));
  add("cls_3a", "sub_mat", second[9], 6, 2, "ABSENT");
  add("cls_3a", "sub_mat", second[10], 3, 2, "REPLACED");
  start("cls_3a", "sub_mat", 2, 10);

  const fis = shuffle(ids3a);
  [20, 16, 14, 8, 6, 2].forEach((daysAgo, i) => add("cls_3a", "sub_fis", fis[i], daysAgo, 1));
  start("cls_3a", "sub_fis", 1, 21);

  const mat5 = shuffle(ids5b);
  [24, 24, 21, 18, 14, 11, 8, 4, 2].forEach((daysAgo, i) => add("cls_5b", "sub_mat", mat5[i], daysAgo, 1));
  start("cls_5b", "sub_mat", 1, 25);

  const sto = shuffle(ids5b);
  [11, 7, 3].forEach((daysAgo, i) => add("cls_5b", "sub_sto", sto[i], daysAgo, 1));
  start("cls_5b", "sub_sto", 1, 12);

  state.history = history.sort((a, b) => a.timestamp - b.timestamp);
  state.pools = pools;
  state.settings.lastPoolKey = poolKey("cls_3a", "sub_mat");
  return state;
}

const SAMPLE_CLASSES = new Set(["cls_3a", "cls_5b"]);
const SAMPLE_SUBJECTS = new Set(["sub_mat", "sub_fis", "sub_sto"]);

/** The data without the two example classes; the teacher's own classes, and the subjects they use, stay. */
export function withoutSample(state: AppState): AppState {
  const classes = state.classes.filter((c) => !SAMPLE_CLASSES.has(c.id));
  const students = state.students.filter((s) => !SAMPLE_CLASSES.has(s.classId));
  const history = state.history.filter((r) => !SAMPLE_CLASSES.has(r.classId));
  const studentIds = new Set(students.map((s) => s.id));
  const used = new Set([...classes.flatMap((c) => c.subjectIds), ...history.map((r) => r.subjectId)]);
  const own = <T,>(record: Record<string, T>) =>
    Object.fromEntries(Object.entries(record).filter(([key]) => !SAMPLE_CLASSES.has(parsePoolKey(key).classId)));
  return {
    ...state,
    classes,
    students,
    history,
    subjects: state.subjects.filter((s) => !SAMPLE_SUBJECTS.has(s.id) || used.has(s.id)),
    studentSubjects: state.studentSubjects.filter((x) => studentIds.has(x.studentId)),
    pools: own(state.pools),
    ruleOverrides: own(state.ruleOverrides),
    staging: state.staging && SAMPLE_CLASSES.has(parsePoolKey(state.staging.poolKey).classId) ? null : state.staging,
    settings: { ...state.settings, sample: false, lastPoolKey: null },
  };
}
