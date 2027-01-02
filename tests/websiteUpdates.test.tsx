import * as React from "react";
import { act, render, screen } from "@testing-library/react-native";

let mockPage = "/";
let mockSaving = 0;
jest.mock("expo-router", () => ({ usePathname: () => mockPage }));
jest.mock("~/lib/queryClient", () => ({
  queryClient: { isMutating: () => mockSaving },
}));

const MINUTE = 60_000;
const file = (version: string) => `/_expo/static/js/web/entry-${version}.js`;

const askServer = jest.fn();
const reload = jest.fn();
let listeners: Record<string, (() => void) | undefined> = {};
let updates: typeof import("~/components/AppUpdates.web");
let busy: typeof import("~/lib/busy");

const release = (version: string) => {
  askServer.mockResolvedValue({
    ok: true,
    text: () => Promise.resolve(`<script src="${file(version)}"></script>`),
  });
};

const wait = (ms = 100) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

const goTo = async (page: string) => {
  mockPage = page;
  window.location.pathname = page;
  const app = <updates.AppUpdates />;
  await screen.rerender(app);
  await wait();
};

const comeBack = async () => {
  listeners.visibilitychange?.();
  await wait();
};

/** A tab with version "a" that was opened a minute ago, in a pretend browser. */
beforeEach(async () => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  mockSaving = 0;
  mockPage = "/";
  listeners = {};
  const kept = new Map<string, string>();
  const browser = {
    addEventListener: (name: string, listen: () => void) => {
      listeners[name] = listen;
    },
    removeEventListener: (name: string) => {
      listeners[name] = undefined;
    },
  };
  Object.assign(globalThis, {
    ...browser,
    document: {
      ...browser,
      visibilityState: "visible",
      querySelector: (selector: string) =>
        selector.includes(`"${file("a")}"`) ? {} : null,
    },
    fetch: askServer,
    location: { pathname: "/", reload },
    sessionStorage: {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    },
  });
  Object.assign(performance, { getEntriesByType: () => [] });
  // Each test starts like a page that was just loaded.
  jest.isolateModules(() => {
    jest.doMock("react", () => React);
    updates = jest.requireActual("~/components/AppUpdates.web");
    busy = jest.requireActual("~/lib/busy");
  });
  release("a");
  await render(<updates.AppUpdates />);
  await wait(MINUTE);
});

afterEach(() => {
  jest.useRealTimers();
});

test("leaves the newest version alone, and asks at most once a minute", async () => {
  await goTo("/tests");
  await goTo("/progress");
  await comeBack();
  expect(askServer).toHaveBeenCalledTimes(1);
  await wait(MINUTE);
  await comeBack();
  expect(askServer).toHaveBeenCalledTimes(2);
  expect(reload).not.toHaveBeenCalled();
});

test.each(["/tests", "/practice/multiplication/multiplying-by-11"])(
  "loads the new version when someone moves to %s",
  async (page) => {
    release("b");
    await goTo(page);
    expect(reload).toHaveBeenCalledTimes(1);
  },
);

test("loads it when someone comes back to the tab, once for each version", async () => {
  release("b");
  await comeBack();
  await comeBack();
  expect(reload).toHaveBeenCalledTimes(1);
});

test.each([
  "/practice/multiplication/multiplying-by-11/quiz",
  "/tournament/test",
  "/tournament/practice",
  "/tournament/join",
  "/profile/student",
  "/teachers",
])("never on %s, but at the next section", async (page) => {
  release("b");
  await goTo(page);
  await comeBack();
  expect(reload).not.toHaveBeenCalled();
  await goTo("/");
  expect(reload).toHaveBeenCalledTimes(1);
});

test("doesn't interrupt a trick's explanation", async () => {
  await goTo("/practice/multiplication/multiplying-by-11");
  await wait(MINUTE);
  release("b");
  await comeBack();
  expect(reload).not.toHaveBeenCalled();
});

test("waits after a touch, a slow answer or while something is saved", async () => {
  askServer.mockImplementation(async () => {
    await new Promise((done) => setTimeout(done, 2000));
    return { ok: true, text: () => Promise.resolve(`src="${file("b")}"`) };
  });
  await goTo("/tests");
  listeners.pointerdown?.();
  await wait(3000);
  expect(reload).not.toHaveBeenCalled();
  mockSaving = 1;
  await goTo("/progress");
  expect(reload).not.toHaveBeenCalled();
  mockSaving = 0;
  await goTo("/");
  expect(reload).toHaveBeenCalledTimes(1);
});

test("waits while someone is busy, such as with text they typed", async () => {
  const Typing = () => {
    busy.useBusy();
    return null;
  };
  const typing = await render(<Typing />);
  release("b");
  await comeBack();
  expect(reload).not.toHaveBeenCalled();
  await typing.unmount();
  await comeBack();
  expect(reload).toHaveBeenCalledTimes(1);
});

test("ignores errors and missing internet", async () => {
  askServer.mockRejectedValueOnce(new Error("offline"));
  await goTo("/tests");
  await wait(MINUTE);
  askServer.mockResolvedValueOnce({ ok: false });
  await goTo("/progress");
  expect(askServer).toHaveBeenCalledTimes(2);
  expect(reload).not.toHaveBeenCalled();
});
