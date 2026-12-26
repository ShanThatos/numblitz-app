import { toPlainText } from "~/lib/math";
import { LISTED_PATHS, pageHead, trickNameIn } from "~/lib/site/pageHead";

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
  "/tournament/sign-in",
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
