import { fireEvent, render, screen } from "@testing-library/react-native";
import { withBoxes } from "~/components/screens/tutor/blanks";
import { widthBefore } from "~/components/screens/tutor/Equations";
import { pageHead } from "~/lib/site/pageHead";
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
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: unknown }) => children,
  useRouter: () => ({
    replace: jest.fn(),
    push: mockPush,
    setParams: jest.fn(),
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
  await fireEvent.press(screen.getByLabelText("Past problems"));
  expect(mockPush).toHaveBeenCalledWith("/tutor/past");
  await screen.unmount();
  mockChats = {
    data: [{ id: "1", title: CHAT.title, updated_at: "2026-12-27T22:00:00Z" }],
  };
  await render(<PastProblemsScreen />);
  screen.getByText(CHAT.title);
  expect(screen.queryByText(/delete/i)).toBeNull();
});

test("lines up equations by their equals signs", () => {
  expect(widthBefore("$3x + 2 = 11$")).toBeGreaterThan(
    widthBefore("$3x = 9$") + 1,
  );
  expect(widthBefore("$\\frac{a = 1}{2}$")).toBe(0);
  expect(widthBefore("$x \\left(2\\right) \\le 3$")).toBeGreaterThan(1);
});

test("sends what was typed, and starts a new problem", async () => {
  mockTutor = { data: { is_ready: true, chat: CHAT } };
  await render(<TutorScreen />);
  await fireEvent.press(screen.getByText("New problem"));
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
