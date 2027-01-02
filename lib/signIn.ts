import { Href } from "expo-router";

export const signInFor = (to: string) =>
  ({ pathname: "/sign-in", params: { to } }) as const satisfies Href;

/**
 * Anyone can write a link, so it must be a page of ours: browsers also read
 * "//" and "/\" as another website.
 */
export const pageAfterSignIn = (to?: string | string[]) =>
  typeof to === "string" &&
  /^\/(?![/\\])[^\\\s]*$/.test(to) &&
  !/^\/sign-in\b/.test(to)
    ? (to as Href)
    : undefined;
