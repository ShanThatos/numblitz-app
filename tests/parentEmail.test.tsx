import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { ACCOUNT } from "~/lib/account";
import ParentEmailScreen from "../app/profile/parent";

const mockSend = jest.fn((_email: string) =>
  Promise.resolve({ id: "1", email: "old@x.test" }),
);
const mockEnter = jest.fn((_id: string, _code: string, _email: string) =>
  Promise.resolve({ id: "2" }),
);
const mockFinish = jest.fn((_id: string, _code: string) => Promise.resolve());
let mockCurrent: string | null = "old@x.test";
jest.mock("~/api/profile", () => ({
  useParentEmail: () => ({ data: mockCurrent }),
  sendParentCode: (email: string) => mockSend(email),
  enterParentCode: (id: string, code: string, email: string) =>
    mockEnter(id, code, email),
  finishParentChange: (id: string, code: string) => mockFinish(id, code),
}));
jest.mock("~/api/tournaments", () => ({
  messageFor: (error: unknown) => (error ? "No" : ""),
}));
const mockDismissTo = jest.fn();
const mockRedirect = jest.fn();
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: unknown }) => children,
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
  useRouter: () => ({ dismissTo: mockDismissTo }),
}));
jest.mock("~/hooks/use-go-back", () => () => jest.fn());
jest.mock("~/hooks/use-status-bar", () => jest.fn());
jest.mock("~/lib/clients", () => ({ supabase: {} }));
jest.mock("~/components/contexts/session", () => ({
  useSession: () => ({ session: {}, loading: false }),
}));

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ParentEmailScreen />
    </QueryClientProvider>,
  );

test("changes the parent's email with a code from each address", async () => {
  await show();
  await fireEvent.changeText(screen.getByLabelText("New Email"), "new");
  await fireEvent.press(screen.getByText("Email the Code"));
  expect(mockSend).not.toHaveBeenCalled();
  await fireEvent.changeText(
    screen.getByLabelText("New Email"),
    " new@x.test ",
  );
  await fireEvent.press(screen.getByText("Email the Code"));
  expect(mockSend).toHaveBeenCalledWith("new@x.test");

  screen.getByText("old@x.test");
  await fireEvent.changeText(screen.getByLabelText("Code"), "123456");
  await fireEvent.press(screen.getByText("Continue"));
  expect(mockEnter).toHaveBeenCalledWith("1", "123456", "new@x.test");

  screen.getByText("new@x.test");
  expect(mockFinish).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText("Change Email"));
  expect(mockFinish).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText("Code"), "654321");
  await fireEvent.press(screen.getByText("Change Email"));
  expect(mockFinish).toHaveBeenCalledWith("2", "654321");
  expect(mockDismissTo).toHaveBeenCalledWith(ACCOUNT);
});

test("asks for no parent's email where there is none", async () => {
  mockCurrent = null;
  await show();
  expect(screen.queryByLabelText("New Email")).toBeNull();
  expect(mockRedirect).toHaveBeenCalledWith(ACCOUNT);
});
