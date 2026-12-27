import { hasRoomForExample } from "~/components/screens/home/ConceptRow";

jest.mock("~/lib/clients", () => ({ supabase: {} }));

const roots = {
  title: "Simplifying Square Roots",
  inside: "Add, multiply, divide roots",
  example: "√72 = 6√2",
};

it("shows an example only where the title keeps its line", () => {
  expect(hasRoomForExample(roots, 340)).toBe(true);
  expect(hasRoomForExample(roots, 220)).toBe(false);
});

it("leaves out an example that the line below the title has", () => {
  const socks = {
    title: "Pigeonhole Principle",
    inside: "Socks in the dark, being sure",
    example: "Socks in the dark",
  };
  expect(hasRoomForExample(socks, 1000)).toBe(false);
});
