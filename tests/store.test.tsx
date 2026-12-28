import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { useLatePurchases } from "~/api/store";
import { TournamentRefusal } from "~/api/tournaments";
import {
  BuyInApp,
  ManageInApp,
} from "~/components/screens/membership/BuyInApp";
import { AppState } from "react-native";

const ACCOUNT = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
let mockListener: (event: { transaction: string }) => void;
const mockStore = {
  getProduct: jest.fn(() =>
    Promise.resolve({ price: "$12.99", country: "USA" }),
  ),
  buy: jest.fn(),
  restore: jest.fn(),
  manage: jest.fn(() => Promise.resolve()),
  finish: jest.fn(() => Promise.resolve()),
  getUnfinished: jest.fn(() => Promise.resolve(["7"])),
  addListener: (_: string, listener: typeof mockListener) => {
    mockListener = listener;
    return { remove: jest.fn() };
  },
};
jest.mock("~/modules/store", () => ({
  get store() {
    return mockStore;
  },
}));
const mockAsk = jest.fn();
jest.mock("~/hooks/use-go-back", () => () => jest.fn());
jest.mock("~/lib/clients", () => ({ supabase: {} }));
jest.mock("~/api/tournaments", () => ({
  ...jest.requireActual<object>("~/api/tournaments"),
  askMembership: (...sent: unknown[]) => mockAsk(...sent) as unknown,
}));
jest.mock("~/components/contexts/session", () => ({
  useUser: () => ({ id: ACCOUNT }),
}));

// Without its timers for forgetting, which would keep the tests waiting.
const show = (page: React.ReactElement) =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { gcTime: Infinity },
            mutations: { gcTime: Infinity },
          },
        })
      }
    >
      {page}
    </QueryClientProvider>,
  );

const buy = async () => {
  await show(<BuyInApp />);
  await fireEvent.press(
    await screen.findByRole("button", { name: "Join for $12.99 a month" }),
  );
};

beforeEach(() => {
  jest.spyOn(console, "warn").mockImplementation(() => undefined);
  mockStore.buy.mockReset().mockResolvedValue({
    state: "bought",
    transaction: "42",
  });
  mockStore.restore.mockReset();
  mockStore.finish.mockClear();
  mockAsk.mockReset().mockResolvedValue({});
});

test("a purchase carries the account, and ends once our server has it", async () => {
  await buy();
  await waitFor(() => {
    expect(mockStore.finish).toHaveBeenCalledWith("42");
  });
  expect(mockStore.buy).toHaveBeenCalledWith(
    "com.shanthatos.numblitz.membership.month",
    ACCOUNT,
  );
  expect(mockAsk).toHaveBeenCalledWith("/apple", { transaction: "42" });
  expect(screen.queryByRole("alert")).toBeNull();
});

test("a paid purchase isn't forgotten when our server doesn't answer", async () => {
  mockAsk.mockRejectedValue(new Error("offline"));
  await buy();
  expect(await screen.findByText(/Apple took your payment/)).toBeTruthy();
  expect(mockStore.finish).not.toHaveBeenCalled();
});

test("nothing is said about a payment when someone cancels", async () => {
  mockStore.buy.mockResolvedValue({ state: "canceled" });
  await buy();
  expect(mockAsk).not.toHaveBeenCalled();
  expect(screen.queryByRole("alert")).toBeNull();
});

test("a parent may have to approve it", async () => {
  mockStore.buy.mockResolvedValue({ state: "pending" });
  await buy();
  expect(await screen.findByText(/a parent has to approve/)).toBeTruthy();
});

test("restoring says so when there is nothing, or when it is another account's", async () => {
  mockStore.restore.mockResolvedValueOnce([]);
  await show(<BuyInApp />);
  const name = "Restore a purchase";
  await fireEvent.press(await screen.findByRole("button", { name }));
  expect(await screen.findByText(/found no membership/)).toBeTruthy();

  // Nobody entered the password that Apple asked for.
  mockStore.restore.mockResolvedValueOnce(null);
  await fireEvent.press(await screen.findByRole("button", { name }));
  await waitFor(() => {
    expect(screen.queryByText(/found no membership/)).toBeNull();
  });

  mockStore.restore.mockResolvedValueOnce(["42"]);
  mockAsk.mockRejectedValue(
    new TournamentRefusal("It belongs to another account", 409),
  );
  await fireEvent.press(await screen.findByRole("button", { name }));
  expect(await screen.findByText(/another account/)).toBeTruthy();
});

test("purchases from while the app was closed or hidden are taken in", async () => {
  const listen = jest.spyOn(AppState, "addEventListener");
  const Late = () => {
    useLatePurchases();
    return null;
  };
  await show(<Late />);
  await waitFor(() => {
    expect(mockStore.finish).toHaveBeenCalledWith("7");
  });
  await act(() => {
    mockListener({ transaction: "8" });
  });
  await waitFor(() => {
    expect(mockStore.finish).toHaveBeenCalledWith("8");
  });
  mockStore.getUnfinished.mockResolvedValueOnce(["9"]);
  await act(() => {
    listen.mock.lastCall?.[1]("active");
  });
  await waitFor(() => {
    expect(mockStore.finish).toHaveBeenCalledWith("9");
  });
});

test("sees that it was canceled, though Apple tells our server later", async () => {
  jest.useFakeTimers();
  const ask = jest.fn(() => Promise.resolve("Renews"));
  const Page = () => {
    useQuery({ queryKey: ["membership"], queryFn: ask });
    return <ManageInApp />;
  };
  await show(<Page />);
  await fireEvent.press(screen.getByText("Change or cancel"));
  await act(() => jest.advanceTimersByTimeAsync(100));
  const before = ask.mock.calls.length;
  await act(() => jest.advanceTimersByTimeAsync(3_000));
  expect(ask.mock.calls.length).toBe(before + 1);
  await act(() => jest.advanceTimersByTimeAsync(10_000));
  expect(ask.mock.calls.length).toBe(before + 2);
  jest.useRealTimers();
});
