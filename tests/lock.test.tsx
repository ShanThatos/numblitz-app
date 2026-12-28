import { renderHook } from "@testing-library/react-native";
import { useIsLocked } from "~/api/lock";
import { useMembership } from "~/api/membership";
import { useSession } from "~/components/contexts/session";
import { Platform } from "react-native";

jest.mock("~/components/contexts/session", () => ({ useSession: jest.fn() }));
jest.mock("~/api/membership", () => ({ useMembership: jest.fn() }));

const free = { for_members: false };
const forMembers = { for_members: true };
const later = "2027-06-01T00:00:00Z";

const isLocked = async (
  topic: typeof free,
  session: object | null,
  membership?: object,
) => {
  jest.mocked(useSession).mockReturnValue({ session, loading: false } as never);
  jest.mocked(useMembership).mockReturnValue({ data: membership } as never);
  const { result } = await renderHook(() => useIsLocked([topic]));
  return result.current(topic);
};

describe("on the website", () => {
  beforeEach(() => jest.replaceProperty(Platform, "OS", "web"));
  afterEach(() => jest.restoreAllMocks());

  test.each<[string, boolean, typeof free, object | null, object | undefined]>([
    ["a visitor", true, forMembers, null, undefined],
    ["a visitor on a free topic", false, free, null, undefined],
    ["an account", true, forMembers, {}, { free_until: null, payment: null }],
    ["someone we still ask about", false, forMembers, {}, undefined],
    ["free access", false, forMembers, {}, { free_until: later }],
    [
      "a paying member",
      false,
      forMembers,
      {},
      { payment: { paid_until: later } },
    ],
    [
      "a payment that ran out",
      true,
      forMembers,
      {},
      { payment: { paid_until: null } },
    ],
  ])("%s: %s", async (_who, expected, topic, session, membership) => {
    expect(await isLocked(topic, session, membership)).toBe(expected);
  });
});

test("iPhones have no lock", async () => {
  expect(await isLocked(forMembers, null)).toBe(false);
});
