import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useUser } from "~/components/contexts/session";
import { DeleteAccount } from "~/components/screens/profile/DeleteAccount";
import { saveAppleName } from "~/lib/apple";
import * as AppleAuthentication from "expo-apple-authentication";

const mockCalls: string[] = [];
const mockUpdate = jest.fn((_row: object) => ({
  eq: () => Promise.resolve({ error: null }),
}));
const mockInvalidate = jest.fn();
const mockInvoke = jest.fn();
jest.mock("~/lib/clients", () => ({
  queryClient: {
    invalidateQueries: (query: object) => mockInvalidate(query) as unknown,
  },
  supabase: {
    from: () => ({ update: (row: object) => mockUpdate(row) }),
    rpc: (name: string) => {
      mockCalls.push(name);
      return Promise.resolve({ error: null });
    },
    functions: {
      invoke: (name: string, options: object) => {
        mockCalls.push(name);
        return mockInvoke(options) as unknown;
      },
    },
    auth: {
      signOut: () => Promise.resolve({ error: null }),
      updateUser: () => Promise.resolve({ error: null }),
    },
  },
}));
jest.mock("~/components/contexts/session", () => ({ useUser: jest.fn() }));
jest.mock("expo-apple-authentication", () => ({ signInAsync: jest.fn() }));
const mockSignIn = jest.mocked(AppleAuthentication.signInAsync);

const useAccountFrom = (...providers: string[]) =>
  jest.mocked(useUser).mockReturnValue({
    id: "user-1",
    app_metadata: { providers },
    // What Supabase answers right after joining Apple to a Google account.
    identities: [{ provider: providers[0] }],
  } as never);

const onDeleted = jest.fn();
const pressDelete = async () => {
  await fireEvent.press(screen.getByText("Delete"));
  await act(() => Promise.resolve());
};
const openAndDelete = async () => {
  await render(<DeleteAccount onDeleted={onDeleted} />);
  await fireEvent.press(screen.getByText("Delete account"));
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
  mockInvoke.mockResolvedValue({ error: null });
});
afterEach(() => {
  jest.useRealTimers();
});

test("disconnects Apple, then deletes the account", async () => {
  useAccountFrom("apple");
  await openAndDelete();
  expect(mockInvoke).toHaveBeenCalledWith(
    expect.objectContaining({ body: { code: "code" } }),
  );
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
  mockInvoke.mockResolvedValue({ error: new Error("no answer") });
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

const person = (name?: string) =>
  ({ id: "user-1", user_metadata: { full_name: name } }) as never;
const appleName = (givenName: string | null, familyName: string | null) =>
  ({ givenName, familyName }) as never;

test("saves a new person's name and shows it straight away", async () => {
  await saveAppleName(person(), appleName("Made", "Up"));
  expect(mockUpdate).toHaveBeenCalledWith({ full_name: "Made Up" });
  expect(mockInvalidate).toHaveBeenCalledWith({
    queryKey: ["profile", "user-1"],
  });
});

test("saves no blank name, and never replaces one", async () => {
  await saveAppleName(person(), appleName(null, null));
  await saveAppleName(person(), null);
  await saveAppleName(person("Made Up"), appleName("Other", "Name"));
  expect(mockUpdate).not.toHaveBeenCalled();
});
