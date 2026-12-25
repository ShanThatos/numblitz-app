/** How long to wait for a turn. By then, 60 more have signed in. */
const LONGEST_MS = 10 * 60_000;

const waitABit = () =>
  // Not all at the same moment, because a whole class can be waiting.
  new Promise<void>((resolve) =>
    setTimeout(resolve, 3000 + Math.random() * 3000),
  );

/**
 * A fetch for Supabase. One internet connection can sign in 30 times at once,
 * and then once every 10 seconds, so that nobody can guess codes. A class in
 * one room shares a connection, so this waits for its turn instead of failing.
 * Without it, renewing a session would even sign the student out.
 */
export const patientFetch = async (
  input: RequestInfo | URL,
  options?: RequestInit,
  wait = waitABit,
): Promise<Response> => {
  const url = input instanceof Request ? input.url : input.toString();
  const isSignIn = /\/auth\/v1\/(verify|token)\b/.test(url);
  const end = Date.now() + LONGEST_MS;
  for (;;) {
    const response = await fetch(input, options);
    if (!isSignIn || response.status !== 429 || Date.now() > end)
      return response;
    await wait();
  }
};
