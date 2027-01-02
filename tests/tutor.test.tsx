import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { SectionBar } from "~/components/screens/sections/SectionBar";
import { withBoxes } from "~/components/screens/tutor/blanks";
import { widthBefore } from "~/components/screens/tutor/Equations";
import { TutorScreen } from "~/components/screens/tutor/TutorScreen";
import { SidePanelHost } from "~/components/ui/SidePanel";
import { Refusal } from "~/lib/requests";
import { pageHead } from "~/lib/site/pageHead";
import { byAge, isUnnamed } from "~/lib/tutorChats";
import { DateTime } from "luxon";
import { Image, Platform } from "react-native";
import ClearTutorScreen from "../app/tutor/clear";

import type { TutorChat } from "~/api/tutor";

const CHAT: TutorChat = {
  id: "1",
  title: "Multiples of 3 or 5",
  messages: [
    { who: "student", text: "is it $53", has_photo: true },
    {
      who: "tutor",
      text: "What is $9 \\times 11$?\nPicture it first.",
      drawing: {
        width: 40,
        height: 20,
        about: "Two dots on a line",
        shapes: [
          { kind: "line", look: "dashed", points: [0, 10, 40, 10] },
          { kind: "dot", look: "strong", points: [10, 10] },
          { kind: "text", look: "plain", points: [10, 4], text: "A" },
        ],
      },
      page: { name: "squares", title: "Squares", category_name: "powers" },
    },
    {
      who: "tutor",
      text: "What goes in the blank?\n$3x + 2 = 11$\n$3x = \\underline{\\quad}$",
      figure: {
        about: "A red side",
        items: [
          {
            type: "line",
            points: [
              [0, 0],
              [4, 0],
            ],
            color: "red",
          },
          {
            type: "side",
            points: [
              [0, 0],
              [4, 0],
            ],
            text: "4",
          },
        ],
      },
    },
  ],
};

const mockInvalidate = jest.fn();
jest.mock("~/components/ui/Feedback", () => ({ Feedback: () => null }));
jest.mock("~/lib/queryClient", () => ({ queryClient: {} }));
jest.mock("@tanstack/react-query", () => ({
  ...jest.requireActual<object>("@tanstack/react-query"),
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
}));
let mockMaySell = true;
jest.mock("~/api/membership", () => ({ useMaySell: () => mockMaySell }));
let mockSession: object | null = { user: { id: "5" } };
let mockTutor: object = {};
let mockChats: object = {};
const mockClear = jest.fn((_id: string, _code: string) =>
  Promise.resolve(null),
);
const mockForget = jest.fn();
const mockDismissTo = jest.fn();
let mockParams: { chat?: string } = {};
const mockPush = jest.fn();
const mockRedirect = jest.fn();
const mockSetParams = jest.fn();
const mockSay = jest.fn(() => Promise.resolve(CHAT));
const mockIsKept = jest.fn(() => false);
jest.mock("~/lib/clients", () => ({ supabase: {} }));
jest.mock("~/api/tutor", () => ({
  ...jest.requireActual<object>("~/api/tutor"),
  isWaiting: (chat?: TutorChat | null) => !!chat?.messages.at(-1)?.waiting,
  useTutor: () => mockTutor,
  useTutorChats: () => mockChats,
  sendClearCode: () => Promise.resolve({ id: "8", email: "p@x.test" }),
  enterClearCode: (id: string, code: string) => mockClear(id, code),
  forgetTutor: () => {
    mockForget();
  },
  useTutorPhoto: (id?: string) => ({
    data: id && { type: "image/jpeg", data: "QUJD" },
  }),
  useSay: () => ({
    mutateAsync: mockSay,
    isKept: mockIsKept,
    status: "idle",
  }),
}));
jest.mock("~/api/contact", () => ({
  useContact: () => ({ data: { email: "help@x.test" } }),
}));
jest.mock("~/api/tournaments", () => ({
  ...jest.requireActual<object>("~/api/tournaments"),
  messageFor: () => "",
}));
let mockWide = false;
jest.mock("~/hooks/use-wide-screen", () => () => mockWide);
jest.mock("expo-router", () => ({
  useIsFocused: () => true,
  usePathname: () => "/tutor",
  useScrollToTop: jest.fn(),
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
  Link: ({ children }: { children: unknown }) => children,
  useRouter: () => ({
    replace: jest.fn(),
    dismissTo: mockDismissTo,
    push: mockPush,
    setParams: mockSetParams,
  }),
  useLocalSearchParams: () => mockParams,
}));
jest.mock("~/hooks/use-go-back", () => () => jest.fn());
jest.mock("~/components/contexts/session", () => ({
  useSession: () => ({ session: mockSession, loading: false }),
}));

