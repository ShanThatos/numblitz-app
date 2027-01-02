import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { TextBox } from "~/components/ui/TextBox";
import { UpdateApp } from "~/components/UpdateApp";
import { useBusy } from "~/lib/busy";
import { queryClient } from "~/lib/queryClient";
import { isOlder } from "~/lib/versions";
import { Linking, Platform } from "react-native";

const mockOldest = jest.fn();
jest.mock("~/lib/clients", () => ({
  supabase: {
    rpc: () => ({ throwOnError: () => mockOldest() as Promise<unknown> }),
  },
}));
jest.mock("expo-constants", () => ({
  __esModule: true,
  default: { expoConfig: { version: "1.5.1" } },
}));

const Quiz = () => {
  useBusy();
  return null;
};
const app = (isInQuiz = false) => (
  <QueryClientProvider client={queryClient}>
    {isInQuiz && <Quiz />}
    <UpdateApp />
  </QueryClientProvider>
);
const wait = () =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(1000);
  });
const ask = (version: string, ios = "16.4") => {
  mockOldest.mockResolvedValue({ data: [{ version, ios }] });
};
const title = () => screen.queryByText("Update NumBlitz");

beforeEach(() => {
  jest.useFakeTimers();
  queryClient.clear();
  Object.defineProperty(Platform, "Version", {
    configurable: true,
    get: () => "18.2",
  });
});
afterEach(() => {
  jest.useRealTimers();
});

test("compares versions by their numbers", () => {
  expect(isOlder("1.9", "1.10.0")).toBe(true);
  expect(isOlder("1.5.1", "1.5.1")).toBe(false);
  expect(isOlder("1.5", "1.5.0")).toBe(false);
  expect(isOlder("2.0", "1.9.9")).toBe(false);
});

test("covers a version that is too old, and leads to the App Store", async () => {
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  ask("1.6.0");
  await render(app());
  await wait();
  expect(title()).toBeTruthy();
  await fireEvent.press(screen.getByText("Open the App Store"));
  expect(open).toHaveBeenCalledWith("https://apps.apple.com/app/id6737863219");
});

test("leads to the website where iOS is too old for the new version", async () => {
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  ask("1.6.0", "19.0");
  await render(app());
  await wait();
  expect(title()).toBeNull();
  screen.getByText("Update Your iPhone or iPad");
  screen.getByText(/needs iOS 19 or later/);
  await fireEvent.press(screen.getByText("Open the Website"));
  expect(open).toHaveBeenCalledWith("https://numblitz.app");
});

test.each([
  [
    "the same version",
    () => {
      ask("1.5.1");
    },
  ],
  [
    "no oldest version",
    () => {
      mockOldest.mockResolvedValue({ data: [] });
    },
  ],
  [
    "no answer",
    () => {
      mockOldest.mockRejectedValue(new Error("offline"));
    },
  ],
])("lets people in with %s", async (_, answer) => {
  answer();
  await render(app());
  await wait();
  expect(title()).toBeNull();
});

test("waits for the end of a quiz", async () => {
  ask("1.6.0");
  await render(app(true));
  await wait();
  expect(title()).toBeNull();
  await screen.rerender(app());
  await wait();
  expect(title()).toBeTruthy();
});

test("waits while something is typed or being saved", async () => {
  ask("1.6.0");
  await render(
    <>
      <TextBox aria-label="Name" />
      {app()}
    </>,
  );
  await fireEvent.changeText(screen.getByLabelText("Name"), "Ada");
  await wait();
  expect(title()).toBeNull();

  let finish: () => void = jest.fn();
  const saving = queryClient.getMutationCache().build(queryClient, {
    mutationFn: () =>
      new Promise<void>((done) => {
        finish = done;
      }),
  });
  await act(async () => {
    void saving.execute(undefined);
    await jest.advanceTimersByTimeAsync(0);
  });
  await fireEvent.changeText(screen.getByLabelText("Name"), "");
  await wait();
  expect(title()).toBeNull();
  await act(async () => {
    finish();
    await jest.advanceTimersByTimeAsync(0);
  });
  await wait();
  expect(title()).toBeTruthy();
});
