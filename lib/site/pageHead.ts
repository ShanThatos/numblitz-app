import { toPlainText } from "~/lib/math";
import { trickPath } from "~/lib/trickPage";

import type { Trick } from "~/api/tricks";

export interface PageHead {
  title: string;
  description: string;
  path: string;
  isListed: boolean;
}

const HOME: PageHead = {
  title: "Learn: Competition Math, Number Sense & Mental Math | NumBlitz",
  description:
    "Competition math for grades 3 to 8: mental math tricks, concepts and problem solving, explained step by step. Every explanation is free.",
  path: "/",
  isListed: true,
};

const PAGES: Partial<Record<string, Omit<PageHead, "path">>> = {
  "/search": {
    title: "Search: Find How to Solve a Math Problem | NumBlitz",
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
    title: "Compete: Virtual Math Competitions for Grades 3 to 8 | NumBlitz",
    description:
      "A virtual competition every week, in number sense and general math, for elementary and middle school. For NumBlitz members. See the next dates.",
    isListed: true,
  },
  "/tutor": {
    title: "Tutor: AI Help with Competition Math, Grades 3 to 8 | NumBlitz",
    description:
      "Type a competition math problem or add a photo. The AI tutor guides students to the answer with small questions and drawings, and explains the ideas.",
    isListed: true,
  },
  "/membership": {
    title: "Membership | NumBlitz",
    description:
      "An AI math tutor, weekly competitions, practice tests, and new tests and quizzes to print. $10 a month for one student. Cancel anytime.",
    isListed: false,
  },
  "/terms": {
    title: "Terms | NumBlitz",
    description: "The terms of the NumBlitz membership.",
    isListed: false,
  },
  "/tests": {
    title: "Tests | NumBlitz",
    description:
      "Practice tests, custom quizzes and weekly competitions, and tests to print.",
    isListed: false,
  },
  "/progress": {
    title: "Progress | NumBlitz",
    description: "The topics you have done, and what to practice next.",
    isListed: false,
  },
  "/profile": {
    title: "Account | NumBlitz",
    description: "Sign in, or change the settings of your account.",
    isListed: false,
  },
  "/teachers": {
    title: "Print Tests and Quizzes: Number Sense & General Math | NumBlitz",
    description:
      "Competition math to print: number sense and general math tests with an answer key and solutions, and custom quizzes on the topics you pick. Free samples.",
    isListed: true,
  },
  "/number-sense-practice-test": {
    title: "Number Sense Practice Test: Free PDF with Answer Key | NumBlitz",
    description:
      "Print a free number sense test for elementary or middle school: 80 questions in 10 minutes, with an answer key and step-by-step solutions.",
    isListed: true,
  },
  "/general-math-practice-test": {
    title: "General Math Practice Test: Free PDF with Answer Key | NumBlitz",
    description:
      "Print a free competition math test for elementary or middle school: 50 multiple choice questions in 40 minutes, with an answer key and solutions.",
    isListed: true,
  },
};

const INNER_PAGES: Partial<Record<string, string>> = {
  "/sign-in": "Sign In",
  "/tournament/join": "Compete",
  "/tournament/permission": "Parent’s Permission",
  "/tournament/mail-stop": "Email Settings",
  "/tournament/test": "Competition Test",
  "/tournament/practice": "Number Sense Practice Test",
  "/tournament/math-practice": "General Math Practice Test",
  "/tournament/past": "Past Practice Tests",
  "/tournament/results": "Test Results",
  "/tournament/review": "Your Test",
  "/parent": "Parent Page",
  "/parent/ask": "Parent’s Permission",
  "/parent/allow": "Parent’s Permission",
  "/profile/account": "Account",
  "/profile/student": "Student",
  "/profile/parent": "Parent’s Email",
  "/profile/history": "Quizzes",
  "/profile/delete": "Delete Account",
  "/custom-quiz": "Custom Quiz",
  "/custom-quiz/all": "Your Custom Quizzes",
  "/custom-quiz/new": "New Custom Quiz",
  "/custom-quiz/take": "Take a Custom Quiz",
  "/custom-quiz/results": "Quiz Results",
  "/membership/give": "Give a Free Membership",
  "/tutor/permission": "Parent’s Permission",
  "/tutor/clear": "Clear Tutor Data",
};

const innerPageName = (path: string) =>
  path.startsWith("/profile/history/quiz/")
    ? "Quiz Results"
    : (INNER_PAGES[path] ?? "Page Not Found");

export const LISTED_PATHS = [
  HOME.path,
  ...Object.keys(PAGES).filter((path) => PAGES[path]?.isListed),
];

export const siteUrl = (path: string) =>
  `${process.env.EXPO_PUBLIC_BASE_URL ?? ""}${path}`;

const TRICK = /^\/practice\/[^/]+\/([\w-]+)(\/quiz)?$/;

export const trickNameIn = (pathname: string) => TRICK.exec(pathname)?.[1];

export const pageHead = (pathname: string, trick?: Trick | null): PageHead => {
  const path = pathname.replace(/(.)\/$/, "$1");
  const match = TRICK.exec(path);
  if (match) {
    const isListed = !match[2] && trick !== null;
    if (!trick) {
      const title = trick === null ? "Page Not Found | NumBlitz" : HOME.title;
      return { ...HOME, title, path, isListed };
    }
    const { title, lesson, inside, searched } = trick;
    const kind = match[2]
      ? "Quiz"
      : (searched ?? (inside ? "Explained Step by Step" : "Mental Math Trick"));
    return {
      title: `${title}: ${kind} | NumBlitz`,
      description: `${toPlainText(lesson.idea)} Learn it step by step with worked examples, then practice with unlimited problems.`,
      path: trickPath(trick),
      isListed,
    };
  }
  if (path === "/" || /^\/practice(\/[^/]+)?$/.test(path)) return HOME;
  const page = PAGES[path];
  if (page) return { ...page, path };
  return {
    ...(path.startsWith("/tournament/") && PAGES["/tournament"]
      ? PAGES["/tournament"]
      : HOME),
    title: `${innerPageName(path)} | NumBlitz`,
    path,
    isListed: false,
  };
};
