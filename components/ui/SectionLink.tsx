import { Link, LinkProps, useRouter } from "expo-router";

/** A plain link would put a second copy of the sections on top. */
export const SectionLink = (props: LinkProps) => {
  const router = useRouter();
  // Nothing is below a page that someone opened from a search engine. Then Back should lead to it.
  return <Link {...props} dismissTo={router.canDismiss()} />;
};
