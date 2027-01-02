import { Link, LinkProps, useRouter } from "expo-router";

/**
 * A link to one of the sections, from a page that covers them. It goes back to the sections that are
 * already there, because a plain link would put a second copy of them on top.
 */
export const SectionLink = (props: LinkProps) => {
  const router = useRouter();
  // Nothing is below a page that someone opened from a search engine. Then Back should lead to it.
  return <Link {...props} dismissTo={router.canDismiss()} />;
};
