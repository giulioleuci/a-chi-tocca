import { expect, test } from "bun:test";

import { parseStudentList } from "./schemas";

test("a pasted list gives one student per line, without numbering, blanks or doubles", () => {
  const text = "1. Rossi Marco\n2) Bianchi Giulia\n\n  - Conti   Sara \nrossi marco\n3 Esposito Luca";
  expect(parseStudentList(text)).toEqual(["Rossi Marco", "Bianchi Giulia", "Conti Sara", "Esposito Luca"]);
});
