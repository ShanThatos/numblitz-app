import { ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { useBestScores } from "~/api/scores";
import { handOverDeviceScores, keepDeviceScore } from "~/lib/quiz/deviceScores";
import { refreshBestScores } from "~/lib/quiz/refreshBestScores";

const mockUser = jest.fn<{ id: string } | null, []>();
jest.mock("~/components/contexts/session", () => ({
  useUser: () => mockUser(),
  useSession: () => {
    const user = mockUser();
    return { session: user && { user }, loading: false };
  },
}));
jest.mock("expo-router", () => ({ useFocusEffect: jest.fn() }));
let mockWaits = false;
jest.mock("~/api/parent", () => ({
  useScoreUser: () => ({ isWaiting: mockWaits }),
}));

const mockScores = jest.fn();
const mockTake = jest.fn();
jest.mock("~/lib/clients", () => ({
  supabase: {
    rpc: (...args: unknown[]) => ({
      throwOnError: () => mockTake(...args) as unknown,
    }),
    from: () => ({
      select: () => ({
        eq: (_column: string, id: string) => ({
          throwOnError: () => mockScores(id) as unknown,
        }),
      }),
    }),
  },
}));

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: 0 } },
});
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

const refresh = async () => {
  const { result } = await renderHook(() => useBestScores(), { wrapper });
  return act(() => result.current.refetch());
};

beforeEach(async () => {
  await AsyncStorage.clear();
  client.clear();
  mockScores.mockReset();
  mockTake.mockReset();
  mockScores.mockResolvedValue({
    data: [{ model_id: 7, topscores: [90, 60] }],
  });
});

test("refreshing while signed out doesn't ask for anyone's scores", async () => {
  mockUser.mockReturnValue(null);
  const { data, isError } = await refresh();
  expect(mockScores).not.toHaveBeenCalled();
  expect(isError).toBe(false);
  expect(data).toEqual({});
});

test("refreshing while signed in gets the best score for each trick", async () => {
  mockUser.mockReturnValue({ id: "someone" });
  const { data } = await refresh();
  expect(mockScores).toHaveBeenCalledWith("someone");
  expect(data).toEqual({ 7: 90 });
});

test("the device keeps the best score of each trick while signed out", async () => {
  await keepDeviceScore(7, 85);
  await keepDeviceScore(7, 60);
  await keepDeviceScore(8, 0);
  mockUser.mockReturnValue(null);
  expect((await refresh()).data).toEqual({ 7: 85, 8: 0 });
  mockTake.mockResolvedValue({ data: true });
  await handOverDeviceScores();
  expect(mockTake).toHaveBeenCalledWith("take_device_scores", {
    best: { 7: 85, 8: 0 },
  });
  expect((await refresh()).data).toEqual({});
});

test("an account never shows the scores of the device", async () => {
  await keepDeviceScore(8, 100);
  mockUser.mockReturnValue({ id: "someone" });
  expect((await refresh()).data).toEqual({ 7: 90 });
});

test("a new account shows the scores of the device until a parent agrees", async () => {
  mockWaits = true;
  await keepDeviceScore(8, 100);
  mockUser.mockReturnValue({ id: "someone" });
  expect((await refresh()).data).toEqual({ 8: 100 });
  expect(mockScores).not.toHaveBeenCalled();
  mockWaits = false;
});

test("damaged scores on the device count as none", async () => {
  const logged = jest.spyOn(console, "error").mockReturnValue(undefined);
  await AsyncStorage.setItem("best-scores", "{oops");
  mockUser.mockReturnValue(null);
  expect((await refresh()).data).toEqual({});
  logged.mockRestore();
});

test("the device keeps its scores until the account has answered", async () => {
  await handOverDeviceScores();
  expect(mockTake).not.toHaveBeenCalled();
  await keepDeviceScore(7, 85);
  mockTake.mockRejectedValue(new Error("offline"));
  await expect(handOverDeviceScores()).rejects.toThrow("offline");
  mockUser.mockReturnValue(null);
  expect((await refresh()).data).toEqual({ 7: 85 });
});

test("a score saved while the first answer is on its way still shows", async () => {
  mockUser.mockReturnValue({ id: "someone" });
  let answerLate: (answer: unknown) => void = jest.fn();
  mockScores.mockReturnValueOnce(
    new Promise((resolve) => {
      answerLate = resolve;
    }),
  );
  await renderHook(() => useBestScores(), { wrapper });
  await act(() => refreshBestScores(client));
  await act(() => {
    answerLate({ data: [] });
  });
  expect(client.getQueryData(["best-scores", "someone"])).toEqual({ 7: 90 });
});
