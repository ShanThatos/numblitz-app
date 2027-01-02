import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { askTutor } from "~/api/tournaments";
import { TutorScreen } from "~/components/screens/tutor/TutorScreen";

const mockSession = { user: { id: "5" } };
let mockParams: { chat?: string } = {};
jest.mock("~/components/contexts/session", () => ({
  useSession: () => ({ session: mockSession, loading: false }),
  useUser: () => mockSession.user,
}));
jest.mock("~/api/tournaments", () => ({
  askTutor: jest.fn(),
  messageFor: () => "",
  TournamentRefusal: class extends Error {},
}));
jest.mock("~/api/membership", () => ({ useMaySell: () => true }));
jest.mock("~/components/ui/Feedback", () => ({ Feedback: () => null }));
jest.mock("~/hooks/use-go-back", () => () => jest.fn());
jest.mock("expo-router", () => ({
  usePathname: () => "/tutor",
  useIsFocused: () => true,
  useScrollToTop: jest.fn(),
  Link: ({ children }: { children: unknown }) => children,
  useRouter: () => ({
    push: jest.fn(),
    setParams: (params: typeof mockParams) => {
      mockParams = params;
    },
  }),
  useLocalSearchParams: () => mockParams,
}));

const client = new QueryClient();
afterEach(() => {
  client.clear();
});

test("a problem taken along to a new chat is there before the tutor answers", async () => {
  const asked = "What is 13 x 13?";
  const chat = {
    id: "1",
    title: "12 × 12",
    messages: [
      {
        who: "tutor",
        text: "That’s something new.",
        new_chat: { text: asked },
      },
    ],
  };
  jest.mocked(askTutor).mockImplementation((path) => {
    if (path === "/say") return new Promise(() => undefined);
    if (path === "/chats") return Promise.resolve([]);
    return Promise.resolve({
      access: "open",
      is_ready: true,
      chat: path === "?chat=1" ? chat : null,
    });
  });
  mockParams = { chat: "1" };
  const page = () => (
    <QueryClientProvider client={client}>
      <TutorScreen />
    </QueryClientProvider>
  );
  await render(page());
  await fireEvent.press(await screen.findByText("Start a New Chat"));
  await screen.rerender(page());

  expect(await screen.findByText(asked)).toBeTruthy();
  expect(screen.queryByText("What are you working on?")).toBeNull();
});
