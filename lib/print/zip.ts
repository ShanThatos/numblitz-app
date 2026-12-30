import { gunzipSync, gzipSync, strFromU8, strToU8 } from "fflate";

/** The same as `zip.web.ts`, for the app, which has nothing of its own for it. */
export const zip = (text: string) =>
  // "true" is one letter for each byte, as `btoa` takes them.
  Promise.resolve(btoa(strFromU8(gzipSync(strToU8(text)), true)));

// eslint-disable-next-line @typescript-eslint/require-await -- a broken file must reject, not throw
export const unzip = async (zipped: string) =>
  strFromU8(gunzipSync(strToU8(atob(zipped), true)));
