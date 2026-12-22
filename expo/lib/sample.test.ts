import { expect, test } from "bun:test";

import { createSampleState, withoutSample } from "./sample";

test("clearing the examples keeps the teacher's own class and the subjects it uses", () => {
  const state = createSampleState(Date.now());
  state.classes.push({ id: "cls_own", name: "1C", subjectIds: ["sub_mat"] });
  state.students.push({ id: "stu_own", classId: "cls_own", name: "Neri Ada" });
  state.studentSubjects.push({ studentId: "stu_own", subjectId: "sub_mat" });

  const clean = withoutSample(state);

  expect(clean.classes.map((c) => c.id)).toEqual(["cls_own"]);
  expect(clean.students.map((s) => s.id)).toEqual(["stu_own"]);
  expect(clean.subjects.map((s) => s.id)).toEqual(["sub_mat"]);
  expect(clean.studentSubjects).toHaveLength(1);
  expect(clean.history).toEqual([]);
  expect(clean.pools).toEqual({});
  expect(clean.settings.sample).toBe(false);
});
