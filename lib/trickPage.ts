import * as z from "zod/mini";
import { layoutTex } from "./latex/layout";
import { parseTex } from "./latex/parse";
import { mathWidth } from "./math";
import { MovingPicture } from "./moving";

/** The address of a trick's page. */
export const trickPath = (trick: { category_name: string; name: string }) =>
  `/practice/${trick.category_name}/${trick.name}` as const;

/** The Learn page with a topic's drawer open. */
export const drawerPath = (trick: {
  family: string;
  drawer: { tab: string };
}) => `/?tab=${trick.drawer.tab}&drawer=${trick.family}` as const;

/** A topic's page, opened at one of its tabs, by its id or counted from 1. */
export const trickPartPath = (
  trick: { category_name: string; name: string },
  part: number | string,
) => `${trickPath(trick)}?part=${part.toString()}` as const;

export const skillPath = ({
  section,
  ...trick
}: {
  category_name: string;
  name: string;
  section?: string | null;
}) => (section ? trickPartPath(trick, section) : trickPath(trick));

export const findPart = (sections: LessonSection[], part = "1") => {
  const at = sections.findIndex(({ id }) => id === part);
  return at < 0 ? Number(part) - 1 : at;
};

/**
 * An explanation, made of blocks. It is stored in trick_pages.lesson, so a new
 * trick made of these blocks needs no release. All text can hold LaTeX between
 * dollar signs and **bold** words. `scripts/lessons.js` writes it from a
 * shorter form and checks the arithmetic.
 */
export interface Lesson {
  /** What the trick is for, in one or two sentences. */
  idea: string;
  /** More than one when the trick has kinds that work differently. */
  sections: LessonSection[];
  /** What the page has, for the list of concepts. */
  inside?: string;
  /** Other words that the search finds it by. */
  find?: string[];
}

/** A digit, number or sign. `on` has the names of the marks that it belongs to. */
export interface PatternPart {
  text: string;
  on?: string;
}

/** A problem, with marks on what makes its trick work. */
export interface LessonPattern {
  numbers: (
    | (PatternPart & { isRaised?: boolean })
    | { top: PatternPart; bottom: PatternPart; on?: string }
  )[];
  marks: {
    name: string;
    label: string;
    isBelow?: boolean;
    hasArrow?: boolean;
  }[];
}

export interface LessonSection extends WorkedProblem {
  /** Never changes, because links from other topics use it. */
  id?: string;
  /** Its full name, which makes sense without the topic's title. */
  name?: string;
  /** The name on the tab, when there are more sections. */
  label?: string;
  /** Other words that the search finds this tab by. */
  find?: string[];

  // The trick at a glance.
  /** How to recognize the problem, where that is the hard part. Above the formula. */
  pattern?: LessonPattern;
  /** Each on a line of its own. */
  formula?: string[];
  /** The parts of the answer, from left to right. */
  parts?: [name: string, math: string][];
  /** What the letters in the formula stand for. */
  letters?: string[];
  /** Digits that turn into other digits, group by group. */
  groups?: [from: string, to: string][];
  /** A drawing from `components/screens/trick/pictures.tsx`. */
  picture?: string;
  /**
   * A drawing. Its colors are names from `lib/colors.ts`, such as
   * `var(--deep)`, and its `aria-label` says what can be seen.
   */
  svg?: string;
  caption?: string;
  /** The answer is written from its last digit to its first. */
  rightToLeft?: boolean;

  /** Teaches the idea behind the steps, above them. */
  learn?: LessonIdea[];

  /** A table to learn, from `components/screens/trick/charts.tsx`. */
  chart?: string;
  /** Tables to memorize, above the steps. */
  charts?: LessonChart[];
  /** Lets people cover a column of the charts, to test themselves. */
  canCover?: boolean;
  /** Shows why it works, in place of `why`. Paper and older apps have `why`. */
  moving?: MovingPicture;
  useWhen?: string[];
  table?: { title: string; rows: [when: string, value: string][] };
  tip?: string;
  /** Each on a line of its own. */
  why?: string[];
  /** Each shows a different situation, with the same steps. */
  examples?: (WorkedProblem & { when: string })[];
}

