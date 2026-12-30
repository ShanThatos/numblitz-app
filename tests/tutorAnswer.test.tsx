import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { askTutor, TournamentRefusal } from "~/api/tournaments";
import { TutorMessage, useSay } from "~/api/tutor";

import type { ReactNode } from "react";

jest.mock("~/components/contexts/session", () => ({
  useSession: () => ({ session: { user: { id: "5" } }, loading: false }),
  useUser: () => ({ id: "5" }),
}));
jest.mock("~/api/tournaments", () => ({
  askTutor: jest.fn(),
  TournamentRefusal: class extends Error {},
}));

const EARLIER: TutorMessage[] = [
  { who: "student", text: "2(3w + w) = 48" },
  { who: "tutor", text: "What is w?" },
];
const SAID: TutorMessage = { who: "student", text: "6" };

/** Says "6", which fails with this error, while the server has these messages. */
const say = async (error: Error, messages: TutorMessage[]) => {
  const open = (all: TutorMessage[]) => ({
    access: "open",
    is_ready: true,
    chat: { id: "1", title: "Rectangle", messages: all },
  });
  jest
    .mocked(askTutor)
    .mockImplementation((path) =>
      path === "/say" ? Promise.reject(error) : Promise.resolve(open(messages)),
    );
  const client = new QueryClient();
  client.setQueryData(["tutor", "5", "1"], open(EARLIER));
  const { result, unmount } = await renderHook(() => useSay(jest.fn()), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  let isAnswered = false;
  await act(async () => {
    isAnswered = await result.current
      .mutateAsync({ id: "1", isNew: false, text: "6", photo: null })
      .then(
        () => true,
        () => false,
      );
  });
  await unmount();
  client.clear();
  return isAnswered;
};

const LOST = new Error("Network request failed");

test("an answer that got lost is fetched, and nobody types it again", async () => {
  expect(await say(LOST, [...EARLIER, SAID, EARLIER[1]])).toBe(true);
  expect(await say(LOST, [...EARLIER, { ...SAID, waiting: true }])).toBe(true);
});

test("a message that didn't arrive or has no answer is a problem", async () => {
  expect(await say(LOST, EARLIER)).toBe(false);
  expect(await say(LOST, [...EARLIER, { ...SAID, failed: true }])).toBe(false);
  expect(await say(new TournamentRefusal("no", 400), EARLIER)).toBe(false);
});
