/**
 * Every color of NumBlitz, in light and in dark mode, or once where both are the same. Each is a class too,
 * such as `bg-page`. No large area is white in dark mode or black in light mode.
 */
export const COLORS = {
  page: ["#FFF5F6", "#1B1415"],
  card: ["#FFFFFF", "#2D2223"],
  fg: ["#121014", "#FFEFEB"],
  /** Quieter words. */
  soft: ["#5E4B47", "#D3B8B1"],
  line: ["#EDB9AD", "#5C4039"],
  pale: ["#FBDDD6", "#46302B"],
  tick: "#D8735A",
  brown: "#9C503E",

  /** The main button of a page, what is selected, and an answer. */
  strong: "#E49D8E",
  onstrong: "#121014",

  coral: "#E49D8E",
  /** These stand on coral: words, boxes, quieter boxes, the main button with white words,
      and quieter words in a box. */
  ink: "#121014",
  tile: ["#FFFFFF", "#F7CDC3"],
  key: ["#FBDDD6", "#F0B9AC"],
  deep: "#54261C",
  hint: "#5E4B47",

  good: ["#BBF7D0", "#1F5135"],
  bad: ["#FECACA", "#6B2424"],
  alert: ["#B91C1C", "#FCA5A5"],
  skip: ["#FDE9A9", "#5A4715"],

  /** The empty boxes and the written answers on a test's paper. */
  blank: ["#F1EBEA", "#5A4947"],
  pen: ["#1E40AF", "#AFC4FF"],
} as const;

export type Colors = Record<keyof typeof COLORS, string>;

const paletteOf = (mode: 0 | 1) =>
  Object.fromEntries(
    Object.entries(COLORS).map(([name, color]) => [
      name,
      typeof color === "string" ? color : color[mode],
    ]),
  ) as Colors;

export const LIGHT = paletteOf(0);
export const DARK = paletteOf(1);

/** On coral, which is the same in both modes. */
export const INK = COLORS.ink;
