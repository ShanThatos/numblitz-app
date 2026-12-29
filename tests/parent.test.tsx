import { fireEvent, render, screen } from "@testing-library/react-native";
import { ParentsPage, ParentsYes } from "~/api/parent";
import { ParentPage } from "~/components/screens/parent/ParentPage";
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
  useProfile: () => ({ data: { data: { full_name: null, grade: mockGrade } } }),
  useSaveStudent: () => ({ mutate: jest.fn() }),
}));
jest.mock("~/api/tournaments", () => ({
  messageFor: (error: Error) => error.message,
}));
const mockInvalidate = jest.fn(() => Promise.resolve());
jest.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
  useMutation: ({
    mutationFn,
    onSuccess,
  }: {
    mutationFn: () => Promise<void>;
    onSuccess: () => void;
  }) => ({ mutate: () => void mutationFn().then(onSuccess) }),
}));
const mockGoBack = jest.fn();
jest.mock("~/hooks/use-go-back", () => () => mockGoBack);
jest.mock("~/hooks/use-status-bar", () => jest.fn());
jest.mock("~/components/contexts/session", () => ({
  useSession: () => ({ session: { user: { id: "5" } }, loading: false }),
}));
const mockDontAsk = jest.fn(() => Promise.resolve());
jest.mock("~/components/screens/student/AskForStudent", () => ({
  dontAskForStudent: (...args: unknown[]) => mockDontAsk(...(args as [])),
}));
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: unknown }) => children,
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("~/components/ui/Feedback", () => ({ Feedback: () => null }));

beforeEach(() => jest.clearAllMocks());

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
  expect(mockAsk).toHaveBeenCalledWith("p@x.test");
  // A new account is asked again next time.
  await fireEvent.press(screen.getByText("Not Now, Just Look Around"));
  expect(mockDontAsk).not.toHaveBeenCalled();
  expect(mockGoBack).toHaveBeenCalled();
});

test("asks only the parent that an older account has, and only once", async () => {
  mockYes = { state: "none", email: "mom@x.test", waits: false };
  await render(<AskParentScreen />);
  expect(screen.queryByLabelText("Parent’s Email")).toBeNull();
  await fireEvent.press(screen.getByText("Email the Code"));
  expect(mockAsk).toHaveBeenCalledWith("mom@x.test");
  await fireEvent.press(screen.getByText("Not Now, Just Look Around"));
  expect(mockDontAsk).toHaveBeenCalledWith("5");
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
      tutor: { is_on: true, has_data: true },
      mails: null,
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
