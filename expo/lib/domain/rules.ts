import type { RuleConfig } from "./types";

export const DEFAULT_RULES: RuleConfig = {
  callsPerCycle: 1,
  cooldownDays: 0,
  autoResetEnabled: false,
  autoResetDays: 30,
  fairness: "strict",
  excludeAbsentToday: true,
  absencesAffectCooldown: false,
  preventConsecutiveDays: false,
  maxJustifications: 2,
};

/** One list: a class, with a subject when lists are kept per class and subject. */
export function poolKey(classId: string, subjectId: string | null): string {
  return `${classId}|${subjectId ?? ""}`;
}

export function parsePoolKey(key: string): { classId: string; subjectId: string | null } {
  const [classId, subjectId] = key.split("|");
  return { classId, subjectId: subjectId ? subjectId : null };
}

/** General rules, then the class's own, then the ones of that class and subject. */
export function resolveRules(
  general: RuleConfig,
  overrides: Record<string, Partial<RuleConfig>>,
  classId: string,
  subjectId: string | null,
): RuleConfig {
  return {
    ...general,
    ...overrides[classId],
    ...(subjectId ? overrides[poolKey(classId, subjectId)] : undefined),
  };
}
