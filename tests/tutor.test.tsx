import { fireEvent, render, screen } from "@testing-library/react-native";
import { SectionBar } from "~/components/screens/sections/SectionBar";
import { withBoxes } from "~/components/screens/tutor/blanks";
import { widthBefore } from "~/components/screens/tutor/Equations";
import { pageHead } from "~/lib/site/pageHead";
import { byAge } from "~/lib/tutorChats";
import { DateTime } from "luxon";
import { Image } from "react-native";
import TutorScreen from "../app/tutor";
import PastProblemsScreen from "../app/tutor/past";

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

let mockSession: object | null = {};
let mockTutor: object = {};
let mockChats: object = {};
const mockPush = jest.fn();
const mockSetParams = jest.fn();
const mockSay = jest.fn(() => Promise.resolve(CHAT));
jest.mock("~/api/tutor", () => ({
  useTutor: () => mockTutor,
  useTutorChats: () => mockChats,
  useTutorPhoto: (id?: string) => ({
    data: id && { type: "image/jpeg", data: "QUJD" },
  }),
  useSay: () => ({ mutateAsync: mockSay, reset: jest.fn(), status: "idle" }),
}));
jest.mock("~/api/tournaments", () => ({ messageFor: () => "" }));
let mockSections: string[] = [];
jest.mock("~/api/sections", () => ({ useMySections: () => mockSections }));
let mockWide = false;
jest.mock("~/hooks/use-wide-screen", () => () => mockWide);
jest.mock("expo-router", () => ({
  usePathname: () => "/tutor",
  Link: ({ children }: { children: unknown }) => children,
  useRouter: () => ({
    replace: jest.fn(),
    push: mockPush,
    setParams: mockSetParams,
  }),
  useLocalSearchParams: () => ({}),
}));
jest.mock("~/hooks/use-go-back", () => () => jest.fn());
jest.mock("~/components/contexts/session", () => ({
  useSession: () => ({ session: mockSession, loading: false }),
}));

const NOWHERE = "We can’t find this page";

test("nobody else finds the tutor", async () => {
  mockSession = null;
  mockTutor = { data: { is_ready: true, chat: CHAT } };
  await render(<TutorScreen />);
  screen.getByText(NOWHERE);
  await screen.unmount();
  mockSession = {};
  mockTutor = { error: new Error("Not Found") };
  await render(<TutorScreen />);
  screen.getByText(NOWHERE);
  await screen.unmount();
  mockChats = { error: new Error("Not Found") };
  await render(<PastProblemsScreen />);
  screen.getByText(NOWHERE);
  expect(pageHead("/tutor/past").isListed).toBe(false);
  expect(pageHead("/tutor/past").title).not.toMatch(/tutor/i);
  expect(pageHead("/tutor").isListed).toBe(false);
  expect(pageHead("/tutor").title).not.toMatch(/tutor/i);
});

test("shows the conversation with its drawing and page", async () => {
  mockTutor = { data: { is_ready: true, chat: CHAT } };
  await render(<TutorScreen />);
  screen.getByText("is it $53");
  screen.getByText("Photo");
  screen.getByText("Picture it first.");
  screen.getByLabelText("Two dots on a line");
  screen.getByText("Squares");
  screen.getByText("What goes in the blank?");
  screen.getByLabelText("A red side");
});

test("shows a photo that was kept, and lists past problems", async () => {
  jest.spyOn(Image, "getSize").mockImplementation((_uri, done) => {
    done(3, 4);
    return Promise.resolve() as never;
  });
  const [first, ...rest] = CHAT.messages;
  const chat = { ...CHAT, messages: [{ ...first, photo: "2" }, ...rest] };
  mockTutor = { data: { is_ready: true, chat } };
  await render(<TutorScreen />);
  screen.getByLabelText("Your photo");
  expect(screen.queryByText("Photo")).toBeNull();
  await fireEvent.press(screen.getByLabelText("Past chats"));
  expect(mockPush).toHaveBeenCalledWith("/tutor/past");
  await screen.unmount();
  mockChats = {
    data: [{ id: "1", title: CHAT.title, updated_at: "2026-12-27T22:00:00Z" }],
  };
  await render(<PastProblemsScreen />);
  screen.getByText(CHAT.title);
  expect(screen.queryByText(/delete/i)).toBeNull();
});

test("on a laptop, past problems stand beside the conversation", async () => {
  mockWide = true;
  mockTutor = { data: { is_ready: true, chat: CHAT } };
  mockChats = {
    data: [
      { id: "1", title: CHAT.title, updated_at: new Date().toISOString() },
      { id: "2", title: "Older one", updated_at: "2026-01-01T00:00:00Z" },
    ],
  };
  await render(<TutorScreen />);
  screen.getByText("is it $53");
  screen.getByText("Today");
  expect(screen.getByText("Learn")).toBeTruthy();
  await fireEvent.press(screen.getByText("Older one"));
  expect(mockSetParams).toHaveBeenLastCalledWith({ chat: "2" });
  await fireEvent.press(screen.getByText("New chat"));
  screen.getByText("What are you working on?");
  screen.getByText(CHAT.title);
  await screen.unmount();
  // While the server hasn't answered, and for everyone else.
  mockTutor = {};
  await render(<TutorScreen />);
  expect(screen.queryByText("New chat")).toBeNull();
  await screen.unmount();
  mockWide = false;
});

test("only accounts that have the tutor see its link", async () => {
  await render(<SectionBar />);
  screen.getByText("Progress");
  expect(screen.queryByText("Tutor")).toBeNull();
  await screen.unmount();
  mockSections = ["tutor"];
  await render(<SectionBar />);
  screen.getByText("Tutor");
  mockSections = [];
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
  ).toEqual(["Today", "Yesterday", "Last 7 days", "Older"]);
});

test("lines up equations by their equals signs", () => {
  expect(widthBefore("$3x + 2 = 11$")).toBeGreaterThan(
    widthBefore("$3x = 9$") + 1,
  );
  expect(widthBefore("$\\frac{a = 1}{2}$")).toBe(0);
  expect(widthBefore("$x \\left(2\\right) \\le 3$")).toBeGreaterThan(1);
});

test("sends what was typed, and starts a new chat", async () => {
  mockTutor = { data: { is_ready: true, chat: CHAT } };
  await render(<TutorScreen />);
  await fireEvent.press(screen.getByText("New chat"));
  screen.getByText("What are you working on?");
  await fireEvent.changeText(
    screen.getByLabelText("Your message"),
    " 48 x 52 ",
  );
  await fireEvent.press(screen.getByLabelText("Send"));
  expect(mockSay).toHaveBeenCalledWith({
    chat: null,
    text: "48 x 52",
    photo: null,
  });
});

test("something new starts its own chat, with its words and photo", async () => {
  const told: TutorChat["messages"][number] = {
    who: "tutor",
    text: "That’s something new, so it needs its own chat.",
    new_chat: { text: "What is 13 x 13?", has_photo: true, photo: "2" },
  };
  const chat = { ...CHAT, messages: [...CHAT.messages, told] };
  mockTutor = { data: { is_ready: true, chat } };
  await render(<TutorScreen />);
  mockSay.mockClear();
  await fireEvent.press(screen.getByText("Start a new chat"));
  const small = { type: "image/jpeg", data: "QUJD" };
  expect(mockSay).toHaveBeenCalledTimes(1);
  expect(mockSay).toHaveBeenCalledWith({
    chat: null,
    text: "What is 13 x 13?",
    photo: { ...small, small },
  });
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
