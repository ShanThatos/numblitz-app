import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { membershipNote, TERMS_VERSION } from "~/lib/membership";
import { Platform } from "react-native";
import MembershipScreen from "../app/membership";

import type { Membership } from "~/api/membership";

const NOBODY: Membership = {
  is_on: true,
  is_owner: false,
  prints_locked: false,
  can_pay: true,
  is_test: false,
  free_until: null,
  payment: null,
};
const PAYMENT = {
  failed: false,
  paid_until: "2099-02-19T15:00:00Z",
  renews_at: "2099-02-16T15:00:00Z",
  ends_at: null,
};

const mockOpenStripe = jest.fn(() => Promise.resolve());
let mockMembership = NOBODY;
jest.mock("~/api/membership", () => ({
  openStripe: (...order: unknown[]) => mockOpenStripe(...(order as [])),
  useMembership: () => ({ data: mockMembership, refetch: jest.fn() }),
}));
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: unknown }) => children,
  useLocalSearchParams: () => ({}),
}));
jest.mock("~/hooks/use-go-back", () => () => jest.fn());
jest.mock("~/hooks/use-status-bar", () => jest.fn());
jest.mock("~/lib/clients", () => ({ supabase: {} }));
jest.mock("~/components/contexts/session", () => ({
  useSession: () => ({ session: {}, loading: false }),
}));

test.each<[string, Partial<Membership>]>([
  ["Not a member yet", {}],
  // Nothing about paying shows while it is off.
  ["", { is_on: false }],
  [
    "Free until February 16, 2099",
    { is_on: false, free_until: PAYMENT.renews_at },
  ],
  ["Renews February 16, 2099", { payment: PAYMENT }],
  [
    "Ends February 16, 2099",
    { payment: { ...PAYMENT, ends_at: PAYMENT.renews_at } },
  ],
  [
    "The last payment didn’t go through",
    { payment: { ...PAYMENT, failed: true } },
  ],
])("the profile page says “%s”", (note, membership) => {
  expect(membershipNote({ ...NOBODY, ...membership })).toBe(note);
});

const open = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MembershipScreen />
    </QueryClientProvider>,
  );

// The tests run as the iPhone app.
test("the iPhone app shows no price and no way to pay", async () => {
  mockMembership = NOBODY;
  await open();
  expect(screen.getByText(/nothing to see/)).toBeTruthy();
  expect(screen.queryByText(/\$|pay|code/i)).toBeNull();
});

test("nobody gets to the payment without agreeing first", async () => {
  jest.replaceProperty(Platform, "OS", "web");
  await open();
  const box = screen.getByRole("checkbox");
  expect(box.props["aria-checked"] ?? box.props.accessibilityState).not.toBe(
    true,
  );
  await fireEvent.press(
    screen.getByRole("button", { name: "Pay $10 a month" }),
  );
  expect(mockOpenStripe).not.toHaveBeenCalled();
  expect(screen.getByRole("alert")).toBeTruthy();
  await fireEvent.press(box);
  await fireEvent.press(
    screen.getByRole("button", { name: "Pay $10 a month" }),
  );
  expect(mockOpenStripe).toHaveBeenCalledWith("/checkout", {
    plan: "month",
    terms: TERMS_VERSION,
  });
});
