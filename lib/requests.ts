/** The server said no, so asking again gives the same answer. */
export class Refusal extends Error {
  constructor(
    message: string | undefined,
    readonly status: number,
  ) {
    super(message);
  }
}

/** Nobody knows whether the request arrived. */
export class NoAnswer extends Error {}

export const request = async (
  url: string,
  options?: RequestInit,
): Promise<Response> => {
  const response = await fetch(url, options).catch((cause: unknown) => {
    throw new NoAnswer("the server can't be reached", { cause });
  });
  if (response.status >= 500)
    throw new NoAnswer(`the server answered ${response.status.toString()}`);
  return response;
};

const TRIES = 3;

export const retryLoading = (failures: number, error: Error) =>
  failures < TRIES - 1 && !(error instanceof Refusal);

export const retrySaving = (failures: number, error: Error) =>
  failures < TRIES - 1 && error instanceof NoAnswer;

export const retryDelay = (failures: number) => 500 * 3 ** failures;
