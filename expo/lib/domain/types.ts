export type HistoryStatus = "CONFIRMED" | "ABSENT" | "REPLACED";
export type FairnessMode = "strict" | "weighted" | "pure";
export type GroupingMode = "classSubject" | "classOnly";
export type ThemeMode = "system" | "light" | "dark";
export const ACCENT_IDS = ["lavagna", "ardesia", "oltremare", "prugna", "terracotta", "grafite"] as const;
export type AccentId = (typeof ACCENT_IDS)[number];

export interface ClassEntity {
  id: string;
  name: string;
  subjectIds: string[];
  /** Soft deletion keeps the class readable in the log. */
  deletedAt?: number;
}

export interface SubjectEntity {
  id: string;
  name: string;
  deletedAt?: number;
}

export interface StudentEntity {
  id: string;
  classId: string;
  name: string;
  deletedAt?: number;
}

export interface StudentSubjectCrossRef {
  studentId: string;
  subjectId: string;
}

export interface ExtractionHistoryEntity {
  id: string;
  timestamp: number;
  studentId: string;
  classId: string;
  /** Null when the list is tracked by class only. */
  subjectId: string | null;
  status: HistoryStatus;
  cycleNumber: number;
  /** Marked by hand from the list, not drawn. */
  manual?: boolean;
}

export interface RuleConfig {
  callsPerCycle: number;
  cooldownDays: number;
  autoResetEnabled: boolean;
  autoResetDays: number;
  fairness: FairnessMode;
  excludeAbsentToday: boolean;
  absencesAffectCooldown: boolean;
  preventConsecutiveDays: boolean;
}

/** A round that was closed: its calls stay in the log and it can be reopened. */
export interface ClosedCycle {
  cycleNumber: number;
  closedAt: number;
  resets: Record<string, number>;
}

export interface PoolState {
  cycleNumber: number;
  cycleStartedAt: number;
  /** Per student: calls before this moment no longer count in the round or the pause. */
  resets: Record<string, number>;
  closed: ClosedCycle[];
}

export interface StagedSlot {
  studentId: string;
  /** Drawn although paused, because nobody else was available. */
  fallback: boolean;
}

export interface Staging {
  poolKey: string;
  slots: StagedSlot[];
  /** Students set aside in this draw: never offered again as a replacement. */
  discarded: string[];
}

export interface Settings {
  groupingMode: GroupingMode;
  autoAssignSubjects: boolean;
  lastPoolKey: string | null;
  batchSize: number;
  /** True while the app still holds the example data. */
  sample: boolean;
  themeMode: ThemeMode;
  accent: AccentId;
}

export interface AppState {
  version: 1;
  classes: ClassEntity[];
  subjects: SubjectEntity[];
  students: StudentEntity[];
  studentSubjects: StudentSubjectCrossRef[];
  history: ExtractionHistoryEntity[];
  pools: Record<string, PoolState>;
  rules: RuleConfig;
  /** Keyed by class id, or by list key for one class and subject. */
  ruleOverrides: Record<string, Partial<RuleConfig>>;
  settings: Settings;
  staging: Staging | null;
}
