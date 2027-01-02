import { dateOf, dayAndTime, monthDay } from "~/lib/dates";
import { inTimeZone } from "./timeZone";

afterEach(() => {
  jest.restoreAllMocks();
});

test("writes a date and time", () => {
  inTimeZone("America/Chicago");
  expect(dayAndTime("2027-01-02T18:05:00+00:00")).toBe("January 2, 12:05 PM");
  expect(dayAndTime("2027-01-02T06:30:00.123456+00:00")).toBe(
    "January 2, 12:30 AM",
  );
  const date = dateOf("2027-01-02T18:05:00Z");
  expect(monthDay(date, { year: true })).toBe("January 2, 2027");
  expect(monthDay(date, { short: true })).toBe("Jan 2");
});

test("a day without a time is the same day everywhere", () => {
  expect(monthDay(dateOf("2026-12-27"))).toBe("December 27");
});
