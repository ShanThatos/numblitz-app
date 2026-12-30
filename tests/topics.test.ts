import { hasRoomForExample } from "~/components/screens/home/Topics";
import { areNumbers, groupTopics, labelOf } from "~/lib/topicGroups";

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

const five = {
  title: "Multiplying by 5",
  section: "Multiplying by X",
  short: "5",
};
const elevens = {
  ...five,
  title: "Dividing by 11, 101 & 111",
  short: "11, 101 & 111",
};
const foil = { title: "FOIL", section: "Any numbers", short: null };

it("puts topics under their headings, in their order", () => {
  expect(groupTopics([five, foil, elevens])).toEqual([
    { section: "Multiplying by X", topics: [five, elevens] },
    { section: "Any numbers", topics: [foil] },
  ]);
  expect(groupTopics([{ section: null }])).toHaveLength(1);
});

it("draws keys only where every name is a number", () => {
  expect(labelOf(foil)).toBe("FOIL");
  expect(areNumbers([five, elevens])).toBe(true);
  expect(areNumbers([five, foil])).toBe(false);
  expect(areNumbers([{ title: "Squaring", short: "40 to 50" }])).toBe(false);
});
