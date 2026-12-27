const SPACE = String.raw`(?:\\[,:;! ]|\\q?quad(?![a-zA-Z])|~|\s)`;
const NOTHING = String.raw`(?:${SPACE}|\\?_|\?|\{\}|\\(?:hspace\*?|phantom)\{[^{}]*\}|\\(?:text|mbox)\{[\s_?]*\})*`;

/** All the ways in which a model writes a blank, with the space around it. */
const BLANK = new RegExp(
  `${SPACE}*(?:${[
    String.raw`\\(?:underline|boxed|fbox)\s*\{${NOTHING}\}`,
    String.raw`\\(?:text|mbox)\{\s*(?:\\?_)+\s*\}`,
    String.raw`\\(?:square|Box)(?![a-zA-Z])`,
    String.raw`\\rule\{[^{}]*\}\{[^{}]*\}`,
    String.raw`(?:\\?_){2,}|\\_|[□▢⬜]`,
  ].join("|")})${SPACE}*`,
  "g",
);
const MATH = /((?<!\\)\$(?:\\.|[^$\\])+\$)/;

/**
 * Writes every blank in the same way, so that all are drawn as an empty box.
 * A < between words becomes math too, because MathText takes it for HTML.
 */
export const withBoxes = (text: string) =>
  text
    .split(MATH)
    .map((part, i) =>
      i % 2
        ? part.replace(BLANK, String.raw` \square `)
        : part
            .replace(/(?:\\?_){2,}|[□▢⬜]/g, String.raw`$$\square$$`)
            .replace(/[<>]/g, "$$$&$$"),
    )
    .join("");
