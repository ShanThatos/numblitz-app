import { CustomQuiz } from "~/api/customQuizzes";
import { MemberProgress } from "~/api/progress";
import { practiceRows, quizRows } from "~/components/screens/tests/rows";

test("lists the practice tests of both subjects, newest first", () => {
  const at = (day: number) => `2026-12-0${day.toString()}T15:00:00`;
  const progress = {
    practice: {
      tests: [
        { entry: "a", started_at: at(3), score: 90 },
        { entry: "b", started_at: at(1), score: -4 },
      ],
    },
    math_practice: { tests: [{ entry: "c", started_at: at(2), score: 12 }] },
  } as unknown as MemberProgress;
  expect(practiceRows(progress).map((x) => [x.title, x.note, x.value])).toEqual(
    [
      ["Number Sense", "December 3, 3:00 PM", "90 points"],
      ["General Math", "December 2, 3:00 PM", "12 points"],
      ["Number Sense", "December 1, 3:00 PM", "-4 points"],
    ],
  );
  expect(practiceRows(undefined)).toEqual([]);
});

test("a custom quiz has the score of the last time it was finished", () => {
  const taken = [
    { entry: "2", started_at: "", finished: false, correct: null, length: 20 },
    { entry: "1", started_at: "", finished: true, correct: 17, length: 20 },
  ];
  const quiz = { id: "q", topics: [], level: "middle", shuffled: true };
  const rows = quizRows(
    [
      { ...quiz, taken },
      { ...quiz, taken: [] },
    ] as CustomQuiz[],
    [],
  );
  expect(rows.map((x) => x.value)).toEqual(["17 of 20", undefined]);
});
