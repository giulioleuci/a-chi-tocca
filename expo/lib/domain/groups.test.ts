import { expect, test } from "bun:test";

import { makeGroups } from "./groups";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `s${i + 1}`);
const sizes = (groups: string[][]) => groups.map((g) => g.length).sort((a, b) => b - a);

test("every student ends up in exactly one group", () => {
  const groups = makeGroups(ids(17), "size", 3);
  expect(groups.flat().sort()).toEqual(ids(17).sort());
});

test("by number of groups: the sizes differ by one at most", () => {
  expect(sizes(makeGroups(ids(18), "count", 4))).toEqual([5, 5, 4, 4]);
});

test("by group size: the students left over join other groups, nobody is alone", () => {
  expect(sizes(makeGroups(ids(17), "size", 2))).toEqual([3, 2, 2, 2, 2, 2, 2, 2]);
  expect(sizes(makeGroups(ids(17), "size", 3))).toEqual([4, 4, 3, 3, 3]);
});

test("fewer students than the group size make one group; more groups than students make one each", () => {
  expect(sizes(makeGroups(ids(2), "size", 4))).toEqual([2]);
  expect(sizes(makeGroups(ids(3), "count", 5))).toEqual([1, 1, 1]);
  expect(makeGroups([], "count", 3)).toEqual([]);
});

test("shuffling again gives different groups", () => {
  const key = (g: string[][]) => JSON.stringify(g);
  const seen = new Set(Array.from({ length: 10 }, () => key(makeGroups(ids(18), "count", 4))));
  expect(seen.size).toBeGreaterThan(1);
});
