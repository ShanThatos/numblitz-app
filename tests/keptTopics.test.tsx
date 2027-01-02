import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react-native";
import { queryClient } from "~/lib/queryClient";
import { QueryProvider } from "~/lib/QueryProvider";
import { Text } from "react-native";

jest.mock("expo-updates", () => ({ createdAt: new Date(0) }));

let answer: () => Promise<string>;
const Page = () => {
  const ask = () => answer();
  const topic = useQuery({ queryKey: ["trick", "a"], queryFn: ask });
  useQuery({ queryKey: ["profile", "someone"], queryFn: ask });
  return <Text>{topic.data ?? "nothing"}</Text>;
};
const open = () =>
  render(
    <QueryProvider>
      <Page />
    </QueryProvider>,
  );

beforeAll(() => {
  queryClient.setDefaultOptions({ queries: { retry: false } });
});
afterEach(() => {
  queryClient.clear();
});

test("a topic opens again without a connection, and only topics are kept", async () => {
  answer = () => Promise.resolve("Explanation");
  await open();
  await screen.findByText("Explanation");
  await waitFor(
    async () => {
      expect(await AsyncStorage.getItem("topics")).toContain("Explanation");
    },
    { timeout: 3000 },
  );
  expect(await AsyncStorage.getItem("topics")).not.toContain("profile");

  answer = () => Promise.reject(new Error("offline"));
  for (let opened = 0; opened < 2; opened++) {
    await screen.unmount();
    queryClient.clear();
    await open();
    await screen.findByText("Explanation");
    await queryClient
      .invalidateQueries({ queryKey: ["trick"] }, { throwOnError: true })
      .catch(() => undefined);
    await new Promise((done) => setTimeout(done, 1200));
  }
  expect(await AsyncStorage.getItem("topics")).toContain("Explanation");
});
