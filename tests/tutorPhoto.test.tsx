import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { useSay } from "~/api/tutor";

import type { TutorChat } from "~/api/tutor";
import type { ReactNode } from "react";

const mockAsk = jest.fn();
jest.mock("~/api/tournaments", () => ({
  askTutor: (...args: unknown[]) => mockAsk(...args) as unknown,
}));
jest.mock("~/components/contexts/session", () => ({
  useSession: () => ({}),
  useUser: () => ({ id: "5" }),
}));

const LARGE = { type: "image/jpeg", data: "large" };
const PHOTO = { ...LARGE, small: { type: "image/jpeg", data: "small" } };

const chatWith = (asksWhich: boolean): TutorChat => ({
  id: "1",
  title: "",
  messages: [
    { who: "student", text: "", has_photo: true, photo: "7" },
    {
      who: "tutor",
      text: "Which one?",
      ...(asksWhich && { asks_which: true }),
    },
  ],
});

it.each([true, false])(
  "sends the large photo again only for a question chosen later (%s)",
  async (asksWhich) => {
    const client = new QueryClient();
    const { result, unmount } = await renderHook(() => useSay(jest.fn()), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });
    mockAsk.mockResolvedValue(chatWith(asksWhich));
    const say = (order: Parameters<typeof result.current.mutateAsync>[0]) =>
      act(async () => {
        await result.current.mutateAsync(order);
      });
    await say({ id: "1", isNew: true, text: "", photo: PHOTO });
    await say({ id: "1", isNew: false, text: "the second", photo: null });
    const sent = mockAsk.mock.lastCall as [string, { again?: object }];
    expect(sent[1].again).toEqual(asksWhich ? LARGE : undefined);
    await unmount();
    client.clear();
  },
);