const tutorPage = () => (
  <SidePanelHost>
    <TutorScreen />
  </SidePanelHost>
);

beforeEach(() => {
  mockParams = { chat: CHAT.id };
});

beforeAll(() => {
  jest.replaceProperty(Platform, "OS", "web");
});

test("the iPhone app has the tutor, and nothing about getting a membership", async () => {
  const web = jest.replaceProperty(Platform, "OS", "ios");
  mockTutor = { data: { access: "open", is_ready: true, chat: CHAT } };
  await render(tutorPage());
  screen.getByText("is it $53");
  screen.getByLabelText("Add a photo");
  await screen.unmount();
  mockTutor = { data: { access: "member" } };
  mockMaySell = false;
  await render(tutorPage());
  screen.getByLabelText("An example chat with the tutor");
  expect(screen.queryByText(/code|see the membership|\$\d/i)).toBeNull();
  await screen.unmount();
  mockMaySell = true;
  await AsyncStorage.clear();
  web.replaceValue("web");
});

test("tries again after a failure, and leaves a chat that isn't theirs", async () => {
  const refetch = jest.fn();
  mockTutor = { error: new Error("no internet"), refetch };
  await render(tutorPage());
  await fireEvent.press(screen.getByText("Try Again"));
  expect(refetch).toHaveBeenCalled();
  await screen.unmount();
  mockTutor = { error: new Refusal("Not Found", 404) };
  await render(tutorPage());
  expect(mockRedirect).toHaveBeenCalledWith("/tutor");
});

test("opens on a new chat, not on the last one", async () => {
  mockParams = {};
  mockTutor = { data: { access: "open", is_ready: true, chat: CHAT } };
  await render(tutorPage());
  screen.getByText("What are you working on?");
  expect(screen.queryByText("is it $53")).toBeNull();
});

test("search engines list only what the tutor is, nobody's chats", () => {
  expect(pageHead("/tutor").isListed).toBe(true);
  expect(pageHead("/tutor/permission").isListed).toBe(false);
});

test("shows the conversation with its drawing and page", async () => {
  mockTutor = { data: { access: "open", is_ready: true, chat: CHAT } };
  await render(tutorPage());
  screen.getByText("is it $53");
  screen.getByText("Photo");
  screen.getByText("Picture it first.");
  screen.getByLabelText("Two dots on a line");
  screen.getByText("Squares");
  screen.getByText("What goes in the blank?");
  screen.getByLabelText("A red side");
});

test("shows a photo that was kept, and past chats in the drawer", async () => {
  jest.spyOn(Image, "getSize").mockImplementation((_uri, done) => {
    done(3, 4);
    return Promise.resolve() as never;
  });
  const [first, ...rest] = CHAT.messages;
  const chat = { ...CHAT, messages: [{ ...first, photo: "2" }, ...rest] };
  mockTutor = { data: { access: "open", is_ready: true, chat } };
  await render(tutorPage());
  screen.getByLabelText("Your photo");
  expect(screen.queryByText("Photo")).toBeNull();
  expect(screen.queryByText("Older one")).toBeNull();
  mockChats = {
    data: [{ id: "2", title: "Older one", updated_at: "2026-01-01T00:00:00Z" }],
  };
  await fireEvent.press(screen.getByLabelText("Past Chats"));
  expect(screen.queryByText(/delete/i)).toBeNull();
  await fireEvent.press(screen.getByText("Older one"));
  expect(mockSetParams).toHaveBeenLastCalledWith({ chat: "2" });
  await waitFor(() => {
    expect(screen.queryByText("Older one")).toBeNull();
  });
});