/**
 * Rows of two cells become cards, with the first cell above the second. Longer
 * rows are lines of a table.
 */
export interface LessonChart {
  title?: string;
  /** What is in each column. Needed for covering them. */
  head?: string[];
  /** Without it, the first column is strong and the others are plain. */
  looks?: ("strong" | "plain" | "soft")[];
  rows: string[][];
  /** Only its title shows until someone opens it. */
  isFolded?: boolean;
}

/** A piece of an idea: a few sentences, and what shows it. */
export interface LessonIdea {
  title: string;
  text: string[];
  /** A rectangle cut into pieces, whose sides are multiplied. */
  box?: { top: string[]; left: string[]; cells: string[][] };
  /** Shown in place of `box`. Paper and older apps have the box. */
  moving?: MovingPicture;
  /** Drawn large, each on a line of its own. */
  math?: string[];
  /** What the box or the math shows. */
  after?: string[];
}

export interface WorkedProblem {
  problem: string;
  /** What is known before the first step. */
  given?: string;
  steps: LessonStep[];
  answer: string;
}

const Place = z.number();
const PlainStep = z.object({
  /** In words. Examples leave it out: their steps are the same. */
  do: z.optional(z.string()),
  math: z.array(z.string()),
  /** The answer so far: "_" is a digit still to come, "[7]" was just written. */
  soFar: z.optional(z.string()),
  /** Pairs of digits in the problem that are multiplied, counted from 0. */
  arcs: z.optional(z.array(z.tuple([Place, Place]))),
  /** The same for parts with more than one digit. Apps before 2027 don't show them. */
  pairs: z.optional(z.array(z.tuple([z.array(Place), z.array(Place)]))),
});
const Borrowed = z.object({
  name: z.string(),
  problem: z.string(),
  steps: z.array(PlainStep),
  topic: z.object({
    name: z.string(),
    category_name: z.string(),
    section: z.optional(z.string()),
  }),
});
export type Borrowed = z.infer<typeof Borrowed>;
export const LessonStep = z.extend(PlainStep, {
  /** How another topic works out the math of this step, one level deep. */
  how: z.optional(Borrowed),
});
export type LessonStep = z.infer<typeof LessonStep>;

/** What the arcs of a step join. */
export const pairsOf = ({ arcs, pairs }: LessonStep) =>
  pairs ?? arcs?.map(([from, to]): [number[], number[]] => [[from], [to]]);

/** One way to work out a problem. */
export const Solution = z.object({
  /** The title of its trick, or what else it is. Without it, no trick was used. */
  name: z.optional(z.string()),
  steps: z.array(LessonStep),
});
export type Solution = z.infer<typeof Solution>;
/** For each problem. Null where only the answer helps. */
export const Solutions = z.array(z.nullable(z.array(Solution)));

export interface AnswerTile {
  /** Empty for a digit that is still to come. */
  text: string;
  isNew: boolean;
}

export const parseSoFar = (soFar: string): AnswerTile[] => {
  const tiles: AnswerTile[] = [];
  let isNew = false;
  for (const [part] of soFar.matchAll(/\{[^}]*\}|./g)) {
    if (part === "[") isNew = true;
    else if (part === "]") isNew = false;
    else if (part === "_") tiles.push({ text: "", isNew: false });
    else {
      // A fraction can be new in part, such as {9/[40]}.
      const text = part.replace(/[[\]]/g, "");
      tiles.push({ text, isNew: isNew || text !== part });
    }
  }
  return tiles;
};

/** A problem that is one formula, for drawing arcs between its digits. */
export const layoutProblem = (problem: string) => {
  const nodes = parseTex(problem.replaceAll("$", ""));
  return nodes && layoutTex(nodes, 400, Infinity)[0];
};

const NARROWEST = 2.5;
const LONG = 12;

/** How a chart with more than two columns looks: column by column. */
export const columnsOf = ({ looks, rows }: LessonChart) =>
  rows[0].map((_, i) => {
    const width = Math.max(...rows.map((row) => mathWidth(row[i])));
    return {
      look: looks?.[i] ?? (i ? "plain" : "strong"),
      share: Math.min(Math.max(width, NARROWEST), LONG + 2),
      isLong: width > LONG,
    };
  });
