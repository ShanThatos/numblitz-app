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
  title: "NumBlitz | Competition Math, Number Sense & Mental Math",
  description:
    "Competition math for grades 3 to 8: mental math tricks, concepts and problem solving, explained step by step. Unlimited free practice, and weekly competitions.",
  path: "/",
  isListed: true,
};

const PAGES: Partial<Record<string, Omit<PageHead, "path">>> = {
  "/search": {
    title: "Find How to Solve a Math Problem | NumBlitz",
    description:
      "Type a problem, such as 32 × 25, or a topic, such as GCF, and see how to solve it step by step.",
    isListed: true,
  },
  "/privacy": {
    title: "Privacy Policy | NumBlitz",
    description:
      "What NumBlitz saves, why, for how long, and what parents can do. No ads, no tracking.",
    isListed: true,
  },
  "/support": {
    title: "Help | NumBlitz",
    description: "Get help with NumBlitz, or ask a question.",
    isListed: true,
  },
  "/tournament": {
    title: "Virtual Math Competitions for Grades 3 to 8 | NumBlitz",
    description:
      "A virtual competition every week, in number sense and general math, for elementary and middle school. See the next dates and sign up.",
    isListed: true,
  },
  "/tutor": {
    title: "AI Math Tutor for Competition Math, Grades 3 to 8 | NumBlitz",
    description:
      "Type a competition math problem or add a photo. The AI tutor guides students to the answer with small questions and drawings, and explains the ideas.",
    isListed: true,
  },
  // Unlisted until people can pay. For now it is for those who got a code.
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
    title: "Competition Math Tests | NumBlitz",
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
    title: "Printable Number Sense and General Math Tests | NumBlitz",
    description:
      "Competition math to print: number sense and general math tests with an answer key and solutions, and custom quizzes on the topics you pick. Free samples.",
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
    const { title, lesson, inside } = trick;
    return {
      title: `${title}: ${inside ? "Explained Step by Step" : "Mental Math Trick"} | NumBlitz`,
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
