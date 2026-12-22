import it from "./language/it.json";

export type TranslationKey = keyof typeof it;

const dictionary: Record<string, string> = it;

/** The Italian text for a key, with `{{name}}` placeholders filled from `vars`. */
export function translate(key: TranslationKey, vars?: Record<string, string | number>): string {
  const text = dictionary[key] ?? key;
  return vars ? text.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(vars[name] ?? "")) : text;
}

export function useTranslation() {
  return { t: translate };
}

export function isTranslationKey(value: string | undefined): value is TranslationKey {
  return value !== undefined && value in dictionary;
}
