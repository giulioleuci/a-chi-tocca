import { z } from "zod";

import { adoptLoggedCycles } from "./domain/cycles";
import { ACCENT_IDS } from "./domain/types";

// Messages are translation keys from lib/language/it.json.
export const nameSchema = z.string().trim().min(1, "error.nameRequired").max(60, "error.nameTooLong");

export const nameFormSchema = z.object({ name: nameSchema });
/** A name that can be left empty, such as a round's. */
export const optionalNameFormSchema = z.object({ name: z.string().trim().max(60, "error.nameTooLong") });
export type NameForm = z.infer<typeof nameFormSchema>;

export const importFormSchema = z.object({
  text: z.string().refine((value) => parseStudentList(value).length > 0, "error.listEmpty"),
});
export type ImportForm = z.infer<typeof importFormSchema>;

/** Turns a pasted list into names: one per line, numbering and bullets dropped, doubles removed. */
export function parseStudentList(text: string): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const name = line
      .replace(/^\s*(?:\d+\s*[.)\-:]?|[-*•])\s+/, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);
    const key = name.toLocaleLowerCase("it");
    if (!name || seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

const ruleFields = {
  callsPerCycle: z.number().int().min(1).max(10),
  cooldownDays: z.number().int().min(0).max(365),
  autoResetEnabled: z.boolean(),
  autoResetDays: z.number().int().min(1).max(365),
  fairness: z.enum(["strict", "weighted", "pure"]),
  excludeAbsentToday: z.boolean(),
  absencesAffectCooldown: z.boolean(),
  preventConsecutiveDays: z.boolean(),
  maxJustifications: z.number().int().min(0).max(20),
};
// Data saved before justifications existed gets the default number.
const ruleSchema = z.object({ ...ruleFields, maxJustifications: ruleFields.maxJustifications.default(2) });
const ruleOverrideSchema = z.object(ruleFields).partial();

const resetsSchema = z.record(z.string(), z.number());

const cycleSchema = z.object({
  cycleNumber: z.number().int(),
  name: z.string().optional(),
  startedAt: z.number(),
  resets: resetsSchema,
  closedAt: z.number().nullable(),
  excluded: z.array(z.string()).optional(),
});

// Data saved when a list had one round in progress and, at most, a list of closed ones.
const legacyPoolSchema = z
  .object({
    cycleNumber: z.number().int(),
    cycleStartedAt: z.number(),
    resets: resetsSchema,
    closed: z.array(z.object({ cycleNumber: z.number().int(), closedAt: z.number(), resets: resetsSchema })).default([]),
  })
  .transform((old) => ({
    current: old.cycleNumber,
    cycles: [
      ...old.closed.map((c) => ({ ...c, startedAt: c.closedAt })),
      { cycleNumber: old.cycleNumber, startedAt: old.cycleStartedAt, resets: old.resets, closedAt: null },
    ],
  }));

const poolSchema = z.union([z.object({ current: z.number().int(), cycles: z.array(cycleSchema) }), legacyPoolSchema]);

const appStateObject = z.object({
  version: z.literal(1),
  classes: z.array(
    z.object({ id: z.string(), name: z.string(), subjectIds: z.array(z.string()), deletedAt: z.number().optional() }),
  ),
  subjects: z.array(z.object({ id: z.string(), name: z.string(), deletedAt: z.number().optional() })),
  students: z.array(
    z.object({ id: z.string(), classId: z.string(), name: z.string(), deletedAt: z.number().optional() }),
  ),
  studentSubjects: z.array(z.object({ studentId: z.string(), subjectId: z.string() })),
  history: z.array(
    z.object({
      id: z.string(),
      timestamp: z.number(),
      studentId: z.string(),
      classId: z.string(),
      subjectId: z.string().nullable(),
      status: z.enum(["CONFIRMED", "ABSENT", "REPLACED", "JUSTIFIED"]),
      cycleNumber: z.number().int(),
      manual: z.boolean().optional(),
      volunteer: z.boolean().optional(),
    }),
  ),
  pools: z.record(z.string(), poolSchema),
  rules: ruleSchema,
  ruleOverrides: z.record(z.string(), ruleOverrideSchema),
  settings: z.object({
    groupingMode: z.enum(["classSubject", "classOnly"]),
    autoAssignSubjects: z.boolean(),
    lastPoolKey: z.string().nullable(),
    batchSize: z.number().int().min(1),
    sample: z.boolean(),
    themeMode: z.enum(["system", "light", "dark"]).default("system"),
    accent: z.enum(ACCENT_IDS).default("lavagna"),
  }),
  staging: z
    .object({
      poolKey: z.string(),
      slots: z.array(z.object({ studentId: z.string(), fallback: z.boolean() })),
      discarded: z.array(z.string()),
    })
    .nullable(),
});

// Rounds that only the log knows about (data from before rounds were saved) become closed rounds.
export const appStateSchema = appStateObject.transform((state) => ({ ...state, pools: adoptLoggedCycles(state.pools, state.history) }));

export const backupSchema = z.object({
  app: z.literal("a-chi-tocca"),
  exportedAt: z.number(),
  data: appStateSchema,
});
