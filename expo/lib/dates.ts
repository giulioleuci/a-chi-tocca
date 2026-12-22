import { DAY_MS, dayIndex } from "./domain/extraction";
import { translate } from "./i18n";

const LOCALE = "it-IT";

export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString(LOCALE, { hour: "2-digit", minute: "2-digit" });
}

/** "oggi", "ieri", or a short date such as "lun 14 dic". */
export function formatDay(timestamp: number, now: number): string {
  const diff = dayIndex(now) - dayIndex(timestamp);
  if (diff === 0) return translate("date.today");
  if (diff === 1) return translate("date.yesterday");
  return new Date(timestamp).toLocaleDateString(LOCALE, { weekday: "short", day: "numeric", month: "short" });
}

/** A day number from `dayIndex`, as a short date. */
export function formatDayIndex(day: number, now: number): string {
  const diff = day - dayIndex(now);
  if (diff === 1) return translate("date.tomorrow");
  return new Date(day * DAY_MS).toLocaleDateString(LOCALE, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

/** A short date without the weekday, such as "14 dic". */
export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(LOCALE, { day: "numeric", month: "short" });
}

/** "oggi", "ieri" or "12 giorni fa". */
export function formatDaysAgo(days: number): string {
  if (days <= 0) return translate("date.today");
  if (days === 1) return translate("date.yesterday");
  return translate("history.daysAgo", { n: days });
}
