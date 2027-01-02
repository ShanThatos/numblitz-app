import { errorScript } from "~/lib/site/errorScript";

jest.mock("~/lib/site/pageHead", () => ({
  siteUrl: (path: string) => `https://numblitz.app${path}`,
}));

const SITE = "https://numblitz.app";
const CODE = `${SITE}/_expo/static/js/web/entry-abc.js:1:2`;

type Listener = (event: object) => void;

const start = (origin = SITE) => {
  const listeners: Partial<Record<string, Listener>> = {};
  const fetch = jest.fn((_url: string, _options: { body: string }) =>
    Promise.resolve(),
  );
  // eslint-disable-next-line @typescript-eslint/no-implied-eval
  const run = new Function(
    "location",
    "navigator",
    "addEventListener",
    "fetch",
    errorScript,
  ) as (...values: unknown[]) => void;
  run(
    { origin, host: new URL(origin).host, pathname: "/tests" },
    { userAgent: "Mozilla/5.0 (iPhone; CPU) Version/26.1 Safari/604.1" },
    (name: string, listener: Listener) => {
      listeners[name] = listener;
    },
    fetch,
  );
  return {
    fail: (message: string, stack: string) =>
      listeners.error?.({ message, error: { stack } }),
    listeners,
    sent: () =>
      fetch.mock.calls.map(
        ([, { body }]) => JSON.parse(body) as Record<string, string>,
      ),
  };
};

test("an error in our code is sent once, with the page and the kind of browser", () => {
  const { fail, sent } = start();
  fail("x is null", CODE);
  fail("x is null", CODE);
  expect(sent()).toEqual([
    {
      message: "x is null",
      stack: CODE,
      page: "/tests",
      browser: "Safari/26 iPhone",
    },
  ]);
});

test("code that the browser can't read is sent too", () => {
  const { listeners, sent } = start();
  listeners.error?.({
    message: "SyntaxError",
    error: { stack: "SyntaxError" },
    filename: CODE,
    lineno: 1,
    colno: 2,
  });
  expect(sent()).toHaveLength(1);
});

test("browser extensions and lost connections are left out", () => {
  const { fail, sent } = start();
  fail("x is null", "chrome-extension://abc/content.js:1:2");
  fail("x is null", `${CODE}\nsafari-web-extension://abc/a.js:1:2`);
  fail("TypeError: Failed to fetch", CODE);
  expect(sent()).toEqual([]);
});

test("one page sends at most five, and only from the real website", () => {
  const { fail, sent } = start();
  for (let at = 0; at < 9; at++) fail(`error ${String(at)}`, CODE);
  expect(sent()).toHaveLength(5);
  const elsewhere = start("http://localhost:8081");
  expect(elsewhere.listeners).toEqual({});
});
