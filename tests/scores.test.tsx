import { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { useBestScores } from "~/api/scores";

const mockUser = jest.fn<{ id: string } | null, []>();
jest.mock("~/components/contexts/session", () => ({
  useUser: () => mockUser(),
}));
jest.mock("expo-router", () => ({ useFocusEffect: jest.fn() }));

const mockScores = jest.fn();
jest.mock("~/lib/clients", () => ({
  supabase: {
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

beforeEach(() => {
  client.clear();
  mockScores.mockReset();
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
