import type { AccentId, GroupingMode, RuleConfig, Settings, ThemeMode } from "../domain/types";
import { emptyState } from "../sample";
import { backupSchema } from "../schemas";
import { commit, getState } from "./core";

function patchSettings(patch: Partial<Settings>) {
  const state = getState();
  commit({ ...state, settings: { ...state.settings, ...patch } });
}

export function setGroupingMode(groupingMode: GroupingMode) {
  const state = getState();
  if (state.settings.groupingMode === groupingMode) return;
  commit({ ...state, staging: null, settings: { ...state.settings, groupingMode, lastPoolKey: null } });
}

export function setAutoAssignSubjects(autoAssignSubjects: boolean) {
  patchSettings({ autoAssignSubjects });
}

export function setThemeMode(themeMode: ThemeMode) {
  patchSettings({ themeMode });
}

export function setAccent(accent: AccentId) {
  patchSettings({ accent });
}

/** Changes the general rules (`scope` null), or the ones of a class or of one list. */
export function setRules(scope: string | null, patch: Partial<RuleConfig>) {
  const state = getState();
  if (scope === null) commit({ ...state, rules: { ...state.rules, ...patch } });
  else commit({ ...state, ruleOverrides: { ...state.ruleOverrides, [scope]: { ...state.ruleOverrides[scope], ...patch } } });
}

export function clearRuleOverride(scope: string) {
  const state = getState();
  const ruleOverrides = { ...state.ruleOverrides };
  delete ruleOverrides[scope];
  commit({ ...state, ruleOverrides });
}

/** Removes the example classes and their log; rules and settings stay. */
export function clearSampleData() {
  const state = getState();
  commit({ ...emptyState(), rules: state.rules, settings: { ...state.settings, sample: false, lastPoolKey: null } });
}

export function exportBackup(): string {
  return JSON.stringify({ app: "a-chi-tocca", exportedAt: Date.now(), data: { ...getState(), staging: null } }, null, 2);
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
