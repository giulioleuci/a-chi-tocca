import { describe, expect, test } from "bun:test";

import { canJustify, computeStatuses, drawStudents, resolveCycle, type PoolInput } from "./extraction";
import { DEFAULT_RULES } from "./rules";
import type { ExtractionHistoryEntity, HistoryStatus, RuleConfig } from "./types";

const at = (day: number, hour = 9) => new Date(2026, 2, day, hour).getTime();
const NOW = at(20, 10);
const ids = (n: number) => Array.from({ length: n }, (_, i) => `s${i + 1}`);

let seq = 0;
function rec(studentId: string, timestamp: number, status: HistoryStatus = "CONFIRMED", cycleNumber = 1): ExtractionHistoryEntity {
  seq += 1;
  return { id: `h${seq}`, timestamp, studentId, classId: "c", subjectId: null, status, cycleNumber };
}

function pool(over: Partial<PoolInput> & { rules?: Partial<RuleConfig> } = {}): PoolInput {
  return {
    studentIds: ids(5),
    history: [],
    cycle: { cycleNumber: 1, cycleStartedAt: at(1) },
    resets: {},
    now: NOW,
    ...over,
    rules: { ...DEFAULT_RULES, ...over.rules },
  };
}

/** A repeatable random source. */
function seeded(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const state = (input: PoolInput, id: string) => computeStatuses(input).find((s) => s.studentId === id)?.state;

describe("calls per round", () => {
  test("one call per round by default: a called student is not drawn again", () => {
    const input = pool({ history: [rec("s1", at(18)), rec("s2", at(19))] });
    for (let i = 0; i < 40; i += 1) {
      const { picked } = drawStudents(input, 3, { random: seeded(i) });
      expect(picked.map((p) => p.studentId).sort()).toEqual(["s3", "s4", "s5"]);
    }
  });

  test("with two calls per round a student called once stays in the draw", () => {
    const input = pool({ rules: { callsPerCycle: 2 }, history: [rec("s1", at(10))] });
    expect(state(input, "s1")).toBe("eligible");
    expect(state(pool({ rules: { callsPerCycle: 2 }, history: [rec("s1", at(10)), rec("s1", at(12))] }), "s1")).toBe("completed");
  });

  test("calls of an earlier round do not count in the current one", () => {
    const input = pool({ cycle: { cycleNumber: 2, cycleStartedAt: at(15) }, history: [rec("s1", at(5), "CONFIRMED", 1)] });
    expect(state(input, "s1")).toBe("eligible");
  });
});

describe("pause days", () => {
  test("a student called 2 days ago is paused with 3 pause days and free with 2", () => {
    const history = [rec("s1", at(18))];
    expect(state(pool({ rules: { callsPerCycle: 2, cooldownDays: 3 }, history }), "s1")).toBe("cooldown");
    expect(state(pool({ rules: { callsPerCycle: 2, cooldownDays: 2 }, history }), "s1")).toBe("eligible");
  });

  test("the pause holds across rounds", () => {
    const input = pool({
      rules: { cooldownDays: 5 },
      cycle: { cycleNumber: 2, cycleStartedAt: at(19) },
      history: [rec("s1", at(18), "CONFIRMED", 1)],
    });
    expect(state(input, "s1")).toBe("cooldown");
  });

  test("when everyone is paused the draw falls back to them with a warning", () => {
    const history = ids(5).map((id) => rec(id, at(19)));
    const result = drawStudents(pool({ rules: { callsPerCycle: 2, cooldownDays: 3 }, history }), 2, { random: seeded() });
    expect(result.picked).toHaveLength(2);
    expect(result.picked.every((p) => p.fallback)).toBe(true);
    expect(result.warnings).toContain("COOLDOWN_FALLBACK");
  });
});

describe("automatic reset", () => {
  test("a new round starts once the interval has passed", () => {
    const rules = { ...DEFAULT_RULES, autoResetEnabled: true, autoResetDays: 14 };
    const fresh = resolveCycle({ cycleNumber: 1, cycleStartedAt: at(7) }, rules, NOW);
    expect(fresh.expired).toBe(false);
    const old = resolveCycle({ cycleNumber: 1, cycleStartedAt: at(6) }, rules, NOW);
    expect(old.expired).toBe(true);
    expect(old.cycle.cycleNumber).toBe(2);
  });

  test("it never resets while the option is off", () => {
    const { expired } = resolveCycle({ cycleNumber: 1, cycleStartedAt: at(1) }, { ...DEFAULT_RULES, autoResetDays: 1 }, NOW);
    expect(expired).toBe(false);
  });

  test("a draw after the interval puts everyone back in the list", () => {
    const history = ids(5).map((id) => rec(id, at(2)));
    const result = drawStudents(
      pool({ rules: { autoResetEnabled: true, autoResetDays: 7 }, history }),
      5,
      { random: seeded() },
    );
    expect(result.warnings).toContain("CYCLE_EXPIRED");
    expect(result.cycle.cycleNumber).toBe(2);
    expect(result.picked).toHaveLength(5);
  });
});

describe("fairness", () => {
  test("strict: only students with the fewest calls in the round are drawn", () => {
    const input = pool({
      rules: { callsPerCycle: 3, fairness: "strict" },
      history: [rec("s1", at(10)), rec("s2", at(10)), rec("s3", at(10)), rec("s3", at(12))],
    });
    for (let i = 0; i < 40; i += 1) {
      const { picked } = drawStudents(input, 2, { random: seeded(i) });
      expect(picked.map((p) => p.studentId).sort()).toEqual(["s4", "s5"]);
    }
  });

  test("weighted: students with fewer calls come up more often", () => {
    const history = [
      ...[2, 3, 4, 5].map((d) => rec("s1", at(d), "CONFIRMED", 1)),
      ...[2, 3, 4, 5].map((d) => rec("s2", at(d), "CONFIRMED", 1)),
    ];
    const input = pool({
      studentIds: ["s1", "s2", "s3"],
      rules: { fairness: "weighted" },
      cycle: { cycleNumber: 2, cycleStartedAt: at(15) },
      history,
    });
    const random = seeded(7);
    const counts: Record<string, number> = { s1: 0, s2: 0, s3: 0 };
    for (let i = 0; i < 3000; i += 1) counts[drawStudents(input, 1, { random }).picked[0].studentId] += 1;
    expect(counts.s3).toBeGreaterThan(counts.s1 * 3);
    expect(counts.s3).toBeGreaterThan(counts.s2 * 3);
    expect(counts.s1).toBeGreaterThan(0);
  });

  test("pure: every free student has the same chance", () => {
    const input = pool({
      studentIds: ["s1", "s2"],
      rules: { fairness: "pure", callsPerCycle: 9 },
      history: [2, 3, 4, 5].map((d) => rec("s1", at(d))),
    });
    const random = seeded(3);
    let first = 0;
    for (let i = 0; i < 4000; i += 1) if (drawStudents(input, 1, { random }).picked[0].studentId === "s1") first += 1;
    expect(first).toBeGreaterThan(1800);
    expect(first).toBeLessThan(2200);
  });
});

describe("absences", () => {
  test("a student marked absent today is left out, and is back tomorrow", () => {
    const history = [rec("s1", at(20, 8), "ABSENT")];
    expect(state(pool({ history }), "s1")).toBe("absent");
    expect(state(pool({ history, now: at(21, 10) }), "s1")).toBe("eligible");
  });

  test("with the option off an absent student stays in the draw", () => {
    const input = pool({ rules: { excludeAbsentToday: false }, history: [rec("s1", at(20, 8), "ABSENT")] });
    expect(state(input, "s1")).toBe("eligible");
  });

  test("an absence is not a call", () => {
    const [status] = computeStatuses(pool({ studentIds: ["s1"], history: [rec("s1", at(18), "ABSENT"), rec("s1", at(17), "REPLACED")] }));
    expect(status.callsInCycle).toBe(0);
    expect(status.totalCalls).toBe(0);
    expect(status.absences).toBe(1);
  });

  test("absences start the pause only when the option is on", () => {
    const history = [rec("s1", at(19), "ABSENT")];
    expect(state(pool({ rules: { cooldownDays: 3, absencesAffectCooldown: true }, history }), "s1")).toBe("cooldown");
    expect(state(pool({ rules: { cooldownDays: 3, absencesAffectCooldown: false }, history }), "s1")).toBe("eligible");
  });
});

describe("consecutive days", () => {
  test("a student called yesterday is skipped, even right after a new round", () => {
    const input = pool({
      rules: { preventConsecutiveDays: true },
      cycle: { cycleNumber: 2, cycleStartedAt: NOW },
      history: [rec("s1", at(19), "CONFIRMED", 1)],
    });
    expect(state(input, "s1")).toBe("consecutive");
    for (let i = 0; i < 30; i += 1) {
      expect(drawStudents(input, 4, { random: seeded(i) }).picked.map((p) => p.studentId)).not.toContain("s1");
    }
  });

  test("a student called two days ago is free", () => {
    const input = pool({
      rules: { preventConsecutiveDays: true },
      cycle: { cycleNumber: 2, cycleStartedAt: NOW },
      history: [rec("s1", at(18), "CONFIRMED", 1)],
    });
    expect(state(input, "s1")).toBe("eligible");
  });
});

describe("edge cases", () => {
  test("asking for more students than are free returns the free ones and a warning", () => {
    const input = pool({ history: [rec("s1", at(18)), rec("s2", at(18)), rec("s3", at(18))] });
    const result = drawStudents(input, 4, { random: seeded() });
    expect(result.picked).toHaveLength(2);
    expect(result.warnings).toContain("NOT_ENOUGH");
    expect(result.cycle.cycleNumber).toBe(1);
  });

  test("the same student is never drawn twice in one draw", () => {
    for (let i = 0; i < 50; i += 1) {
      const picked = drawStudents(pool({ rules: { fairness: "pure" } }), 5, { random: seeded(i) }).picked.map((p) => p.studentId);
      expect(new Set(picked).size).toBe(5);
    }
  });

  test("when everyone has been called a new round begins", () => {
    const history = ids(5).map((id) => rec(id, at(10)));
    const result = drawStudents(pool({ history }), 2, { random: seeded() });
    expect(result.warnings).toContain("NEW_CYCLE");
    expect(result.cycle).toEqual({ cycleNumber: 2, cycleStartedAt: NOW });
    expect(result.picked).toHaveLength(2);
  });

  test("the round waits for a student absent or justified today", () => {
    for (const status of ["ABSENT", "JUSTIFIED"] as const) {
      const result = drawStudents(pool({ studentIds: ["s1", "s2"], history: [rec("s1", at(10)), rec("s2", NOW, status)] }), 1);
      expect(result.picked).toEqual([]);
      expect(result.cycle.cycleNumber).toBe(1);
      expect(result.warnings).toContain("WAITING");
    }
    // Already called in this round, so their absence holds nothing up.
    const history = [rec("s1", at(10)), rec("s2", at(10)), rec("s2", NOW, "ABSENT")];
    expect(drawStudents(pool({ studentIds: ["s1", "s2"], history }), 1).warnings).toContain("NEW_CYCLE");
  });

  test("a replacement never picks a student already drawn or set aside, and starts no new round", () => {
    const history = [rec("s1", at(10)), rec("s2", at(10)), rec("s3", at(10))];
    const result = drawStudents(pool({ history }), 1, { exclude: ["s4"], allowNewCycle: false, random: seeded() });
    expect(result.picked).toEqual([{ studentId: "s5", fallback: false }]);
    const none = drawStudents(pool({ history }), 1, { exclude: ["s4", "s5"], allowNewCycle: false, random: seeded() });
    expect(none.picked).toHaveLength(0);
    expect(none.cycle.cycleNumber).toBe(1);
    expect(none.warnings).toContain("NOT_ENOUGH");
  });

  test("an empty list draws nobody", () => {
    const result = drawStudents(pool({ studentIds: [] }), 1);
    expect(result.picked).toHaveLength(0);
    expect(result.warnings).toContain("EMPTY_POOL");
  });

  test("resetting one student puts them back in the round", () => {
    const history = [rec("s1", at(18))];
    expect(state(pool({ history }), "s1")).toBe("completed");
    expect(state(pool({ history, resets: { s1: at(19) } }), "s1")).toBe("eligible");
  });
});

describe("justifications", () => {
  test("a student justified today is not drawn, whatever the absence rule says", () => {
    const input = pool({ rules: { excludeAbsentToday: false }, history: [rec("s1", at(20, 8), "JUSTIFIED")] });
    expect(state(input, "s1")).toBe("justified");
    for (let i = 0; i < 40; i += 1) {
      expect(drawStudents(input, 5, { random: seeded(i) }).picked.map((p) => p.studentId)).not.toContain("s1");
    }
  });

  test("the day after, the student is back in the draw and the justification stays used", () => {
    const input = pool({ history: [rec("s1", at(19), "JUSTIFIED")] });
    const s1 = computeStatuses(input).find((s) => s.studentId === "s1");
    expect(s1?.state).toBe("eligible");
    expect(s1?.justifications).toBe(1);
  });

  test("a justification is not a call", () => {
    const s1 = computeStatuses(pool({ history: [rec("s1", at(19), "JUSTIFIED")] })).find((s) => s.studentId === "s1");
    expect(s1?.callsInCycle).toBe(0);
    expect(s1?.totalCalls).toBe(0);
  });

  test("a student can justify only while some of the list's justifications are left", () => {
    const used = [rec("s1", at(10), "JUSTIFIED"), rec("s1", at(12), "JUSTIFIED")];
    const [two] = computeStatuses(pool({ studentIds: ["s1"], history: used }));
    expect(canJustify(two, { ...DEFAULT_RULES, maxJustifications: 2 })).toBe(false);
    expect(canJustify(two, { ...DEFAULT_RULES, maxJustifications: 3 })).toBe(true);
    const [none] = computeStatuses(pool({ studentIds: ["s1"] }));
    expect(canJustify(none, { ...DEFAULT_RULES, maxJustifications: 0 })).toBe(false);
  });

  test("justifications used in every round of the list count together", () => {
    const [s1] = computeStatuses(pool({ studentIds: ["s1"], history: [rec("s1", at(3), "JUSTIFIED", 1), rec("s1", at(12), "JUSTIFIED", 2)] }));
    expect(s1.justifications).toBe(2);
  });
});

describe("students left out of the round for good", () => {
  test("an excluded student is never drawn", () => {
    for (let seed = 1; seed <= 40; seed += 1) {
      const result = drawStudents(pool({ excluded: ["s2", "s4"] }), 5, { random: seeded(seed) });
      expect(result.picked.map((p) => p.studentId).sort()).toEqual(["s1", "s3", "s5"]);
    }
  });

  test("not even when nobody else is left, or as a fallback for paused students", () => {
    const alone = drawStudents(pool({ studentIds: ["s1"], excluded: ["s1"] }), 1);
    expect(alone.picked).toEqual([]);
    const paused = pool({ studentIds: ["s1", "s2"], excluded: ["s1"], history: [rec("s2", at(19), "CONFIRMED", 2)], rules: { cooldownDays: 5 } });
    expect(drawStudents(paused, 2).picked).toEqual([{ studentId: "s2", fallback: true }]);
  });

  test("the round is over once everyone else has been called", () => {
    const input = pool({ studentIds: ["s1", "s2"], excluded: ["s1"], history: [rec("s2", at(10))] });
    expect(state(input, "s1")).toBe("excluded");
    const result = drawStudents(input, 1);
    expect(result.warnings).toContain("NEW_CYCLE");
    expect(result.picked).toEqual([{ studentId: "s2", fallback: false }]);
  });
});
