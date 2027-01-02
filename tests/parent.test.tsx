import { fireEvent, render, screen } from "@testing-library/react-native";
import { ParentsPage, ParentsYes } from "~/api/parent";
import { ParentPage } from "~/components/screens/parent/ParentPage";
import { AskForStudent } from "~/components/screens/student/AskForStudent";
import AskParentScreen from "../app/parent/ask";

const mockAsk = jest.fn(() => Promise.resolve({ id: "7" }));
const mockEnter = jest.fn(() => Promise.resolve());
const mockChange = jest.fn();
let mockYes: ParentsYes;
jest.mock("~/api/parent", () => ({
  askParent: (...args: unknown[]) => mockAsk(...(args as [])),
  enterParentsCode: (...args: unknown[]) => mockEnter(...(args as [])),
  useParentsYes: () => ({ data: mockYes }),
  useParentsChange: () => ({ mutate: mockChange, isPending: false }),
}));
const mockGrade = null;
jest.mock("~/api/profile", () => ({
  useProfile: () => ({
    data: { data: { id: "5", full_name: null, grade: mockGrade } },
  }),
  useSaveStudent: () => ({ mutate: jest.fn() }),
  useDeletionEmail: () => ({ data: null }),
}));
jest.mock("~/api/membership", () => ({ useMembership: () => ({}) }));
jest.mock("~/api/tournaments", () => ({
  messageFor: (error: Error | null) => error?.message ?? "",
}));
const mockInvalidate = jest.fn(() => Promise.resolve());
jest.mock("~/lib/queryClient", () => ({ queryClient: {} }));
jest.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
  useMutation: ({
    mutationFn,
    onSuccess,
  }: {
    mutationFn: (input: unknown) => Promise<void>;
    onSuccess: () => void;
  }) => ({
    mutate: (input: unknown) => void mutationFn(input).then(onSuccess),
    reset: jest.fn(),
  }),
}));
const mockGoBack = jest.fn();
jest.mock("~/hooks/use-go-back", () => () => mockGoBack);
jest.mock("~/hooks/use-status-bar", () => jest.fn());
jest.mock("~/components/contexts/session", () => ({
  useSession: () => ({
    session: { user: { id: "5", email: "me@x.test" } },
    loading: false,
  }),
  useUser: () => undefined,
}));
const mockSignOut = jest.fn(() => Promise.resolve());
jest.mock("~/lib/clients", () => ({
  supabase: { auth: { signOut: () => mockSignOut() } },
}));
const mockPush = jest.fn();
const mockRouter = { push: mockPush };
let mockPath = "/";
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: unknown }) => children,
  Redirect: () => null,
  usePathname: () => mockPath,
  useRouter: () => mockRouter,
}));

jest.mock("~/components/ui/Feedback", () => ({ Feedback: () => null }));

beforeEach(() => jest.clearAllMocks());

test("a new account can be deleted before the yes, and an older one in its settings", async () => {
  for (const waits of [true, false]) {
    mockYes = { state: "none", email: null, waits };
    await render(<AskParentScreen />);
    expect(!!screen.queryByText("Delete Account")).toBe(waits);
    expect(!!screen.queryByText("Account Settings")).toBe(!waits);
    await screen.unmount();
  }
});

test("asks for the parent's email, and nothing about the student before the yes", async () => {
  mockYes = { state: "none", email: null, waits: true };
  await render(<AskParentScreen />);
  expect(screen.queryByText("Student’s Name")).toBeNull();
  await fireEvent.press(screen.getByText("Email the Code"));
  screen.getByText("Check the email address.");
  expect(mockAsk).not.toHaveBeenCalled();
  await fireEvent.changeText(
    screen.getByLabelText("Parent’s Email"),
    " p@x.test ",
  );
  await fireEvent.press(screen.getByText("Email the Code"));
  expect(mockAsk).toHaveBeenCalledWith("p@x.test", false);
  // There is no way past it but signing out.
  expect(screen.queryByLabelText("Back")).toBeNull();
  expect(screen.queryByText("Account Settings")).toBeNull();
  await fireEvent.press(screen.getByText("Sign Out"));
  expect(mockSignOut).toHaveBeenCalled();
});

test("asks only the parent that an older account has, which can open its settings", async () => {
  mockYes = { state: "none", email: "mom@x.test", waits: false };
  await render(<AskParentScreen />);
  expect(screen.queryByLabelText("Parent’s Email")).toBeNull();
  expect(screen.queryByText("I’m Over 18 and Using It Myself")).toBeNull();
  await fireEvent.press(screen.getByText("Email the Code"));
  expect(mockAsk).toHaveBeenCalledWith("mom@x.test", false);
  screen.getByText("Account Settings");
});

