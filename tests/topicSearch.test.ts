import { searchTopics, topicEntries, Topics } from "~/lib/topicSearch";

const tab = (label: string, ...find: string[]) => ({
  label,
  find: find.length ? find : null,
  problem: null,
});

const entries = topicEntries(
  [
    { name: "primes", title: "Prime Numbers" },
    { name: "by_125", title: "Multiplying by 125" },
    { name: "gcd", title: "Greatest Common Divisor" },
    { name: "averages", title: "Averages" },
    { name: "percent", title: "Percent of a Number" },
    { name: "triangles", title: "Pythagorean Theorem" },
    { name: "no_topics", title: "Squares" },
  ],
  {
    primes: { find: null, tabs: [] },
    gcd: {
      find: ["GCD", "GCF", "greatest common factor"],
      tabs: [tab("What the GCD is"), tab("Quick way", "Euclidean algorithm")],
    },
    averages: { find: null, tabs: [tab("What an average is"), tab("Mean")] },
    percent: {
      find: null,
      tabs: [
        tab("Out of 100"),
        tab("Discounts & tax", "sale price"),
        tab("Simple interest", "bank"),
      ],
    },
    triangles: { find: ["Pythagorean theorem", "hypotenuse"], tabs: [] },
  } satisfies Record<string, Topics>,
);

const search = (text: string) =>
  searchTopics(entries, text).map(({ name, part }) =>
    part ? `${name} ${part.toString()}` : name,
  );

test("finds a page by its title and by other words for it", () => {
  expect(search("prime numbers")).toEqual(["primes"]);
  expect(search("gcf")).toEqual(["gcd"]);
  expect(search("Greatest common factors")).toEqual(["gcd"]);
  expect(search("pythag")).toEqual(["triangles"]);
  // Until the topics are loaded, the titles are enough.
  expect(search("square")).toEqual(["no_topics"]);
});

test("finds the tab that teaches it", () => {
  expect(search("mean")).toEqual(["averages 2"]);
  expect(search("discount")).toEqual(["percent 2"]);
  expect(search("how to find simple interest")).toEqual(["percent 3"]);
});

test("doesn't take one number for another", () => {
  expect(search("multiply by 125")).toEqual(["by_125"]);
  expect(search("multiply by 12")).toEqual([]);
});

test("forgives typing mistakes only when nothing else fits", () => {
  expect(search("pythagoren")).toEqual(["triangles"]);
  expect(search("intrest")).toEqual(["percent 3"]);
  expect(search("prine numbers")).toEqual(["primes"]);
  expect(search("mode")).toEqual([]);
  expect(search("rime")).toEqual([]);
});

test("needs something to look for", () => {
  expect(search(" ?! ")).toEqual([]);
});

it("puts a page about the words before pages with a tab about them", () => {
  const cubes = topicEntries(
    [
      { name: "grid", title: "Paths on a Grid" },
      { name: "cubes", title: "Sum & Difference of Cubes" },
    ],
    { grid: { find: null, tabs: [tab("Paths on cubes")] } },
  );
  expect(searchTopics(cubes, "cubes").map(({ name }) => name)).toEqual([
    "cubes",
    "grid",
  ]);
});
