import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { ACCOUNT } from "~/lib/account";
import DeleteAccountScreen from "../app/profile/delete";

const mockSend = jest.fn(() =>
  Promise.resolve({ id: "1", email: "parent@x.test" }),
);
const mockEnter = jest.fn((_id: string, _code: string) => Promise.resolve());
let mockEmail: string | null = "parent@x.test";
jest.mock("~/api/profile", () => ({
  useDeletionEmail: () => ({ data: mockEmail }),
  sendDeleteCode: () => mockSend(),
  enterDeleteCode: (id: string, code: string) => mockEnter(id, code),
}));
jest.mock("~/api/membership", () => ({ useMembership: () => ({}) }));
jest.mock("~/api/tournaments", () => ({
  messageFor: (error: unknown) => (error ? "Wrong code" : ""),
}));
const mockRpc = jest.fn((_name: string) =>
  Promise.resolve<{ error: { code: string } | null }>({ error: null }),
);
jest.mock("~/lib/clients", () => ({
  supabase: {
    rpc: (name: string) => mockRpc(name),
    auth: { signOut: () => Promise.resolve({ error: null }) },
  },
}));
jest.mock("expo-apple-authentication", () => ({ signInAsync: jest.fn() }));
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
jest.mock("~/components/contexts/session", () => ({
  useSession: () => ({ session: {}, loading: false }),
  useUser: () => ({ app_metadata: { providers: ["google"] } }),
}));

const press = async (name: string) => {
  await fireEvent.press(screen.getByText(name));
  await act(() => Promise.resolve());
};
const open = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DeleteAccountScreen />
    </QueryClientProvider>,
  );
const enterCode = async () => {
  await open();
  await press("Email the Code");
  await fireEvent.changeText(screen.getByLabelText("Code"), "123456");
  await press("Delete Account");
};
beforeEach(() => {
  jest.clearAllMocks();
  mockEmail = "parent@x.test";
});

test("deletes the account only after the parent's code", async () => {
  mockEnter.mockRejectedValueOnce(new Error("wrong"));
  await enterCode();
  expect(mockEnter).toHaveBeenCalledWith("1", "123456");
  expect(screen.getByText("Wrong code")).toBeOnTheScreen();
  expect(mockRpc).not.toHaveBeenCalled();

  await press("Delete Account");
  expect(mockRpc).toHaveBeenCalledWith("delete_user");
  expect(mockDismissTo).toHaveBeenCalledWith("/");
});

test("tries again without a new code when deleting failed", async () => {
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  mockRpc.mockResolvedValueOnce({ error: { code: "" } });
  await enterCode();
  expect(screen.getByText("Not Deleted Yet")).toBeOnTheScreen();
  await press("Delete Account");
  expect(mockEnter).toHaveBeenCalledTimes(1);
  expect(mockDismissTo).toHaveBeenCalledWith("/");
});

test("asks for a new code when the last one was too long ago", async () => {
  mockRpc.mockResolvedValueOnce({ error: { code: "PT403" } });
  await enterCode();
  expect(screen.getByText(/enter a new code/)).toBeOnTheScreen();
  expect(screen.getByText("Email the Code")).toBeOnTheScreen();
});

test("is not for accounts without a parent's email", async () => {
  mockEmail = null;
  await open();
  expect(mockRedirect).toHaveBeenCalledWith(ACCOUNT);
});
