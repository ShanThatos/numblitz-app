import { QueryClient } from "@tanstack/react-query";
import { queryClient } from "~/lib/queryClient";
import { NoAnswer, Refusal, request } from "~/lib/requests";

const answer = (status: number) => ({ status }) as Response;
const load = () => request("https://api.example.com");
const client = new QueryClient({
  defaultOptions: {
    queries: { ...queryClient.getDefaultOptions().queries, retryDelay: 0 },
    mutations: { ...queryClient.getDefaultOptions().mutations, retryDelay: 0 },
  },
});
const query = (queryFn: () => Promise<unknown>) =>
  client.query({ queryKey: ["something"], queryFn, gcTime: 0 });
const save = (mutationFn: () => Promise<unknown>) =>
  client.getMutationCache().build(client, { mutationFn }).execute(undefined);

afterEach(() => {
  client.clear();
  jest.restoreAllMocks();
});

test("loads again when the server fails or does not answer", async () => {
  const fetchMock = jest
    .spyOn(global, "fetch")
    .mockResolvedValueOnce(answer(503))
    .mockRejectedValueOnce(new TypeError("Network request failed"))
    .mockResolvedValueOnce(answer(200));
  await expect(query(load)).resolves.toEqual({ status: 200 });
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test.each([
  ["loading", query],
  ["saving", save],
])("%s gives up after three tries", async (_name, run) => {
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(answer(500));
  await expect(run(load)).rejects.toThrow("the server answered 500");
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test.each([
  ["loading", query],
  ["saving", save],
])("%s accepts a no from the server", async (_name, run) => {
  const refuse = jest.fn(() => Promise.reject(new Refusal("Closed", 403)));
  await expect(run(refuse)).rejects.toThrow("Closed");
  expect(refuse).toHaveBeenCalledTimes(1);
});

test("repeats only what is known to be safe to save twice", async () => {
  const unknown = jest.fn(() => Promise.reject(new Error("offline")));
  await expect(save(unknown)).rejects.toThrow("offline");
  expect(unknown).toHaveBeenCalledTimes(1);
  const safe = jest.fn(() => Promise.reject(new NoAnswer("offline")));
  await expect(save(safe)).rejects.toThrow("offline");
  expect(safe).toHaveBeenCalledTimes(3);
});
