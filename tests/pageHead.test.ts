import { readdirSync, readFileSync } from "fs";
import { toPlainText } from "~/lib/math";
import { LISTED_PATHS, pageHead, trickNameIn } from "~/lib/site/pageHead";
import { searchLabels } from "~/lib/site/searchLabels";
import { TEST_PAGES } from "~/lib/site/testPages";

import type { PrintedTest } from "~/api/prints";
import type { Trick } from "~/api/tricks";

const trick = {
  name: "made_up",
  category_name: "misc",
  title: "Made Up",
  lesson: { idea: "Halve $n$, then add $\\frac{1}{2}$.", sections: [] },
} as unknown as Trick;

test("a trick's page has its own title, description and one address", () => {
  expect(pageHead("/practice/other/made_up/", trick)).toEqual({
    title: "Made Up: Mental Math Trick | NumBlitz",
    description: expect.stringContaining("Halve n, then add 1/2.") as string,
    path: "/practice/misc/made_up",
    isListed: true,
  });
});

test("search engines may not list a trick that doesn't exist", () => {
  expect(pageHead("/practice/misc/nope", null).isListed).toBe(false);
  // The database didn't answer, which says nothing about the trick.
  expect(pageHead("/practice/misc/made_up").isListed).toBe(true);
});

// Children's sign-up and accounts.
test.each([
  "/practice/misc/made_up/quiz",
  "/tests",
  "/progress",
  "/profile",
  "/profile/account",
  "/profile/history",
  "/tournament/join",
  "/sign-in",
  "/tournament/permission",
  "/tournament/mail-stop",
  "/membership",
  "/membership/give",
  "/terms",
  "/nope",
])("search engines may not list %s", (path) => {
  expect(pageHead(path, trick).isListed).toBe(false);
  expect(LISTED_PATHS).not.toContain(path);
});

test("every page has a name of its own, written the same way", () => {
  const pages = readdirSync("app", { recursive: true, encoding: "utf8" })
    .filter((file) => /^[^+]*\.tsx$/.test(file) && !file.includes("_layout"))
    .map((file) =>
      `/${file}`
        .replace(/\/\([^)]+\)|(\/index)?\.tsx$/g, "")
        .replace("[model]", "made_up")
        .replace(/\[\w+\]/, "1"),
    );
  expect(pages).toContain("/tutor");
  for (const page of pages) {
    const { title } = pageHead(page || "/", trick);
    expect(title).toMatch(/^[^|:]+(: [^|:]+)? \| NumBlitz$/);
    expect(title).not.toContain("Not Found");
  }
  expect(pageHead("/nope").title).toBe("Page Not Found | NumBlitz");
  expect(pageHead("/practice/misc/nope", null).title).toBe(
    "Page Not Found | NumBlitz",
  );
});

test("the old lists of categories count as the home page", () => {
  expect(pageHead("/practice/misc").path).toBe("/");
});

test("only a trick's page and quiz have a trick", () => {
  expect(trickNameIn("/practice/misc/made_up/quiz")).toBe("made_up");
  expect(trickNameIn("/practice/misc")).toBeUndefined();
});

test.each([
  ["$4\\frac{2}{5} × 3$", "4 2/5 × 3"],
  ["$\\frac{a + 1}{2}$", "(a + 1)/2"],
  ["$125_{6} = 53$", "125 base 6 = 53"],
  ["$x^2 + 2^{n+1}$", "x^2 + 2^(n + 1)"],
  ["$\\sqrt{81} = 9$, or **nine**", "√81 = 9, or nine"],
  ["It costs \\$5, a $90^\\circ$ turn", "It costs $5, a 90° turn"],
])("writes %s as plain text", (source, expected) => {
  expect(toPlainText(source)).toBe(expected);
});

test("a title can say what families search for", () => {
  const { title } = pageHead("/practice/misc/made_up", {
    ...trick,
    searched: "Formula & Trick",
  });
  expect(title).toBe("Made Up: Formula & Trick | NumBlitz");
});

test("search engines learn where a topic stands", () => {
  const labels = searchLabels("/practice/misc/made_up", {
    ...trick,
    family: "multiplying",
    drawer: { title: "Multiplying", tab: "mental" },
  });
  expect(JSON.stringify(labels)).toContain("Mental Math: Multiplying");
  expect(searchLabels("/tests")).toBeUndefined();
});

test("each question on the pages about tests has steps, a topic and no drawing", () => {
  for (const [subject, { questions }] of Object.entries(TEST_PAGES)) {
    for (const [level, places] of Object.entries(questions)) {
      const file =
        subject === "math"
          ? { elementary: "elementary-math", middle: "math" }[level]
          : level;
      const sample = JSON.parse(
        readFileSync(`lib/print/samples/${file ?? ""}.json`, "utf8"),
      ) as PrintedTest;
      for (const at of places) {
        expect(sample.solutions?.[at]?.[0]?.name).toBeTruthy();
        expect(sample.questions[at].name).not.toBe("warmup");
        expect(sample.questions[at].figure).toBeUndefined();
      }
    }
  }
});
