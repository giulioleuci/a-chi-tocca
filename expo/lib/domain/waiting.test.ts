import { expect, test } from "bun:test";

import type { ExtractionHistoryEntity, HistoryStatus } from "./types";
import { waitingOrder } from "./waiting";

const at = (day: number, hour = 9) => new Date(2026, 2, day, hour).getTime();
const NOW = at(20, 10);
let seq = 0;
function rec(studentId: string, timestamp: number, status: HistoryStatus = "CONFIRMED"): ExtractionHistoryEntity {
  seq += 1;
  return { id: `h${seq}`, timestamp, studentId, classId: "c", subjectId: null, status, cycleNumber: 1 };
}

test("never called first, then whoever was called longest ago", () => {
  const order = waitingOrder(["s1", "s2", "s3"], [rec("s1", at(19)), rec("s3", at(5)), rec("s3", at(1))], NOW);
  expect(order.map((w) => w.studentId)).toEqual(["s2", "s3", "s1"]);
  expect(order.map((w) => w.days)).toEqual([null, 15, 1]);
  expect(order[1].totalCalls).toBe(2);
});

test("absences, replacements and justifications are not calls", () => {
  const order = waitingOrder(["s1", "s2"], [rec("s1", at(10)), rec("s2", at(19), "ABSENT"), rec("s2", at(18), "JUSTIFIED"), rec("s2", at(17), "REPLACED")], NOW);
  expect(order[0]).toEqual({ studentId: "s2", totalCalls: 0, lastCalledAt: null, days: null });
});

test("called the same day: fewer calls first", () => {
  const order = waitingOrder(["s1", "s2"], [rec("s1", at(10, 8)), rec("s1", at(2)), rec("s2", at(10, 12))], NOW);
  expect(order.map((w) => w.studentId)).toEqual(["s2", "s1"]);
});
