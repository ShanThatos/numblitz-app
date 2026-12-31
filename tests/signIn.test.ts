import { pageAfterSignIn, signInFor } from "~/lib/signIn";

test.each(["/tests", "/teachers?kind=quiz", "/practice/x/by_11"])(
  "goes back to %s after signing in",
  (page) => {
    expect(pageAfterSignIn(signInFor(page).params.to)).toBe(page);
  },
);

test.each([
  "https://example.com",
  "//example.com",
  "/\\example.com",
  "/a\\b",
  "javascript:alert(1)",
  "tests",
  "/sign-in?to=/tests",
  "",
  undefined,
])("never leads to %s", (page) => {
  expect(pageAfterSignIn(page)).toBeUndefined();
});
