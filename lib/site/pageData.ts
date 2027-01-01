import { TRICK, TRICK_FAMILY, TRICK_SUMMARY } from "~/lib/trickColumns";

import type { Trick, TrickFamily, TrickSummary } from "~/api/tricks";

/**
 * What the server reads for a page of the website. Only for the server: the
 * page and `lib/clients.ts` get it from `app/+html.tsx`. Each piece has the key
 * that the app's own query uses for it.
 */
export type PageData = [key: string[], value: unknown][];

const FRESH_MS = 60_000;
// Longer than that, and the page goes out without it. The app then loads it.
const LONGEST_MS = 3000;

// Values, never promises: a server on Cloudflare can't wait for the promise of
// another request.
const cache = new Map<string, { value: unknown; time: number }>();

const read = async (query: string) => {
  const known = cache.get(query);
  if (known && Date.now() - known.time < FRESH_MS) return known.value;
  try {
    const response = await fetch(
      `${process.env.EXPO_PUBLIC_SUPABASE_API_URL ?? ""}/rest/v1/${query}`,
      {
        headers: { apikey: process.env.EXPO_PUBLIC_SUPABASE_API_KEY ?? "" },
        signal: AbortSignal.timeout(LONGEST_MS),
      },
    );
    if (!response.ok) throw new Error(`HTTP ${response.status.toString()}`);
    const value: unknown = await response.json();
    // Anyone can ask for tricks that don't exist.
    if (cache.size > 500) cache.clear();
    cache.set(query, { value, time: Date.now() });
    return value;
  } catch (error) {
    // Old is better than nothing.
    console.error(`Could not read ${query}:`, error);
    return known?.value;
  }
};

const TRICKS = `tricks_view?select=${TRICK_SUMMARY}&order=order`;
const FAMILIES = `trick_families?select=${TRICK_FAMILY}&order=order`;
const trickQuery = (name: string) =>
  `tricks_view?select=${TRICK}&name=eq.${encodeURIComponent(name)}`;

export const loadTricks = async () =>
  (await read(TRICKS)) as TrickSummary[] | undefined;

/** Reads what a trick's page shows, or without a name, the home page. */
export const loadPageData = async (trick?: string) => {
  await Promise.all(
    (trick === undefined ? [TRICKS, FAMILIES] : [trickQuery(trick)]).map(read),
  );
};

/** What `loadTricks` read just before. */
export const knownTricks = () =>
  (cache.get(TRICKS)?.value as TrickSummary[] | undefined) ?? [];

/** What `loadPageData` read just before. Undefined if that failed. */
export const homeData = () => {
  const tricks = cache.get(TRICKS)?.value as TrickSummary[] | undefined;
  const families = cache.get(FAMILIES)?.value as TrickFamily[] | undefined;
  return tricks && families && { tricks, families };
};

/** The same for a trick's page. Null when there is no such trick. */
export const trickData = (name: string) => {
  const rows = cache.get(trickQuery(name))?.value as Trick[] | undefined;
  return rows && (rows.length ? rows[0] : null);
};
