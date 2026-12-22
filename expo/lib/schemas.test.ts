import { expect, test } from "bun:test";

import { emptyState } from "./sample";
import { appStateSchema, parseStudentList } from "./schemas";

test("a pasted list gives one student per line, without numbering, blanks or doubles", () => {
  const text = "1. Rossi Marco\n2) Bianchi Giulia\n\n  - Conti   Sara \nrossi marco\n3 Esposito Luca";
  expect(parseStudentList(text)).toEqual(["Rossi Marco", "Bianchi Giulia", "Conti Sara", "Esposito Luca"]);
});

test("data saved when a list had a single round in progress opens with that round active and the closed ones kept", () => {
  const { DEFAULT_RULES } = require("./domain/rules");
  const parsed = appStateSchema.parse({
    version: 1,
    classes: [],
    subjects: [],
    students: [],
    studentSubjects: [],
    history: [],
    pools: { "c|": { cycleNumber: 2, cycleStartedAt: 20, resets: { s1: 5 }, closed: [{ cycleNumber: 1, closedAt: 10, resets: {} }] } },
    rules: DEFAULT_RULES,
    ruleOverrides: {},
    settings: { groupingMode: "classSubject", autoAssignSubjects: true, lastPoolKey: null, batchSize: 1, sample: false },
    staging: null,
  });
  expect(parsed.pools["c|"]).toEqual({
    current: 2,
    cycles: [
      { cycleNumber: 1, startedAt: 10, resets: {}, closedAt: 10 },
      { cycleNumber: 2, startedAt: 20, resets: { s1: 5 }, closedAt: null },
    ],
  });
});

test("data saved before justifications existed loads with two per student, and list rules stay partial", () => {
  const { maxJustifications: _dropped, ...oldRules } = emptyState().rules;
  const parsed = appStateSchema.parse({ ...emptyState(), rules: oldRules, ruleOverrides: { "c|m": { cooldownDays: 3 } } });
  expect(parsed.rules.maxJustifications).toBe(2);
  expect(parsed.ruleOverrides["c|m"]).toEqual({ cooldownDays: 3 });
});
