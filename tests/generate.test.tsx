import { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { useGenerateModelProblems } from "~/api/mathgen/generate";
import { makeProblem } from "./problems";

const mockRpc = jest.fn();
const mockSession = jest.fn();
const mockProfile = jest.fn();
jest.mock("~/lib/clients", () => ({
  supabase: {
    rpc: (name: string) => mockRpc(name) as unknown,
    auth: { getSession: () => mockSession() as unknown },
    from: () => ({
      select: () => ({
        eq: () => ({
          single: () => ({ throwOnError: () => mockProfile() as unknown }),
        }),
      }),
    }),
  },
}));

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: 0 } },
});
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

// Lets the first lookup of the server address finish.
const renderGenerate = async () => {
  const { result } = await renderHook(() => useGenerateModelProblems(), {
    wrapper,
  });
  await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
  return result;
};

const mockServerUrl = (data: string | null) => {
  mockRpc.mockReturnValue({
    throwOnError: () => Promise.resolve({ data }),
  });
};

beforeEach(() => {
  client.clear();
  mockSession.mockResolvedValue({ data: { session: null } });
  jest.spyOn(console, "log").mockReturnValue(undefined);
});
afterEach(() => jest.restoreAllMocks());

test.each(["https://api.example.com/v1", "https://api.example.com/v1/"])(
  "asks the server at %s for problems",
  async (serverUrl) => {
    mockServerUrl(serverUrl);
    const problems = [makeProblem()];
    const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({
      json: () => Promise.resolve({ problems }),
    } as never);
    const result = await renderGenerate();

    await expect(result.current("mult_11", 20)).resolves.toEqual({ problems });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/v1/generate/model/mult_11?amount=20&figures=1&level=middle",
      { method: "GET" },
    );
  },
);

test("fails clearly when the database has no server address", async () => {
  mockServerUrl(null);
  const result = await renderGenerate();
  await expect(result.current("mult_11", 20)).rejects.toThrow(
    "No API URL found",
  );
});

const askedLevel = async () => {
  mockServerUrl("https://api.example.com");
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue({
    json: () => Promise.resolve({ problems: [] }),
  } as never);
  const result = await renderGenerate();
  await result.current("mult_11", 20);
  return new URL(fetchMock.mock.lastCall?.[0] as string).searchParams.get(
    "level",
  );
};

test("asks for easier problems for elementary school", async () => {
  mockSession.mockResolvedValue({
    data: { session: { user: { id: "ann" }, access_token: "" } },
  });
  mockProfile.mockResolvedValue({ data: { grade: 4 } });
  expect(await askedLevel()).toBe("elementary");

  client.clear();
  client.setQueryDefaults(["level"], { gcTime: Infinity });
  client.setQueryData(["level"], { level: "middle", grade: 4 });
  expect(await askedLevel()).toBe("middle");
});

test("still asks for problems when the grade can't be read", async () => {
  jest.spyOn(console, "error").mockReturnValue(undefined);
  mockSession.mockResolvedValue({
    data: { session: { user: { id: "ann" }, access_token: "" } },
  });
  mockProfile.mockRejectedValue(new Error("no connection"));
  expect(await askedLevel()).toBe("middle");
});
