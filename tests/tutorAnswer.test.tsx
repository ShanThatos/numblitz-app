import { PropsWithChildren } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { askTutor, TournamentRefusal } from "~/api/tournaments";
import { TutorChat, useSay } from "~/api/tutor";

jest.mock("~/components/contexts/session", () => ({
  useUser: () => ({ id: "me" }),
  useSession: () => ({ session: {}, loading: false }),
}));
jest.mock("~/api/tournaments", () => ({
  askTutor: jest.fn(),
  TournamentRefusal: class extends Error {},
}));
const mockAsk = jest.mocked(askTutor);

const chat = (id: string, ...texts: string[]): TutorChat => ({
  id,
  title: "",
  messages: texts.map((text, i) => ({
    who: i % 2 ? "tutor" : "student",
    text,
  })),
});
const open = (now: TutorChat | null) => ({ access: "open", chat: now });

const start = async () => {
  const client = new QueryClient();
  client.setQueryData(["tutor", "me", "1"], open(chat("1", "a", "b")));
  client.setQueryData(["tutor", "me", "latest"], open(chat("1", "a", "b")));
  const { result } = await renderHook(() => useSay(), {
    wrapper: ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  /** What came of it: the conversation or the problem. */
  return async (to: string | null) => {
    let done: unknown;
    await act(async () => {
      const said = result.current
        .mutateAsync({ chat: to, text: "c", photo: null })
        .catch((error: unknown) => error);
      await jest.advanceTimersByTimeAsync(20_000);
      done = await said;
    });
    return done;
  };
};
const sent = () => mockAsk.mock.calls.filter(([path]) => path === "/say");

beforeEach(() => {
  jest.useFakeTimers();
  mockAsk.mockReset();
});
afterEach(() => {
  jest.useRealTimers();
});

test("finds the answer after the connection broke, without asking twice", async () => {
  const say = await start();
  const answered = chat("1", "a", "b", "c", "d");
  mockAsk
    .mockRejectedValueOnce(new Error("The network connection was lost."))
    .mockResolvedValueOnce(open(chat("1", "a", "b")))
    .mockResolvedValueOnce(open(answered));
  expect(await say("1")).toBe(answered);
  expect(sent()).toHaveLength(1);
});

test("finds a new conversation, not the one before it", async () => {
  const say = await start();
  const answered = chat("2", "c", "d");
  mockAsk
    .mockRejectedValueOnce(new Error("The network connection was lost."))
    .mockResolvedValueOnce(open(chat("1", "a", "b")))
    .mockResolvedValueOnce(open(answered));
  expect(await say(null)).toBe(answered);
});

test("says soon that there is no internet", async () => {
  const say = await start();
  mockAsk.mockRejectedValue(new Error("Network request failed"));
  expect(await say("1")).toEqual(new Error("Network request failed"));
  expect(sent()).toHaveLength(1);
});

test("takes a no from the server at once", async () => {
  const say = await start();
  mockAsk.mockRejectedValue(new TournamentRefusal("Too many", 429));
  expect(await say("1")).toBeInstanceOf(TournamentRefusal);
  expect(mockAsk).toHaveBeenCalledTimes(1);
});
