import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import ModelQuizScreen from "~/app/(tabs)/practice/[category]/[model]/quiz";
import { makeProblem } from "./problems";

const mockParams = { category: "multiplying", model: "mult_11" };
const mockNavigation = { getParent: () => undefined };
jest.mock("expo-router", () => ({
  useFocusEffect: (effect: React.EffectCallback) => {
    jest
      .requireActual<typeof import("react")>("react")
      .useEffect(effect, [effect]);
  },
  useLocalSearchParams: () => ({ ...mockParams }),
  useNavigation: () => mockNavigation,
}));
jest.mock("expo-haptics");
jest.mock("~/api/models", () => ({
  useModel: () => ({
    status: "success",
    data: { data: { id: 7, display_name: "Multiplying by 11" } },
  }),
}));
jest.mock("~/components/contexts/session", () => ({ useUser: jest.fn() }));
jest.mock("~/components/views/katex", () => {
  const { Text } =
    jest.requireActual<typeof import("react-native")>("react-native");
  return {
    KatexWebView: ({ source }: { source: string }) => <Text>{source}</Text>,
  };
});
const mockRpc = jest.fn();
jest.mock("~/lib/clients", () => ({
  supabase: { rpc: (name: string) => mockRpc(name) as unknown },
}));

const client = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: 0 } },
});
const wait = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));
const app = () => (
  <QueryClientProvider client={client}>
    <ModelQuizScreen />
  </QueryClientProvider>
);

/** Each request for problems waits here until the test answers it. */
let requests: { url: string; answer: (question: string) => void }[] = [];

beforeEach(() => {
  client.clear();
  requests = [];
  mockParams.model = "mult_11";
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
            resolve({ json: () => Promise.resolve({ problems }) } as never);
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
  await fireEvent.press(screen.getByText("Start"));
  screen.getByText("first");

  await act(() => {
    client.setQueryData(["mathgen-api-url"], {
      data: "https://two.example.com",
    });
  });
  await wait();
  expect(requests).toHaveLength(1);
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
  await fireEvent.press(screen.getByText("Start"));
  requests[0].answer("older");
  await wait();
  screen.getByText("newer");
});
