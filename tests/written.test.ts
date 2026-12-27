import { written } from "~/components/screens/results/Review";
import { makeProblem } from "./problems";

jest.mock("~/lib/clients", () => ({ supabase: {} }));

describe("an answer on a results page", () => {
  it.each([
    ["(base 3)", "2010 (base 3)"],
    ["cm", "2010 cm"],
    ["%", "2010%"],
    ["°C", "2010°C"],
    ["(decimal)", "2010"],
    ["", "2010"],
  ])("with the units '%s' reads '%s'", (units, expected) => {
    expect(written({ ...makeProblem(), units }, "2010")).toBe(expected);
  });
});