test("clears everything at once, with a code that a parent gets", async () => {
  mockTutor = { data: { access: "open", is_ready: true, chat: CHAT } };
  mockChats = { data: [] };
  await render(tutorPage());
  await fireEvent.press(screen.getByLabelText("Past Chats"));
  expect(screen.queryByText("Clear Tutor Data")).toBeNull();
  await screen.unmount();

  mockChats = {
    data: [{ id: "2", title: "Older one", updated_at: "2026-01-01T00:00:00Z" }],
  };
  await render(tutorPage());
  await fireEvent.press(screen.getByLabelText("Past Chats"));
  await fireEvent.press(screen.getByText("Clear Tutor Data"));
  expect(mockPush).toHaveBeenLastCalledWith("/tutor/clear");
  // The drawer would cover the page.
  await waitFor(() => {
    expect(screen.queryByText("Clear Tutor Data")).toBeNull();
  });
  await screen.unmount();

  await render(
    <QueryClientProvider client={new QueryClient()}>
      <ClearTutorScreen />
    </QueryClientProvider>,
  );
  screen.getByText(/You can’t undo this/);
  await fireEvent.press(screen.getByText("Email the Code"));
  screen.getByText("p@x.test");
  expect(mockClear).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText("Code"), "123 456");
  await fireEvent.press(screen.getByText("Clear Everything"));
  expect(mockClear).toHaveBeenCalledWith("8", "123456");
  expect(mockForget).toHaveBeenCalled();
  expect(mockDismissTo).toHaveBeenLastCalledWith("/tutor");
});

test("on a laptop, past problems stand beside the conversation", async () => {
  mockWide = true;
  mockTutor = { data: { access: "open", is_ready: true, chat: CHAT } };
  mockChats = {
    data: [
      { id: "1", title: CHAT.title, updated_at: new Date().toISOString() },
      { id: "2", title: "Older one", updated_at: "2026-01-01T00:00:00Z" },
    ],
  };
  await render(tutorPage());
  screen.getByText("is it $53");
  screen.getByText("Today");
  await fireEvent.press(screen.getByText("Older one"));
  expect(mockSetParams).toHaveBeenLastCalledWith({ chat: "2" });
  await fireEvent.press(screen.getByText("New Chat"));
  expect(mockSetParams).toHaveBeenLastCalledWith({ chat: undefined });
  await screen.unmount();
  // The page has its shape at once where this device knows the account.
  mockTutor = {};
  await render(tutorPage());
  await screen.findByText("New Chat");
  screen.getByLabelText("Loading");
  await screen.unmount();
  await AsyncStorage.clear();
  await render(tutorPage());
  expect(screen.queryByText("New Chat")).toBeNull();
  await screen.unmount();
  mockWide = false;
});

test("shows everyone but members what the tutor is", async () => {
  mockTutor = { data: { access: "member" } };
  mockSession = null;
  await render(tutorPage());
  screen.getByLabelText("An example chat with the tutor");
  screen.getByLabelText(/^A rectangle/);
  screen.getByText("The tutor comes with a NumBlitz membership.");
  // Only the membership page names the price.
  expect(screen.queryByText(/\$/)).toBeNull();
  await fireEvent.press(screen.getByText("See the Membership"));
  expect(mockPush).toHaveBeenLastCalledWith("/membership");
  await fireEvent.press(screen.getByText("Sign In"));
  expect(mockPush).toHaveBeenLastCalledWith({
    pathname: "/sign-in",
    params: { to: "/tutor" },
  });
  await screen.unmount();
  mockSession = { user: { id: "5" } };
  await render(tutorPage());
  expect(screen.queryByText("Sign In")).toBeNull();
});

