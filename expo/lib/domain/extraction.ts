import type { ExtractionHistoryEntity, RuleConfig } from "./types";

export const DAY_MS = 86_400_000;

/** The calendar day of a moment in the phone's own time zone, as a running day number. */
export function dayIndex(timestamp: number): number {
  const d = new Date(timestamp);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
}

/** excluded: left out of this round for good, so never drawn in it. */
export type StudentState = "eligible" | "completed" | "cooldown" | "consecutive" | "absent" | "justified" | "excluded";

export interface StudentStatus {
  studentId: string;
  state: StudentState;
  callsInCycle: number;
  totalCalls: number;
  absences: number;
  /** Justifications used in this list. */
  justifications: number;
  lastCalledAt: number | null;
  /** Day number from which a paused student can be drawn again. */
  availableOn: number | null;
}

export interface CycleState {
  cycleNumber: number;
  cycleStartedAt: number;
}

export interface PoolInput {
  studentIds: readonly string[];
  /** The records of this list only. */
  history: readonly ExtractionHistoryEntity[];
  rules: RuleConfig;
  cycle: CycleState;
  resets: Readonly<Record<string, number>>;
  /** Students left out of the round for good. */
  excluded?: readonly string[];
  now: number;
  /** The number a new round takes; it skips the numbers of closed rounds. Defaults to the next one. */
  nextCycleNumber?: number;
}

export type DrawWarning = "EMPTY_POOL" | "NOT_ENOUGH" | "COOLDOWN_FALLBACK" | "NEW_CYCLE" | "CYCLE_EXPIRED" | "WAITING";

export interface DrawnStudent {
  studentId: string;
  fallback: boolean;
}

export interface DrawResult {
  picked: DrawnStudent[];
  warnings: DrawWarning[];
  /** The round the draw belongs to; it differs from the input when a new round began. */
  cycle: CycleState;
}

export interface DrawOptions {
  /** Students that cannot be picked: already drawn or set aside in this draw. */
  exclude?: readonly string[];
  /** Returns a number in [0, 1). */
  random?: () => number;
  /** False for a replacement, so the students already drawn stay in their round. */
  allowNewCycle?: boolean;
}

/** Starts the next round when the automatic reset interval has passed. */
export function resolveCycle(
  cycle: CycleState,
  rules: RuleConfig,
  now: number,
  next = cycle.cycleNumber + 1,
): { cycle: CycleState; expired: boolean } {
  if (rules.autoResetEnabled && rules.autoResetDays > 0) {
    if (dayIndex(now) - dayIndex(cycle.cycleStartedAt) >= rules.autoResetDays) {
      return { cycle: { cycleNumber: next, cycleStartedAt: now }, expired: true };
    }
  }
  return { cycle, expired: false };
}

/** Where every student of the list stands in the given round. */
export function computeStatuses(input: PoolInput): StudentStatus[] {
  const { rules, cycle, now } = input;
  const today = dayIndex(now);
  const excluded = new Set(input.excluded ?? []);
  const byStudent = new Map<string, ExtractionHistoryEntity[]>();
  for (const record of input.history) {
    const list = byStudent.get(record.studentId);
    if (list) list.push(record);
    else byStudent.set(record.studentId, [record]);
  }
  return input.studentIds.map((studentId) => {
    const records = byStudent.get(studentId) ?? [];
    const reset = input.resets[studentId] ?? 0;
    let callsInCycle = 0;
    let totalCalls = 0;
    let absences = 0;
    let justifications = 0;
    let lastJustifiedAt: number | null = null;
    let lastCalledAt: number | null = null;
    let lastAbsentAt: number | null = null;
    for (const r of records) {
      if (r.status === "CONFIRMED") {
        totalCalls += 1;
        if (r.timestamp > reset) {
          if (r.cycleNumber === cycle.cycleNumber) callsInCycle += 1;
          if (lastCalledAt === null || r.timestamp > lastCalledAt) lastCalledAt = r.timestamp;
        }
      } else if (r.status === "ABSENT") {
        absences += 1;
        if (r.timestamp > reset && (lastAbsentAt === null || r.timestamp > lastAbsentAt)) lastAbsentAt = r.timestamp;
      } else if (r.status === "JUSTIFIED") {
        justifications += 1;
        if (lastJustifiedAt === null || r.timestamp > lastJustifiedAt) lastJustifiedAt = r.timestamp;
      }
    }
    const lastEvent =
      rules.absencesAffectCooldown && lastAbsentAt !== null ? Math.max(lastAbsentAt, lastCalledAt ?? 0) : lastCalledAt;
    let state: StudentState = "eligible";
    let availableOn: number | null = null;
    if (excluded.has(studentId)) {
      // Out of the round whatever else is true: neither free nor paused, so no draw can reach them.
      state = "excluded";
    } else if (lastJustifiedAt !== null && dayIndex(lastJustifiedAt) === today) {
      // A justification always holds for the whole day, in every round of the list.
      state = "justified";
      availableOn = today + 1;
    } else if (rules.excludeAbsentToday && lastAbsentAt !== null && dayIndex(lastAbsentAt) === today) {
      state = "absent";
      availableOn = today + 1;
    } else if (callsInCycle >= rules.callsPerCycle) {
      state = "completed";
    } else if (rules.cooldownDays > 0 && lastEvent !== null && today - dayIndex(lastEvent) < rules.cooldownDays) {
      state = "cooldown";
      availableOn = dayIndex(lastEvent) + rules.cooldownDays;
    } else if (rules.preventConsecutiveDays && lastCalledAt !== null && today - dayIndex(lastCalledAt) === 1) {
      state = "consecutive";
      availableOn = today + 1;
    }
    return { studentId, state, callsInCycle, totalCalls, absences, justifications, lastCalledAt, availableOn };
  });
}

