import { check, readJson } from "~/lib/check";
import { reportError } from "~/lib/reportError";
import * as z from "zod/mini";

jest.mock("~/lib/reportError", () => ({ reportError: jest.fn() }));

const Student = z.object({ name: z.string(), grade: z.number() });

test("an unexpected answer is used and reported, without its values", () => {
  const sent = { name: "Maya", grade: "Maya Patel" };
  expect(check(Student, sent, "contest/student")).toBe(sent);
  const [[error]] = jest.mocked(reportError).mock.calls as [[Error]];
  expect(error.message).toBe(
    "Unexpected from contest/student: grade (invalid_type)",
  );
});

test("an expected answer is not reported", () => {
  jest.mocked(reportError).mockClear();
  check(Student, { name: "Maya", grade: 4, later: true }, "contest/student");
  expect(reportError).not.toHaveBeenCalled();
});

test("what the device stored differently counts as nothing", () => {
  expect(readJson(Student, '{"name":"Maya","grade":4}')?.grade).toBe(4);
  for (const text of [null, "", "{", "null", '{"name":"Maya"}'])
    expect(readJson(Student, text)).toBeNull();
});