test("asks for a parent's yes, which is one for everything", async () => {
  mockTutor = {
    data: { access: "permission", parent_email: "p@x.test", name: "Maya" },
  };
  await render(tutorPage());
  screen.getByText(/before Maya can use it/);
  await fireEvent.press(screen.getByText("Ask a Parent"));
  expect(mockPush).toHaveBeenLastCalledWith("/parent/ask");
});

test("leads to the parent page once a parent turned the tutor off", async () => {
  mockTutor = {
    data: {
      access: "permission",
      parent_email: null,
      name: null,
      is_off: true,
    },
  };
  await render(tutorPage());
  screen.getByText("The tutor is off");
  screen.getByText("parent page");
  expect(screen.queryByText("Ask a Parent")).toBeNull();
});

test("everyone finds the tutor in the bar on the website, and only members in the iPhone app", async () => {
  mockSession = null;
  await render(<SectionBar />);
  screen.getByText("Tutor");
  await screen.unmount();
  mockSession = { user: { id: "5" } };
  const web = jest.replaceProperty(Platform, "OS", "ios");
  // For everyone who isn't a member, only an app that sells the membership shows it.
  for (const [access, sells, isShown] of [
    ["member", false, false],
    ["member", true, true],
    ["permission", false, true],
    ["open", false, true],
  ] as const) {
    mockTutor = { data: { access } };
    mockMaySell = sells;
    await render(<SectionBar />);
    screen.getByText("Progress");
    expect(!!screen.queryByText("Tutor")).toBe(isShown);
    await screen.unmount();
  }
  mockMaySell = true;
  web.replaceValue("web");
});

test("sorts conversations by when they were used", () => {
  const now = DateTime.fromISO("2026-12-28T09:00:00");
  const at = (time: string) => ({ updated_at: `2026-12-${time}` });
  expect(
    byAge(
      [
        at("28T00:00:00"),
        at("27T23:59:00"),
        at("22T10:00:00"),
        at("01T10:00:00"),
      ],
      now,
    ).map(({ name }) => name),
  ).toEqual(["Today", "Yesterday", "Last 7 Days", "Older"]);
});

test("lines up equations by their equals signs", () => {
  expect(widthBefore("$3x + 2 = 11$")).toBeGreaterThan(
    widthBefore("$3x = 9$") + 1,
  );
  expect(widthBefore("$\\frac{a = 1}{2}$")).toBe(0);
  expect(widthBefore("$x \\left(2\\right) \\le 3$")).toBeGreaterThan(1);
});

test("sends what was typed, and starts a new chat", async () => {
  mockTutor = { data: { access: "open", is_ready: true, chat: CHAT } };
  await render(tutorPage());
  await fireEvent.press(screen.getByText("New Chat"));
  expect(mockSetParams).toHaveBeenLastCalledWith({ chat: undefined });
  mockParams = {};
  await screen.rerender(tutorPage());
  screen.getByText("What are you working on?");
  await fireEvent.changeText(
    screen.getByLabelText("Your message"),
    " 48 x 52 ",
  );
  await fireEvent.press(screen.getByLabelText("Send"));
  expect(mockSay).toHaveBeenCalledWith({
    id: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
    isNew: true,
    text: "48 x 52",
    photo: null,
  });
  // Its address, so that loading the page again shows it again.
  expect(mockSetParams).toHaveBeenLastCalledWith({
    chat: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
  });
});

test("shows a message that still waits for its answer, and one that got none", async () => {
  const sent = { who: "student", text: "48 x 52", photo: "2", has_photo: true };
  const chat = { ...CHAT, title: "", messages: [{ ...sent, waiting: true }] };
  mockTutor = { data: { access: "open", is_ready: true, chat } };
  mockChats = { data: [{ ...chat, updated_at: new Date().toISOString() }] };
  await render(tutorPage());
  screen.getByText("48 x 52");
  screen.getByText("Reading your problem…");
  expect(screen.queryByText("Send Again")).toBeNull();
  await fireEvent.press(screen.getByLabelText("Past Chats"));
  screen.getByText("Untitled Chat");
  await screen.unmount();

  const failed = { ...chat, messages: [{ ...sent, failed: true }] };
  mockTutor = { data: { access: "open", is_ready: true, chat: failed } };
  await render(tutorPage());
  screen.getByText("The tutor didn’t answer.");
  mockSay.mockClear();
  await fireEvent.press(screen.getByText("Send Again"));
  expect(mockSay).toHaveBeenCalledWith({
    id: CHAT.id,
    isNew: false,
    text: "48 x 52",
    photo: { type: "image/jpeg", data: "QUJD" },
  });
});

