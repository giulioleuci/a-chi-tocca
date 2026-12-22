import { z } from "zod";

import { ACCENT_IDS } from "./domain/types";

// Messages are translation keys from lib/language/it.json.
export const nameSchema = z.string().trim().min(1, "error.nameRequired").max(60, "error.nameTooLong");

export const nameFormSchema = z.object({ name: nameSchema });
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

const ruleSchema = z.object({
  callsPerCycle: z.number().int().min(1).max(10),
  cooldownDays: z.number().int().min(0).max(365),
  autoResetEnabled: z.boolean(),
  autoResetDays: z.number().int().min(1).max(365),
  fairness: z.enum(["strict", "weighted", "pure"]),
  excludeAbsentToday: z.boolean(),
  absencesAffectCooldown: z.boolean(),
  preventConsecutiveDays: z.boolean(),
});

export const appStateSchema = z.object({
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
      status: z.enum(["CONFIRMED", "ABSENT", "REPLACED"]),
      cycleNumber: z.number().int(),
      manual: z.boolean().optional(),
    }),
  ),
  pools: z.record(
    z.string(),
    z.object({
      cycleNumber: z.number().int(),
      cycleStartedAt: z.number(),
      resets: z.record(z.string(), z.number()),
      // Absent in data saved before rounds could be closed and reopened.
      closed: z
        .array(z.object({ cycleNumber: z.number().int(), closedAt: z.number(), resets: z.record(z.string(), z.number()) }))
        .default([]),
    }),
  ),
  rules: ruleSchema,
  ruleOverrides: z.record(z.string(), ruleSchema.partial()),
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

export const backupSchema = z.object({
  app: z.literal("a-chi-tocca"),
  exportedAt: z.number(),
  data: appStateSchema,
});