test("an adult gets a code for their own email, and confirms their age with it", async () => {
  mockYes = { state: "none", email: null, waits: true };
  const page = await render(<AskParentScreen />);
  await fireEvent.press(screen.getByText("I’m Over 18 and Using It Myself"));
  // Only the address of the account, which nobody can change here.
  screen.getByText("me@x.test");
  expect(screen.queryByLabelText(/Email/)).toBeNull();
  await fireEvent.press(screen.getByText("Email the Code"));
  expect(mockAsk).toHaveBeenCalledWith("me@x.test", true);
  mockYes = {
    state: "asked",
    email: "me@x.test",
    waits: true,
    is_adult: true,
    id: "7",
    needs_code: true,
  };
  await page.rerender(<AskParentScreen />);
  screen.getByText(/18 or older/);
  await fireEvent.changeText(screen.getByLabelText("Code"), "123456");
  await fireEvent.press(screen.getByText("Confirm"));
  expect(mockEnter).toHaveBeenCalledWith("7", "123456");
  await fireEvent.press(screen.getByText("Ask a Parent Instead"));
  screen.getByLabelText("Parent’s Email");
});

test("takes the parent's code", async () => {
  mockYes = {
    state: "asked",
    email: "p@x.test",
    waits: true,
    id: "7",
    needs_code: true,
  };
  await render(<AskParentScreen />);
  await fireEvent.changeText(screen.getByLabelText("Code"), "123 456");
  await fireEvent.press(screen.getByText("Yes, I Give Permission"));
  expect(mockEnter).toHaveBeenCalledWith("7", "123456");
  expect(mockInvalidate).toHaveBeenCalledWith();
  await fireEvent.press(screen.getByText("Use a Different Email"));
  screen.getByLabelText("Parent’s Email");
});

test("needs no second code from whoever just signed in with that address", async () => {
  mockYes = {
    state: "asked",
    email: "p@x.test",
    waits: true,
    id: "7",
    needs_code: false,
  };
  await render(<AskParentScreen />);
  expect(screen.queryByLabelText("Code")).toBeNull();
  await fireEvent.press(screen.getByText("Yes, I Give Permission"));
  expect(mockEnter).toHaveBeenCalledWith("7");
});

test("after the yes it asks for the name and grade", async () => {
  mockYes = { state: "agreed", email: "p@x.test", waits: false };
  await render(<AskParentScreen />);
  screen.getByText("Who Is the Student?");
});

const PAGE: ParentsPage = {
  until: "2099-01-01T00:00:00Z",
  students: [
    {
      id: "a",
      name: "Maya Patel",
      grade: 5,
      topics: { done: 3, all: 91 },
      tests: [],
      tutor: { is_on: true, needs_yes: false, has_data: true },
      mails: null,
      pays_apple: false,
    },
  ],
};

test("a parent turns the tutor off, and confirms before anything is deleted", async () => {
  await render(<ParentPage link="l" page={PAGE} />);
  await fireEvent.press(screen.getByLabelText("AI math tutor"));
  expect(mockChange).toHaveBeenLastCalledWith({ tutor: false });
  // There is nobody yet who could compete.
  expect(screen.queryByText("Emails About Competitions")).toBeNull();
  await fireEvent.press(screen.getByText("Delete Maya’s Account"));
  expect(mockChange).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByText("Delete Account"));
  expect(mockChange).toHaveBeenLastCalledWith(
    { delete_account: true },
    expect.anything(),
  );
});

test("the parent page says what a switch there can't do", async () => {
  const [student] = PAGE.students;
  const page = {
    ...PAGE,
    students: [
      {
        ...student,
        tutor: { is_on: false, needs_yes: true, has_data: false },
        pays_apple: true,
      },
    ],
  };
  await render(<ParentPage link="l" page={page} />);
  // An older yes was only to competitions.
  screen.getByText(/It needs your permission first/);
  expect(screen.queryByLabelText("AI math tutor")).toBeNull();
  await fireEvent.press(screen.getByText("Delete Maya’s Account"));
  screen.getByText(/Apple keeps charging you/);
});

test("leads every page to the parent's yes, but not the ones that must stay open", async () => {
  mockYes = { state: "none", email: null, waits: true };
  const visit = async (path: string) => {
    mockPath = path;
    mockPush.mockClear();
    await render(<AskForStudent />);
    return mockPush.mock.calls.length > 0;
  };
  for (const path of ["/", "/tutor", "/profile", "/practice/a/b", "/search"])
    expect(await visit(path)).toBe(true);
  for (const path of ["/parent/ask", "/parent/allow", "/privacy", "/support"])
    expect(await visit(path)).toBe(false);
  mockYes = { state: "none", email: null, waits: false };
  expect(await visit("/tests")).toBe(true);
});