test("puts the words back only if the message wasn't kept", async () => {
  mockTutor = { data: { access: "open", is_ready: true, chat: CHAT } };
  await render(tutorPage());
  const box = screen.getByLabelText("Your message");
  for (const isKept of [true, false]) {
    mockSay.mockRejectedValueOnce(new Error("no internet"));
    mockIsKept.mockReturnValueOnce(isKept);
    await fireEvent.changeText(box, "99");
    await fireEvent.press(screen.getByLabelText("Send"));
    await waitFor(() => {
      expect(box.props.value).toBe(isKept ? "" : "99");
    });
  }
});

test("asks again for a chat's name only while the tutor may still give one", () => {
  const minutesAgo = (minutes: number) =>
    DateTime.now().minus({ minutes }).toISO();
  expect(isUnnamed({ title: "", updated_at: minutesAgo(1) })).toBe(true);
  expect(isUnnamed({ title: "", updated_at: minutesAgo(9) })).toBe(false);
  expect(isUnnamed({ title: "12 × 12", updated_at: minutesAgo(1) })).toBe(
    false,
  );
});

test("something new starts its own chat, with its words and photo", async () => {
  const told: TutorChat["messages"][number] = {
    who: "tutor",
    text: "That’s something new, so it needs its own chat.",
    new_chat: { text: "What is 13 x 13?", has_photo: true, photo: "2" },
  };
  const chat = { ...CHAT, messages: [...CHAT.messages, told] };
  mockTutor = { data: { access: "open", is_ready: true, chat } };
  await render(tutorPage());
  mockSay.mockClear();
  await fireEvent.press(screen.getByText("Start a New Chat"));
  expect(mockSay).not.toHaveBeenCalled();
  mockParams = {};
  await screen.rerender(tutorPage());
  expect(mockSay).toHaveBeenCalledTimes(1);
  expect(mockSay).toHaveBeenCalledWith(
    expect.objectContaining({
      isNew: true,
      text: "What is 13 x 13?",
      photo: { type: "image/jpeg", data: "QUJD" },
    }),
  );
});

test.each([
  ["$1 + 4 \\underline{\\quad} 7$", "$1 + 4 \\square 7$"],
  ["$1 + 4\\ \\underline{\\hspace{1cm}}\\ 7$", "$1 + 4 \\square 7$"],
  ["$1 + 4 \\boxed{?} 7$", "$1 + 4 \\square 7$"],
  ["$1 + 4 \\underline{\\text{ }} 7$", "$1 + 4 \\square 7$"],
  ["$1 + 4 ____ 7$", "$1 + 4 \\square 7$"],
  ["$1 + 4 \\_\\_ 7$", "$1 + 4 \\square 7$"],
  ["$1 + 4 \\text{__} 7$", "$1 + 4 \\square 7$"],
  ["$1 + 4 \\Box 7$", "$1 + 4 \\square 7$"],
  ["What is ___?", "What is $\\square$?"],
  ["Is it < or >?", "Is it $<$ or $>$?"],
  ["$\\dfrac{\\underline{\\quad}}{36}$", "$\\dfrac{ \\square }{36}$"],
])("writes the blank in %s as a box", (source, expected) => {
  expect(withBoxes(source)).toBe(expected);
});

test("leaves everything else as it is", () => {
  const text =
    "It costs \\$5 at $x_1 + \\underline{12} \\boxed{7}$ or $2\\ \\text{cm}$";
  expect(withBoxes(text)).toBe(text);
});