/** True while the student has a justification left to use in this list. */
export function canJustify(status: StudentStatus, rules: RuleConfig): boolean {
  return status.state !== "justified" && status.justifications < rules.maxJustifications;
}

function pickIndex(length: number, random: () => number): number {
  return Math.min(length - 1, Math.floor(random() * length));
}

function pickOne(candidates: StudentStatus[], rules: RuleConfig, random: () => number): StudentStatus {
  if (rules.fairness === "strict") {
    const fewest = Math.min(...candidates.map((c) => c.callsInCycle));
    const group = candidates.filter((c) => c.callsInCycle === fewest);
    return group[pickIndex(group.length, random)];
  }
  if (rules.fairness === "weighted") {
    const fewest = Math.min(...candidates.map((c) => c.totalCalls));
    const weights = candidates.map((c) => 1 / (1 + c.totalCalls - fewest));
    const total = weights.reduce((sum, w) => sum + w, 0);
    let roll = random() * total;
    for (let i = 0; i < candidates.length; i += 1) {
      roll -= weights[i];
      if (roll < 0) return candidates[i];
    }
    return candidates[candidates.length - 1];
  }
  return candidates[pickIndex(candidates.length, random)];
}

/**
 * Draws up to `count` students from a list.
 *
 * A round every student has finished starts the next one; it waits for those absent or justified today who are still
 * owed a call. When nobody is free only because of a pause,
 * the draw falls back to the paused students and says so.
 */
export function drawStudents(input: PoolInput, count: number, options: DrawOptions = {}): DrawResult {
  const random = options.random ?? Math.random;
  const exclude = new Set(options.exclude ?? []);
  const allowNewCycle = options.allowNewCycle ?? true;
  const warnings: DrawWarning[] = [];
  const next = (c: CycleState) => Math.max(c.cycleNumber + 1, input.nextCycleNumber ?? 0);
  const resolved = resolveCycle(input.cycle, input.rules, input.now, next(input.cycle));
  let cycle = resolved.cycle;
  if (resolved.expired) warnings.push("CYCLE_EXPIRED");

  if (input.studentIds.length === 0) {
    return { picked: [], warnings: [...warnings, "EMPTY_POOL"], cycle };
  }
  const wanted = Math.max(1, Math.floor(count));
  const candidatesIn = (c: CycleState) =>
    computeStatuses({ ...input, cycle: c }).filter((s) => !exclude.has(s.studentId));

  let candidates = candidatesIn(cycle);
  const noneFree = !candidates.some((s) => s.state === "eligible");
  const paused = candidates.some((s) => s.state === "cooldown" || s.state === "consecutive");
  const finished = candidates.some((s) => s.state === "completed");
  const owed = candidates.some(
    (s) => (s.state === "absent" || s.state === "justified") && s.callsInCycle < input.rules.callsPerCycle,
  );
  if (allowNewCycle && noneFree && !paused) {
    if (owed) {
      warnings.push("WAITING");
    } else if (finished) {
      cycle = { cycleNumber: next(cycle), cycleStartedAt: input.now };
      warnings.push("NEW_CYCLE");
      candidates = candidatesIn(cycle);
    }
  }

  const picked: DrawnStudent[] = [];
  let free = candidates.filter((s) => s.state === "eligible");
  while (picked.length < wanted && free.length > 0) {
    const chosen = pickOne(free, input.rules, random);
    picked.push({ studentId: chosen.studentId, fallback: false });
    free = free.filter((s) => s.studentId !== chosen.studentId);
  }

  if (picked.length === 0) {
    let waiting = candidates.filter((s) => s.state === "cooldown" || s.state === "consecutive");
    if (waiting.length > 0) warnings.push("COOLDOWN_FALLBACK");
    while (picked.length < wanted && waiting.length > 0) {
      const chosen = pickOne(waiting, input.rules, random);
      picked.push({ studentId: chosen.studentId, fallback: true });
      waiting = waiting.filter((s) => s.studentId !== chosen.studentId);
    }
  }

  if (picked.length < wanted) warnings.push("NOT_ENOUGH");
  return { picked, warnings, cycle };
}
