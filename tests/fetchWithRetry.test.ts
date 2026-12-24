import { fetchWithRetry } from "~/lib/fetchWithRetry";

const answer = (status: number) => ({ status }) as Response;
const load = () => fetchWithRetry("https://api.example.com", {}, [0, 0]);

afterEach(() => jest.restoreAllMocks());

test("tries again when the server fails or does not answer", async () => {
  const fetchMock = jest
    .spyOn(global, "fetch")
    .mockResolvedValueOnce(answer(503))
    .mockRejectedValueOnce(new TypeError("Network request failed"))
    .mockResolvedValueOnce(answer(200));
  await expect(load()).resolves.toEqual({ status: 200 });
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test("does not repeat a request that the server refused", async () => {
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(answer(404));
  await expect(load()).resolves.toEqual({ status: 404 });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("gives up after three tries", async () => {
  const fetchMock = jest.spyOn(global, "fetch").mockResolvedValue(answer(500));
  await expect(load()).rejects.toThrow("the server answered 500");
  expect(fetchMock).toHaveBeenCalledTimes(3);
});
