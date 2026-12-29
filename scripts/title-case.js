/**
 * Titles, headings, names and buttons on NumBlitz have capitals like this: "Solve for x with Two
 * Equations". Sentences don't. Capitals that are there stay, and so does math between dollar signs.
 */
const SMALL = new Set(
  "a an and as at but by for from in into nor of on or per than the to vs with".split(
    " ",
  ),
);

const capital = (word) =>
  word.replace(
    /^([^\p{L}\p{N}]*)([a-z])/u,
    (_, before, letter) => before + letter.toUpperCase(),
  );

const titleCase = (text) => {
  // Math counts as one word, spaces and all.
  const words = text.match(/(?:\$[^$]*\$|\S)+|\s+/g) ?? [];
  const last = words.findLastIndex((word) => word.trim());
  return words
    .map((word, i) => {
      if (/\$|^[ap]\.m\./.test(word) || !word.trim()) return word;
      if (/^i(Phone|Pad)/.test(word)) return word;
      const bare = word.replace(/[^\p{L}\p{N}]/gu, "");
      // The names of numbers, such as x, but never the word "a".
      if (/^[b-z]$/.test(bare)) return word;
      const isFirst = i === 0 || /[:?!]$/.test(words[i - 2] ?? "");
      const isLast = i === last || word.endsWith(",");
      if (SMALL.has(bare) && !isFirst && !isLast) return word;
      return word
        .split("-")
        .map((part, j) =>
          /^[b-z]$/.test(part) || (j && SMALL.has(part)) ? part : capital(part),
        )
        .join("-");
    })
    .join("");
};

module.exports = { titleCase };
