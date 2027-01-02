import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useUser } from "~/components/contexts/session";
import { DeleteAccount } from "~/components/screens/profile/DeleteAccount";
import * as AppleAuthentication from "expo-apple-authentication";

const mockCalls: string[] = [];
const mockFetch = jest.fn<Promise<Partial<Response>>, [string, RequestInit]>();
jest.mock("~/lib/clients", () => ({
  supabase: {
    rpc: (name: string) => {
      mockCalls.push(name);
      return Promise.resolve({ error: null });
    },
    auth: {
      getSession: () =>
        Promise.resolve({ data: { session: { access_token: "session" } } }),
      signOut: () => Promise.resolve({ error: null }),
    },
  },
}));
jest.mock("~/components/contexts/session", () => ({ useUser: jest.fn() }));
let mockPayment: { by: string; ends_at: string | null } | null = null;
jest.mock("~/api/membership", () => ({
  useMembership: () => ({ data: { payment: mockPayment } }),
}));
let mockEmail: string | null = null;
jest.mock("~/api/profile", () => ({
  useDeletionEmail: () => ({ data: mockEmail }),
}));
const mockPush = jest.fn();
jest.mock("expo-router", () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock("expo-apple-authentication", () => ({ signInAsync: jest.fn() }));
const mockSignIn = jest.mocked(AppleAuthentication.signInAsync);

const useAccountFrom = (...providers: string[]) =>
  jest.mocked(useUser).mockReturnValue({
    id: "user-1",
    app_metadata: { providers },
    identities: [{ provider: providers[0] }],
  } as never);

const onDeleted = jest.fn();
const pressDelete = async () => {
  await fireEvent.press(screen.getByText("Delete"));
  await act(() => Promise.resolve());
};
const openAndDelete = async () => {
  await render(<DeleteAccount onDeleted={onDeleted} />);
  await fireEvent.press(screen.getByText("Delete Account"));
  await act(() => {
    jest.advanceTimersByTime(5000);
  });
  await pressDelete();
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockCalls.length = 0;
  mockSignIn.mockResolvedValue({ authorizationCode: "code" } as never);
  mockFetch.mockImplementation((url) => {
    mockCalls.push(url.split("/").pop() ?? "");
    return Promise.resolve({ ok: true });
  });
  global.fetch = mockFetch as never;
});
afterEach(() => {
  jest.useRealTimers();
});

test("disconnects Apple, then deletes the account", async () => {
  useAccountFrom("apple");
  await openAndDelete();
  expect(mockFetch.mock.calls[0][1]).toMatchObject({
    headers: { Authorization: "Bearer session" },
    body: JSON.stringify({ code: "code" }),
  });
  expect(mockCalls).toEqual(["disconnect-apple", "delete_user"]);
  expect(onDeleted).toHaveBeenCalled();
});

test("disconnects Apple from an account that began with Google", async () => {
  useAccountFrom("google", "apple");
  await openAndDelete();
  expect(mockCalls).toEqual(["disconnect-apple", "delete_user"]);
});

test("deletes a Google account without asking Apple", async () => {
  useAccountFrom("google");
  await openAndDelete();
  expect(mockSignIn).not.toHaveBeenCalled();
  expect(mockCalls).toEqual(["delete_user"]);
});

test("still deletes the account when Apple can't be reached", async () => {
  jest.spyOn(console, "error").mockImplementation(() => undefined);
  mockFetch.mockRejectedValue(new Error("no answer"));
  useAccountFrom("apple");
  await openAndDelete();
  expect(mockCalls).toContain("delete_user");
});

test("deletes nothing when Apple's question is canceled, until asked again", async () => {
  mockSignIn.mockRejectedValue({ code: "ERR_REQUEST_CANCELED" });
  useAccountFrom("apple");
  await openAndDelete();
  expect(mockCalls).toEqual([]);
  expect(screen.getByText(/Nothing was deleted/)).toBeOnTheScreen();

  await pressDelete();
  expect(mockSignIn).toHaveBeenCalledTimes(1);
  expect(mockCalls).toEqual(["delete_user"]);
});

test("someone who pays Apple hears that deleting doesn't stop it", async () => {
  useAccountFrom("google");
  for (const [payment, isWarned] of [
    [{ by: "apple", ends_at: null }, true],
    [{ by: "apple", ends_at: "2099-02-16T15:00:00Z" }, false],
    [{ by: "stripe", ends_at: null }, false],
  ] as const) {
    mockPayment = payment;
    const { unmount } = await render(<DeleteAccount onDeleted={onDeleted} />);
    await fireEvent.press(screen.getByText("Delete Account"));
    expect(!!screen.queryByText(/Apple keeps charging you/)).toBe(isWarned);
    await unmount();
  }
  mockPayment = null;
});

test("leads to the page for the code where a parent gave an email", async () => {
  mockEmail = "parent@x.test";
  useAccountFrom("google");
  await render(<DeleteAccount onDeleted={onDeleted} />);
  await fireEvent.press(screen.getByText("Delete Account"));
  expect(mockPush).toHaveBeenCalledWith("/profile/delete");
  expect(screen.queryByText("Delete Your Account?")).toBeNull();
  expect(mockCalls).toEqual([]);
  mockEmail = null;
});
