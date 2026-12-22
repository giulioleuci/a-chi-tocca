import { describe, expect, test } from "bun:test";

import { listCycles, newPool, nextCycleNumber, switchCycle } from "./cycles";
import { computeStatuses, drawStudents } from "./extraction";
import { DEFAULT_RULES } from "./rules";
import type { ExtractionHistoryEntity, PoolState } from "./types";

const NOW = new Date(2026, 2, 20, 10).getTime();
let seq = 0;
function call(studentId: string, cycleNumber: number, daysAgo = 5): ExtractionHistoryEntity {
  seq += 1;
  return { id: `h${seq}`, timestamp: NOW - daysAgo * 86_400_000, studentId, classId: "c", subjectId: null, status: "CONFIRMED", cycleNumber };
}

describe("closing a round", () => {
  test("the closed round is saved and the next number starts", () => {
    const history = [call("s1", 1)];
    const pool = switchCycle({ ...newPool(0), resets: { s2: 5 } }, nextCycleNumber(newPool(0), history), history, NOW);
    expect(pool.cycleNumber).toBe(2);
    expect(pool.resets).toEqual({});
    expect(pool.closed).toEqual([{ cycleNumber: 1, closedAt: NOW, resets: { s2: 5 } }]);
  });

  test("a round without any record is not kept", () => {
    const pool = switchCycle(newPool(0), 2, [], NOW);
    expect(pool.closed).toEqual([]);
    expect(listCycles(pool, []).map((c) => c.cycleNumber)).toEqual([2]);
  });
});

describe("reopening a closed round", () => {
  const history = [call("s1", 1), call("s2", 1), call("s3", 2)];
  const closedOne: PoolState = { cycleNumber: 2, cycleStartedAt: 0, resets: {}, closed: [{ cycleNumber: 1, closedAt: 10, resets: { s2: NOW } }] };
  const reopened = switchCycle(closedOne, 1, history, NOW);

  test("it becomes the round in progress, with its calls and its put-back students", () => {
    expect(reopened.cycleNumber).toBe(1);
    expect(reopened.resets).toEqual({ s2: NOW });
    const statuses = computeStatuses({
      studentIds: ["s1", "s2", "s3"],
      history,
      rules: DEFAULT_RULES,
      cycle: reopened,
      resets: reopened.resets,
      now: NOW,
    });
    expect(statuses.map((s) => s.state)).toEqual(["completed", "eligible", "eligible"]);
  });

  test("the round that was in progress is closed and saved, so it can be reopened too", () => {
    expect(reopened.closed.map((c) => c.cycleNumber)).toEqual([2]);
    expect(switchCycle(reopened, 2, history, NOW).cycleNumber).toBe(2);
  });

  test("a new round after a reopened one never reuses the number of a saved round", () => {
    expect(nextCycleNumber(reopened, history)).toBe(3);
    const all = [...history, call("s2", 1, 0), call("s3", 1, 0)];
    const result = drawStudents(
      { studentIds: ["s1", "s2", "s3"], history: all, rules: DEFAULT_RULES, cycle: reopened, resets: {}, now: NOW, nextCycleNumber: nextCycleNumber(reopened, all) },
      1,
    );
    expect(result.warnings).toContain("NEW_CYCLE");
    expect(result.cycle.cycleNumber).toBe(3);
  });
});

test("the list of rounds shows the one in progress first, then the closed ones from the latest", () => {
  const history = [call("s1", 1, 9), call("s2", 1, 7), call("s1", 2, 3)];
  const pool: PoolState = { cycleNumber: 3, cycleStartedAt: 0, resets: {}, closed: [{ cycleNumber: 2, closedAt: 50, resets: {} }] };
  const cycles = listCycles(pool, history);
  expect(cycles.map((c) => [c.cycleNumber, c.open, c.calls, c.closedAt])).toEqual([
    [3, true, 0, null],
    [2, false, 1, 50],
    [1, false, 2, null],
  ]);
  expect(cycles[2].firstCallAt).toBe(history[0].timestamp);
  expect(cycles[2].lastCallAt).toBe(history[1].timestamp);
});
