/** Waits before the second and third try, in milliseconds. */
const WAITS = [500, 1500];

/**
 * Like fetch, but tries again after a brief failure: no answer, or an answer
 * saying that the server itself failed. Only for requests that change nothing.
 */
export const fetchWithRetry = async (
  url: string,
  options?: RequestInit,
  waits = WAITS,
): Promise<Response> => {
  for (let tries = 0; ; tries++) {
    try {
      const response = await fetch(url, options);
      if (response.status >= 500)
        throw new Error(`the server answered ${String(response.status)}`);
      return response;
    } catch (error) {
      if (tries >= waits.length) throw error;
      await new Promise((resolve) => setTimeout(resolve, waits[tries]));
    }
  }
};
