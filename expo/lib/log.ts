import { plural } from "./chrome";
import { formatDate, formatDay, formatTime } from "./dates";
import type { CycleSummary } from "./domain/cycles";
import { dayIndex } from "./domain/extraction";
import { parsePoolKey } from "./domain/rules";
import type { AppState, ExtractionHistoryEntity } from "./domain/types";
import { translate } from "./i18n";
import { registerNumbers } from "./selectors";

export type LogItem =
  | { type: "day"; id: string; label: string }
  | { type: "record"; id: string; title: string; detail: string; value: string; number: number | null; first: boolean; last: boolean; struck: boolean };

/** A round's name, or "Giro" and its number when the teacher gave it none. */
export function cycleTitle(cycle: { cycleNumber: number; name?: string }): string {
  return cycle.name ?? translate("draw.cycle", { n: cycle.cycleNumber });
}

/** Records of the list `key` as rows grouped by day, the latest first. `showCycle` adds each call's round. */
export function logItems(state: AppState, key: string, records: ExtractionHistoryEntity[], now: number, showCycle = true): LogItem[] {
  const students = new Map(state.students.map((s) => [s.id, s.name]));
  const numbers = registerNumbers(state, parsePoolKey(key).classId);
  const titles = new Map((state.pools[key]?.cycles ?? []).map((c) => [c.cycleNumber, cycleTitle(c)]));
  const sorted = [...records].sort((a, b) => b.timestamp - a.timestamp);
  const items: LogItem[] = [];
  sorted.forEach((r, i) => {
    const day = dayIndex(r.timestamp);
    const first = i === 0 || dayIndex(sorted[i - 1].timestamp) !== day;
    const last = i === sorted.length - 1 || dayIndex(sorted[i + 1].timestamp) !== day;
    if (first) items.push({ type: "day", id: `day_${day}`, label: formatDay(r.timestamp, now) });
    const time = formatTime(r.timestamp);
    items.push({
      type: "record",
      id: r.id,
      title: students.get(r.studentId) ?? translate("history.deletedStudent"),
      detail: showCycle ? `${time} · ${titles.get(r.cycleNumber) ?? cycleTitle(r)}` : time,
      value: translate(r.volunteer ? "history.volunteer" : `history.status.${r.status}`),
      number: numbers.get(r.studentId) ?? null,
      first,
      last,
      struck: r.status !== "CONFIRMED",
    });
  });
  return items;
}

/** "13 feb – 3 mar · 18 chiamate" for a round; a named round also says which number it is. */
export function cycleDetail(cycle: CycleSummary): string {
  const number = cycle.name ? [translate("draw.cycle", { n: cycle.cycleNumber })] : [];
  if (cycle.firstCallAt === null || cycle.lastCallAt === null) return [...number, translate("cycles.noCalls")].join(" · ");
  const from = formatDate(cycle.firstCallAt);
  const to = formatDate(cycle.lastCallAt);
  const calls = translate(plural(cycle.calls, "history.calls_one", "history.calls_other"), { n: cycle.calls });
  return [...number, from === to ? from : `${from} – ${to}`, calls].join(" · ");
}

/** "In uso", "Attivo" or "Chiuso". */
export function cycleStatus(cycle: CycleSummary): string {
  return translate(cycle.current ? "cycles.current" : cycle.active ? "cycles.active" : "cycles.closed");
}
