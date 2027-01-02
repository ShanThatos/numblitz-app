import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AppUpdates } from "~/components/AppUpdates";
import { useBusy } from "~/lib/busy";
import { fetchUpdateAsync, reloadAsync, useUpdates } from "expo-updates";
import { AppState, AppStateStatus, Text } from "react-native";

let mockPage = "/";
const mockRouter = { navigate: jest.fn() };
jest.mock("expo-router", () => ({
  usePathname: () => mockPage,
  useRouter: () => mockRouter,
}));
jest.mock("expo-updates", () => ({
  isEnabled: true,
  checkForUpdateAsync: jest.fn(() => Promise.resolve({ isAvailable: true })),
  fetchUpdateAsync: jest.fn(() => Promise.resolve({})),
  reloadAsync: jest.fn(() => Promise.resolve()),
  useUpdates: jest.fn(),
}));

let changeStatus: (status: AppStateStatus) => void;

const setUpdate = (updateId?: string) => {
  jest.mocked(useUpdates).mockReturnValue({
    isUpdatePending: !!updateId,
    downloadedUpdate: updateId ? { updateId } : undefined,
  } as ReturnType<typeof useUpdates>);
};

const app = () => (
  <AppUpdates>
    <Text>Tricks</Text>
  </AppUpdates>
);

const wait = (ms = 0) =>
  act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });

const comeBack = async () => {
  await act(() => {
    changeStatus("background");
    changeStatus("active");
  });
  await wait();
};

beforeEach(async () => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mockPage = "/";
  setUpdate();
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, listen) => {
    changeStatus = listen;
    return { remove: jest.fn() };
  });
});

afterEach(() => {
  jest.useRealTimers();
});

test("restarts once when new code arrives right after the start", async () => {
  await render(app());
  await wait(3000);
  expect(reloadAsync).not.toHaveBeenCalled();
  setUpdate("a");
  await screen.rerender(app());
  await wait();
  expect(reloadAsync).toHaveBeenCalledTimes(1);

  // The same code again, because it could not start.
  await comeBack();
  await screen.unmount();
  await render(app());
  await wait();
  expect(reloadAsync).toHaveBeenCalledTimes(1);
});

test("waits after a touch until the app comes back", async () => {
  await render(app());
  await fireEvent(screen.getByText("Tricks"), "touchStart");
  setUpdate("a");
  await screen.rerender(app());
  await wait();
  expect(reloadAsync).not.toHaveBeenCalled();

  await comeBack();
  expect(fetchUpdateAsync).toHaveBeenCalledTimes(1);
  expect(reloadAsync).toHaveBeenCalledTimes(1);
});

test("doesn't surprise someone who is reading", async () => {
  await render(app());
  await wait(11_000);
  setUpdate("a");
  await screen.rerender(app());
  await wait();
  expect(reloadAsync).not.toHaveBeenCalled();
});

test.each([
  "/practice/multiplication/multiplying-by-11/quiz",
  "/practice/multiplication/multiplying-by-11",
  "/tournament/test",
  "/tournament/practice",
  "/tournament/join",
  "/sign-in",
  "/search",
])("never restarts on %s", async (page) => {
  mockPage = page;
  setUpdate("a");
  await render(app());
  await wait();
  await comeBack();
  expect(reloadAsync).not.toHaveBeenCalled();
});

test("waits until nobody is busy", async () => {
  const Typing = () => {
    useBusy();
    return null;
  };
  setUpdate("a");
  await render(
    <AppUpdates>
      <Typing />
    </AppUpdates>,
  );
  await wait();
  expect(reloadAsync).not.toHaveBeenCalled();
  await screen.rerender(app());
  await wait();
  expect(reloadAsync).toHaveBeenCalledTimes(1);
});

test("opens the same section after a restart, but not at later starts", async () => {
  mockPage = "/progress";
  setUpdate("a");
  await render(app());
  await wait();
  expect(reloadAsync).toHaveBeenCalledTimes(1);
  await screen.unmount();

  setUpdate();
  await render(app());
  await wait();
  expect(mockRouter.navigate).toHaveBeenCalledWith("/progress");
  await screen.unmount();

  mockRouter.navigate.mockClear();
  await render(app());
  await wait();
  expect(mockRouter.navigate).not.toHaveBeenCalled();
});
