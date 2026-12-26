import { toPlainText } from "~/lib/math";
import { trickPath } from "~/lib/trickPage";

import type { Trick } from "~/api/tricks";

export interface PageHead {
  title: string;
  description: string;
  /** The one address of this page, for search engines. */
  path: string;
  /** Whether search engines may list it. */
  isListed: boolean;
}

const HOME: PageHead = {
  title: "NumBlitz | Number Sense Mental Math Tricks",
  description:
    "Learn mental math tricks for number sense competitions, step by step with worked examples. Then practice each one with unlimited problems and timed quizzes. Free.",
  path: "/",
  isListed: true,
};

const PAGES: Partial<Record<string, Omit<PageHead, "path">>> = {
  "/search": {
    title: "Find a Trick for Any Math Problem | NumBlitz",
    description:
      "Type a problem, such as 32 × 25 or 15% of 80, and see the mental math tricks that solve it fast.",
    isListed: true,
  },
  "/privacy": {
    title: "Privacy Policy | NumBlitz",
    description:
      "What NumBlitz saves, why, for how long, and what parents can do. No ads, no tracking.",
    isListed: true,
  },
  "/support": {
    title: "Support | NumBlitz",
    description: "Get help with NumBlitz, or ask a question.",
    isListed: true,
  },
  "/tournament": {
    title: "Virtual Number Sense & Math Competitions | NumBlitz",
    description:
      "Online number sense and general math competitions for elementary and middle school students: dates, grades and how to sign up.",
    isListed: true,
  },
  // Unlisted until the owner turns the paid membership on.
  "/membership": {
    title: "Membership | NumBlitz",
    description: "What members of NumBlitz get.",
    isListed: false,
  },
  "/terms": {
    title: "Terms | NumBlitz",
    description: "The terms of the NumBlitz membership.",
    isListed: false,
  },
  // Both are about whoever uses this device.
  "/tests": {
    title: "Number Sense & Math Tests | NumBlitz",
    description: "Timed practice tests, and tests to print.",
    isListed: false,
  },
  "/progress": {
    title: "Progress | NumBlitz",
    description: "The tricks you have done, and what to practice next.",
    isListed: false,
  },
  "/profile": {
    title: "Account | NumBlitz",
    description: "Sign in, or change the settings of your account.",
    isListed: false,
  },
  "/teachers": {
    title: "Printable Number Sense Tests with Answer Keys | NumBlitz",
    description:
      "Make number sense practice tests to print, for elementary and middle school: 80 new problems each, with an answer key and solutions. For teachers, math clubs and practice at home.",
    isListed: true,
  },
};

/** The addresses that search engines may list, apart from the tricks. */
export const LISTED_PATHS = [
  HOME.path,
  ...Object.keys(PAGES).filter((path) => PAGES[path]?.isListed),
];

export const siteUrl = (path: string) =>
  `${process.env.EXPO_PUBLIC_BASE_URL ?? ""}${path}`;

const TRICK = /^\/practice\/[^/]+\/([\w-]+)(\/quiz)?$/;

/** The name of the trick that a page is about. */
export const trickNameIn = (pathname: string) => TRICK.exec(pathname)?.[1];

/** `trick` is null when there is no such trick, and undefined until it is known. */
export const pageHead = (pathname: string, trick?: Trick | null): PageHead => {
  const path = pathname.replace(/(.)\/$/, "$1");
  const match = TRICK.exec(path);
  if (match) {
    const isListed = !match[2] && trick !== null;
    if (!trick) return { ...HOME, path, isListed };
    const { title, lesson } = trick;
    return {
      title: `${title}: Mental Math Trick | NumBlitz`,
      description: `${toPlainText(lesson.idea)} Learn it step by step with worked examples, then practice with unlimited problems.`,
      path: trickPath(trick),
      isListed,
    };
  }
  // The lists of categories were here. They lead to the home page now.
  if (path === "/" || /^\/practice(\/[^/]+)?$/.test(path)) return HOME;
  const page = PAGES[path];
  if (page) return { ...page, path };
  return {
    ...(path.startsWith("/tournament/") && PAGES["/tournament"]
      ? PAGES["/tournament"]
      : HOME),
    path,
    isListed: false,
  };
};
