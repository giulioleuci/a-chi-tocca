import { expect, test } from "bun:test";

import { makeGroups, moveStudent, swapStudents } from "./groups";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `s${i + 1}`);
const sizes = (groups: string[][]) => groups.map((g) => g.length).sort((a, b) => b - a);

test("every student ends up in exactly one group", () => {
  const groups = makeGroups(ids(17), "size", 3);
  expect(groups.flat().sort()).toEqual(ids(17).sort());
});

test("by number of groups: the sizes differ by one at most", () => {
  expect(sizes(makeGroups(ids(18), "count", 4))).toEqual([5, 5, 4, 4]);
});

test("by group size: the number is a maximum, and students who do not fill the groups make smaller ones", () => {
  expect(sizes(makeGroups(ids(17), "size", 2))).toEqual([2, 2, 2, 2, 2, 2, 2, 2, 1]);
  expect(sizes(makeGroups(ids(17), "size", 3))).toEqual([3, 3, 3, 3, 3, 2]);
  expect(sizes(makeGroups(ids(18), "size", 4))).toEqual([4, 4, 4, 3, 3]);
  expect(sizes(makeGroups(ids(18), "size", 3))).toEqual([3, 3, 3, 3, 3, 3]);
});

test("moving a student by hand: into another group, into a new one, and an emptied group disappears", () => {
  const groups = [["a", "b"], ["c"], ["d", "e"]];
  expect(moveStudent(groups, "a", 2)).toEqual([["b"], ["c"], ["d", "e", "a"]]);
  expect(moveStudent(groups, "a", 3)).toEqual([["b"], ["c"], ["d", "e"], ["a"]]);
  expect(moveStudent(groups, "c", 0)).toEqual([["a", "b", "c"], ["d", "e"]]);
  expect(groups).toEqual([["a", "b"], ["c"], ["d", "e"]]);
});

test("two students trade places", () => {
  expect(swapStudents([["a", "b"], ["c", "d"]], "a", "d")).toEqual([["d", "b"], ["c", "a"]]);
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
