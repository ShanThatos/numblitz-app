/** What a page and its tabs teach, as `topics` in the view `tricks_view` has it. */
export interface Topics {
  /** Other words for the whole page. */
  find: string[] | null;
  /** In the order of the page. Pages without tabs have one without a label. */
  tabs: {
    label: string | null;
    find: string[] | null;
    problem: string | null;
  }[];
}

export interface TopicMatch {
  name: string;
  /** Which tab teaches it, counted from 1, unless the whole page does. */
  part?: number;
}

const SMALL_WORDS = new Set(
  "a an and are do does find for how in is of on or the to what with you".split(
    " ",
  ),
);

/** Lowercase words, without a plural's "s". "Times" stays, because it isn't about time. */
const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .map((word) =>
      word.length > 3 && /[^s]s$/.test(word) && word !== "times"
        ? word.slice(0, -1)
        : word,
    );

/** What was typed, without words such as "how to" if there are others. */
const typedWords = (text: string) => {
  const words = wordsOf(text);
  const large = words.filter((word) => !SMALL_WORDS.has(word));
  return large.length ? large : words;
};

/** Whether one wrong letter makes the difference, or two in a long word. */
const isTypo = (typed: string, word: string) => {
  const allowed = typed.length >= 9 ? 2 : typed.length >= 5 ? 1 : 0;
  if (!allowed || !word.startsWith(typed[0])) return false;
  if (Math.abs(typed.length - word.length) > allowed) return false;
  let row = Array.from({ length: word.length + 1 }, (_, i) => i);
  for (let i = 1; i <= typed.length; i++) {
    const next = [i];
    for (let j = 1; j <= word.length; j++) {
      next.push(
        Math.min(
          next[j - 1] + 1,
          row[j] + 1,
          row[j - 1] + (typed[i - 1] === word[j - 1] ? 0 : 1),
        ),
      );
    }
    row = next;
  }
  return row[word.length] <= allowed;
};

/** While someone types, a word may be unfinished, but 12 never means 125. */
const isStart = (typed: string, word: string) =>
  word === typed || (!/^\d+$/.test(typed) && word.startsWith(typed));

/** Smaller is better, and undefined doesn't fit. */
const scoreOf = (typed: string[], words: string[]) => {
  const all = words.join(" ");
  const phrase = typed.join(" ");
  if (all === phrase) return 0;
  if (typed.every((word) => words.includes(word))) {
    return all.startsWith(phrase) ? 1 : 2;
  }
  if (typed.every((word) => words.some((other) => isStart(word, other)))) {
    return 3;
  }
  return typed.every((word) =>
    words.some((other) => isStart(word, other) || isTypo(word, other)),
  )
    ? 4
    : undefined;
};

interface Entry extends TopicMatch {
  words: string[];
}

/** Everything that the pages can be found by, page by page. */
export const topicEntries = (
  tricks: { name: string; title: string }[],
  topics: Record<string, Topics | undefined>,
): Entry[] =>
  tricks.flatMap(({ name, title }) => {
    const { find, tabs = [] } = topics[name] ?? {};
    return [
      ...[title, ...(find ?? [])].map((text) => ({
        name,
        words: wordsOf(text),
      })),
      ...tabs.flatMap(({ label, find }, i) =>
        [...(label ? [label] : []), ...(find ?? [])].map((text) => ({
          name,
          part: i + 1,
          words: wordsOf(text),
        })),
      ),
    ];
  });

/** The pages that teach what was typed, best first, each with its best tab. */
export const searchTopics = (entries: Entry[], text: string): TopicMatch[] => {
  const typed = typedWords(text);
  if (!typed.length) return [];
  const best = new Map<string, TopicMatch & { score: number }>();
  for (const { name, part, words } of entries) {
    const score = scoreOf(typed, words);
    if (score !== undefined && score < (best.get(name)?.score ?? Infinity)) {
      best.set(name, { name, part, score });
    }
  }
  // A page about it comes before one with a tab about it.
  const found = [...best.values()].sort(
    (a, b) => a.score - b.score || Number(!!a.part) - Number(!!b.part),
  );
  // Typing mistakes count only when nothing is spelled that way.
  const isExact = found.some(({ score }) => score < 4);
  return found
    .filter(({ score }) => !isExact || score < 4)
    .slice(0, 6)
    .map(({ name, part }) => ({ name, ...(part && { part }) }));
};
