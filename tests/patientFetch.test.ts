import { patientFetch } from "~/lib/patientFetch";

const answer = (status: number) => ({ status }) as Response;
const wait = jest.fn(() => Promise.resolve());
const load = (path: string) =>
  patientFetch(`https://api.example.com${path}`, {}, wait);

afterEach(() => {
  jest.restoreAllMocks();
  wait.mockClear();
});

test.each(["/auth/v1/verify", "/auth/v1/token?grant_type=refresh_token"])(
  "waits for its turn when too many sign in at once: %s",
  async (path) => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(answer(429))
      .mockResolvedValueOnce(answer(429))
      .mockResolvedValueOnce(answer(200));
    await expect(load(path)).resolves.toEqual({ status: 200 });
    expect(wait).toHaveBeenCalledTimes(2);
  },
);

test.each([
  ["/auth/v1/verify", 403],
  ["/auth/v1/otp", 429],
  ["/rest/v1/scores", 429],
])("does not repeat other answers: %s %d", async (path, status) => {
  jest.spyOn(global, "fetch").mockResolvedValue(answer(status));
  await expect(load(path)).resolves.toEqual({ status });
  expect(wait).not.toHaveBeenCalled();
});

test("gives up after ten minutes", async () => {
  jest.spyOn(global, "fetch").mockResolvedValue(answer(429));
  jest.spyOn(Date, "now").mockReturnValueOnce(0).mockReturnValue(601_000);
  await expect(load("/auth/v1/verify")).resolves.toEqual({ status: 429 });
  expect(wait).not.toHaveBeenCalled();
});
