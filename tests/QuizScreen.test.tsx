import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react-native";
import QuizRoute from "~/app/practice/[category]/[model]/quiz";
import { makeProblem } from "./problems";

let mockTimed = true;
const mockParams = { category: "multiplying", model: "mult_11" };
jest.mock("expo-router", () => ({
  useLocalSearchParams: () => ({ ...mockParams }),
  useNavigation: () => ({}),
  useRouter: () => ({}),
}));
jest.mock("expo-haptics");
jest.mock("~/api/tricks", () => ({
  useTrick: () => ({
    data: {
      id: 7,
      name: mockParams.model,
      title: "Times 11",
      typing: {},
      timed: mockTimed,
    },
  }),
}));
jest.mock("~/api/scores", () => ({ useBestScores: () => ({}) }));
jest.mock("~/api/nextTrick", () => ({}));
jest.mock("~/api/lock", () => ({ useIsLocked: () => () => false }));
jest.mock("~/components/contexts/session", () => ({ useSession: jest.fn() }));
const mockRpc = jest.fn();
jest.mock("~/lib/clients", () => ({
  supabase: {
    rpc: (name: string) => mockRpc(name) as unknown,
    auth: { getSession: () => Promise.resolve({ data: { session: null } }) },
  },
}));

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: 0 } },
});
const wait = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));
const app = () => (
  <QueryClientProvider client={client}>
    <QuizRoute />
  </QueryClientProvider>
);

let requests: { url: string; answer: (question: string) => void }[] = [];

beforeEach(() => {
  client.clear();
  requests = [];
  mockParams.model = "mult_11";
  mockTimed = true;
  mockRpc.mockReturnValue({
    throwOnError: () => Promise.resolve({ data: "https://one.example.com" }),
  });
  jest.spyOn(console, "log").mockReturnValue(undefined);
  jest.spyOn(global, "fetch").mockImplementation(
    (url) =>
      new Promise((resolve) => {
        requests.push({
          url: url as string,
          answer: (question) => {
            const problems = [makeProblem({ question })];
            resolve({
              ok: true,
              json: () => Promise.resolve({ problems }),
            } as never);
          },
        });
      }),
  );
});
afterEach(() => jest.restoreAllMocks());

test("asks for problems once, even if the server address changes", async () => {
  await render(app());
  await wait();
  expect(requests).toHaveLength(1);

  requests[0].answer("first");
  await wait();
  screen.getByText("first");

  await act(() => {
    client.setQueryData(["mathgen-api-url"], "https://two.example.com");
  });
  await wait();
  expect(requests).toHaveLength(1);
});

test.each([
  [true, "amount=20", 1],
  [false, "amount=10", 0],
])("with timed %s it asks for %s", async (timed, amount, clocks) => {
  mockTimed = timed;
  await render(app());
  await wait();
  expect(requests[0].url).toContain(amount);
  requests[0].answer("first");
  await wait();
  expect(screen.queryAllByRole("timer")).toHaveLength(clocks);
});

test("ignores a late answer to an older request", async () => {
  const { rerender } = await render(app());
  await wait();
  mockParams.model = "mult_12";
  await rerender(app());
  await wait();
  expect(requests.map(({ url }) => url)).toEqual([
    expect.stringContaining("mult_11"),
    expect.stringContaining("mult_12"),
  ]);

  requests[1].answer("newer");
  await wait();
  requests[0].answer("older");
  await wait();
  screen.getByText("newer");
});
