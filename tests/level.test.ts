import { isForLevel, levelFor } from "~/lib/level";

jest.mock("~/api/profile", () => ({}));
jest.mock("~/lib/clients", () => ({}));

describe("levelFor", () => {
  it("starts from the grade", () => {
    expect(levelFor(null, 5)).toBe("elementary");
    expect(levelFor(null, 6)).toBe("middle");
  });

  it("shows every trick when nobody gave a grade", () => {
    expect(levelFor(undefined, null)).toBe("middle");
  });

  it("keeps what was picked until the grade changes", () => {
    const choice = { level: "middle", grade: 5 } as const;
    expect(levelFor(choice, 5)).toBe("middle");
    expect(levelFor(choice, 4)).toBe("elementary");
    expect(levelFor({ level: "elementary", grade: null }, null)).toBe(
      "elementary",
    );
  });
});

it("hides only what elementary tests never ask", () => {
  expect(isForLevel({ elementary: "main" }, "elementary")).toBe(true);
  expect(isForLevel({ elementary: null }, "elementary")).toBe(false);
  expect(isForLevel({ elementary: null }, "middle")).toBe(true);
});
