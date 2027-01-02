import { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { useSession } from "~/components/contexts/session";
import usePracticeDone from "~/hooks/use-practice-done";
import { savePractice } from "~/lib/quiz/pendingScore";

jest.mock("~/components/contexts/session", () => ({ useSession: jest.fn() }));
jest.mock("~/lib/quiz/pendingScore", () => ({ savePractice: jest.fn() }));
const mockProgress = jest.fn();
jest.mock("~/api/progress", () => ({
  useProgress: () => ({ data: mockProgress() as unknown }),
}));

// Without its timers for forgetting, which would keep the tests waiting.
const client = new QueryClient({
  defaultOptions: { mutations: { gcTime: Infinity } },
});
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);
const open = async () => {
  const { result } = await renderHook(
    () => usePracticeDone({ id: 7, name: "times_11" }),
    { wrapper },
  );
  const solve = (count: number) =>
    act(async () => {
      result.current.onSolved(count);
      // A mutation tells its component a moment later.
      await new Promise((done) => setTimeout(done));
    });
  return { result, solve };
};

beforeEach(() => {
  jest.mocked(savePractice).mockReset().mockResolvedValue();
  jest
    .mocked(useSession)
    .mockReturnValue({ session: { user: { id: "user-1" } } } as never);
  mockProgress.mockReturnValue({
    member: true,
    to_fix: [{ trick: "times_11" }],
  });
});

test("five right answers take a member's topic off the list, once", async () => {
  const { result, solve } = await open();
  await solve(4);
  expect(savePractice).not.toHaveBeenCalled();
  await solve(5);
  expect(savePractice).toHaveBeenCalledWith("user-1", 7);
  expect(result.current.isOffList).toBe(true);
  await solve(6);
  expect(savePractice).toHaveBeenCalledTimes(1);
  expect(result.current.isOffList).toBe(false);
});

test("tries again at the next answer when saving fails", async () => {
  jest.spyOn(console, "error").mockReturnValueOnce(undefined);
  jest.mocked(savePractice).mockRejectedValueOnce(new Error("offline"));
  const { solve } = await open();
  await solve(5);
  await solve(6);
  expect(savePractice).toHaveBeenCalledTimes(2);
});

test("saves nothing for others", async () => {
  mockProgress.mockReturnValue({ member: false });
  const { solve } = await open();
  await solve(5);
  expect(savePractice).not.toHaveBeenCalled();
});
