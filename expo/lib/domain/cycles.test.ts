import { describe, expect, test } from "bun:test";

import {
  adoptLoggedCycles,
  closeCycle,
  currentCycle,
  deleteCycle,
  listCycles,
  newPool,
  renameCycle,
  reopenCycle,
  selectCycle,
  setExcluded,
  startCycle,
  succeedCycle,
} from "./cycles";
import { computeStatuses } from "./extraction";
import { DEFAULT_RULES } from "./rules";
import type { ExtractionHistoryEntity, PoolState } from "./types";

const NOW = new Date(2026, 2, 20, 10).getTime();
let seq = 0;
function call(studentId: string, cycleNumber: number, daysAgo = 5): ExtractionHistoryEntity {
  seq += 1;
  return { id: `h${seq}`, timestamp: NOW - daysAgo * 86_400_000, studentId, classId: "c", subjectId: null, status: "CONFIRMED", cycleNumber };
}
const active = (pool: PoolState) => pool.cycles.filter((c) => c.closedAt === null).map((c) => c.cycleNumber);
const states = (pool: PoolState, history: ExtractionHistoryEntity[]) => {
  const cycle = currentCycle(pool);
  return computeStatuses({
    studentIds: ["s1", "s2"],
    history,
    rules: DEFAULT_RULES,
    cycle: { cycleNumber: cycle.cycleNumber, cycleStartedAt: cycle.startedAt },
    resets: cycle.resets,
    now: NOW,
  }).map((s) => s.state);
};

describe("several active rounds in one list", () => {
  const history = [call("s1", 1)];
  const two = startCycle(newPool(0), history, NOW, { name: "Interrogazione" });

  test("a new round is added next to the one already active, with its own name, and is put in use", () => {
    expect(active(two)).toEqual([1, 2]);
    expect(two.current).toBe(2);
    expect(currentCycle(two).name).toBe("Interrogazione");
  });

  test("each active round counts its own calls: switching shows who is still to call in that round", () => {
    expect(states(two, history)).toEqual(["eligible", "eligible"]);
    expect(states(selectCycle(two, 1), history)).toEqual(["completed", "eligible"]);
  });

  test("a round can be renamed, and an empty name takes the name away", () => {
    expect(currentCycle(renameCycle(two, 2, " Esercitazione algebra ")).name).toBe("Esercitazione algebra");
    expect(currentCycle(renameCycle(two, 2, "  ")).name).toBeUndefined();
  });
});

describe("closing a round", () => {
  const two = startCycle(newPool(0), [call("s1", 1)], NOW, { name: "Interrogazione" });
  const history = [call("s1", 1), call("s2", 2)];

  test("closing the round in use hands over to another active round, and the closed one is kept", () => {
    const pool = closeCycle(two, 2, history, NOW);
    expect(pool.current).toBe(1);
    expect(active(pool)).toEqual([1]);
    expect(pool.cycles.find((c) => c.cycleNumber === 2)?.closedAt).toBe(NOW);
  });

  test("closing a round that is not in use leaves the one in use alone", () => {
    expect(closeCycle(two, 1, history, NOW).current).toBe(2);
  });

  test("closing the only active round starts a new one with the same name, so there is always one to draw from", () => {
    const pool = closeCycle(closeCycle(two, 1, history, NOW), 2, history, NOW);
    expect(active(pool)).toEqual([3]);
    expect(currentCycle(pool).name).toBe("Interrogazione");
  });

  test("a closed round cannot be put in use without reopening it", () => {
    expect(selectCycle(closeCycle(two, 1, history, NOW), 1).current).toBe(2);
  });
});

describe("reopening a closed round", () => {
  const history = [call("s1", 1), call("s2", 2)];
  const closed = closeCycle(startCycle(newPool(0), [], NOW), 1, history, NOW);
  const reopened = reopenCycle(closed, 1);

  test("it is active again with its calls and in use, and the other active rounds stay active", () => {
    expect(reopened.current).toBe(1);
    expect(active(reopened)).toEqual([1, 2]);
    expect(states(reopened, history)).toEqual(["completed", "eligible"]);
  });
});

test("when everyone has been called the round is closed and followed by a new one with the same name", () => {
  const pool = succeedCycle(startCycle(newPool(0), [], NOW, { name: "Interrogazione" }), [call("s1", 2)], NOW);
  expect(pool.current).toBe(3);
  expect(currentCycle(pool).name).toBe("Interrogazione");
  expect(active(pool)).toEqual([1, 3]);
});

describe("deleting a round", () => {
  test("the round is gone and another active one is in use", () => {
    const pool = deleteCycle(startCycle(newPool(0), [], NOW), 2, [], NOW);
    expect(pool.cycles.map((c) => c.cycleNumber)).toEqual([1]);
    expect(pool.current).toBe(1);
  });

  test("deleting the last round leaves a fresh empty one", () => {
    const pool = deleteCycle(newPool(0), 1, [], NOW);
    expect(active(pool)).toHaveLength(1);
  });
});

test("the list of rounds shows the active ones first, then the closed ones, each from the latest", () => {
  const history = [call("s1", 1, 9), call("s2", 1, 7), call("s1", 2, 3)];
  let pool = startCycle(startCycle(startCycle(newPool(0), [], NOW), history, NOW, { name: "Interrogazione" }), history, NOW);
  pool = selectCycle(closeCycle(closeCycle(pool, 1, history, NOW), 4, history, NOW), 2);
  expect(listCycles(pool, history).map((c) => [c.cycleNumber, c.active, c.current, c.calls])).toEqual([
    [3, true, false, 0],
    [2, true, true, 1],
    [4, false, false, 0],
    [1, false, false, 2],
  ]);
  expect(listCycles(pool, history)[0].name).toBe("Interrogazione");
});

test("rounds found only in the log become closed rounds of their list", () => {
  const history = [call("s1", 1, 9), call("s2", 1, 7)];
  const pools = adoptLoggedCycles({ "c|": { current: 2, cycles: [{ cycleNumber: 2, startedAt: 0, resets: {}, closedAt: null }] } }, history);
  expect(pools["c|"].cycles.map((c) => [c.cycleNumber, c.closedAt])).toEqual([
    [1, history[1].timestamp],
    [2, null],
  ]);
});

describe("students left out of a round", () => {
  test("the exclusion holds in that round only, and can be taken back", () => {
    const two = startCycle(newPool(0), [], NOW, { name: "Interrogazione" });
    const out = setExcluded(two, 2, "s1", true);
    expect(out.cycles.find((c) => c.cycleNumber === 2)?.excluded).toEqual(["s1"]);
    expect(out.cycles.find((c) => c.cycleNumber === 1)?.excluded).toBeUndefined();
    expect(setExcluded(out, 2, "s1", false).cycles.find((c) => c.cycleNumber === 2)?.excluded).toBeUndefined();
  });

  test("the round that follows keeps the same students out", () => {
    const next = succeedCycle(setExcluded(newPool(0), 1, "s1", true), [], NOW);
    expect(currentCycle(next).cycleNumber).toBe(2);
    expect(currentCycle(next).excluded).toEqual(["s1"]);
  });
});
