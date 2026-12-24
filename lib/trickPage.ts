/**
 * An explanation, made of blocks. It is stored in trick_pages.page.
 * All text can hold maths in the notation of `lib/math.ts`.
 */
export interface TrickPage {
  /** The whole trick in one line. */
  idea: string;
  /** More than one when the trick has kinds that work differently. */
  sections: TrickSection[];
}

export interface TrickSection {
  /** The name on the tab, when there are more sections. */
  label?: string;
  /** The problem that this section works out. */
  problem?: string;

  // At most one of these shows the trick at a glance.
  /** The parts of the answer, each with where it comes from. */
  pieces?: [digits: string, from: string][];
  /** Takes turns between a number and what is done to it. */
  chain?: string[];
  /** Digits that turn into other digits, group by group. */
  groups?: [from: string, to: string][];
  /** A drawing from `components/screens/trick/pictures.tsx`. */
  picture?: string;

  /** A table to learn, from `components/screens/trick/charts.tsx`. */
  chart?: string;
  /** The answer is written from its last digit to its first. */
  rightToLeft?: boolean;
  useWhen?: string[];
  steps?: TrickStep[];
  answer?: string;
  table?: { title: string; rows: [when: string, value: string][] };
  rule?: string;
  tip?: string;
  examples?: { problem: string; lines: string[]; answer: string }[];
  why?: string;
}

export interface TrickStep {
  do: string;
  math?: string[];
  /** The answer so far: "_" is a digit still to come, "[7]" was just written. */
  soFar?: string;
}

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
