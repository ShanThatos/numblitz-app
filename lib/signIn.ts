import { Href } from "expo-router";

/** The sign-in page, which leads back to the page `to`. */
export const signInFor = (to: string) =>
  ({ pathname: "/sign-in", params: { to } }) as const satisfies Href;

/**
 * The page to go back to, from the address. Anyone can write a link, so it must be a page of ours:
 * browsers also read "//" and "/\" as another website.
 */
export const pageAfterSignIn = (to?: string | string[]) =>
  typeof to === "string" &&
  /^\/(?![/\\])[^\\\s]*$/.test(to) &&
  !/^\/sign-in\b/.test(to)
    ? (to as Href)
    : undefined;
