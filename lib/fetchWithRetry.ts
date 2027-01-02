const WAITS = [500, 1500];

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
