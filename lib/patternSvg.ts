import { LessonPattern, PatternPart } from "./trickPage";

const INK = "var(--ink)";
const WHITE = "#fff";
const DEEP = "var(--deep)";
const TILE = "var(--tile)";

const tidy = (x: number) => Number(x.toFixed(2)).toString();
const join = (parts: (string | false | undefined)[]) =>
  parts.filter(Boolean).join("");

const SIZE = 28;
const FRACTION_SIZE = 23;
const LABEL_SIZE = 17;
const STEM = 16;
const LABEL_ROOM = 25;
const HALF = 40;
const BAR = 13;

interface Placed extends PatternPart {
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
}

const isSign = (text: string) => /^[^\d]+$/.test(text);
const widthOf = (text: string, size: number) => text.length * size * 0.62;

const placeNumbers = ({ numbers }: LessonPattern) => {
  const parts: Placed[] = [];
  const bars: { x: number; y: number; width: number; isOnDark: boolean }[] = [];
  let x = 0;
  for (const number of numbers) {
    if ("top" in number) {
      const { top, bottom, on } = number;
      const inner = Math.max(
        ...[top, bottom].map(({ text }) => widthOf(text, FRACTION_SIZE)),
      );
      const width = Math.max(on ? 46 : 42, inner + 18);
      const height = on ? 30 : HALF;
      const middle = on ? 18 : (HALF + BAR) / 2;
      if (on) parts.push({ text: "", on, x, y: 0, width, height: 80, size: 0 });
      for (const [part, y] of [
        [top, -middle],
        [bottom, middle],
      ] as const)
        parts.push({ ...part, x, y, width, height, size: FRACTION_SIZE });
      bars.push({ x: x + 6, y: 0, width: width - 12, isOnDark: false });
      x += width + 5;
    } else if (number.isRaised) {
      const width = widthOf(number.text, 18);
      parts.push({ ...number, x, y: -20, width, height: 18, size: 18 });
      x += width + 5;
    } else {
      const { text, on } = number;
      const space = isSign(text) ? 9 : 0;
      const width = on
        ? Math.max(46, widthOf(text, SIZE) + 18)
        : widthOf(text, SIZE);
      x += space;
      parts.push({ ...number, x, y: 0, width, height: 50, size: SIZE });
      x += width + 5 + space;
    }
  }
  return { parts, bars, width: x - 5 };
};

const rect = (
  x: number,
  y: number,
  width: number,
  height: number,
  rx: number,
  fill: string,
) =>
  `<rect x="${tidy(x)}" y="${tidy(y)}" width="${tidy(width)}" height="${tidy(height)}" rx="${tidy(rx)}" fill="${fill}"/>`;

const label = (
  x: number,
  y: number,
  size: number,
  fill: string,
  text: string,
) =>
  `<text x="${tidy(x)}" y="${tidy(y)}" font-size="${tidy(size)}" fill="${fill}">${text}</text>`;

/** How to recognize a problem, drawn for `SvgPicture` and for paper. */
export const patternSvg = (pattern: LessonPattern) => {
  const { parts, bars, width } = placeNumbers(pattern);
  const rowTop = Math.min(...parts.map(({ y, height }) => y - height / 2));
  const rowBottom = -rowTop;
  const marks = pattern.marks.map((mark) => {
    const members = parts.filter(({ on }) => on?.includes(mark.name));
    const centers = members.map((part) => part.x + part.width / 2);
    const middle = (Math.min(...centers) + Math.max(...centers)) / 2;
    const side = mark.isBelow ? 1 : -1;
    const isAlone = members.length === 1;
    const line =
      side * (rowBottom + (isAlone ? 0 : mark.hasArrow ? STEM + 6 : STEM));
    const ends = members.map(
      ({ y, height }) => y + side * (height / 2 + (mark.hasArrow ? 7 : 5)),
    );
    const reach = widthOf(mark.label, LABEL_SIZE) / 2;
    return { ...mark, members, centers, middle, line, ends, reach, isAlone };
  });
  const isDark = (part: PatternPart) =>
    marks.some(({ name, isBelow }) => !isBelow && part.on?.includes(name));
  const left = Math.min(0, ...marks.map(({ middle, reach }) => middle - reach));
  const right = Math.max(
    width,
    ...marks.map(({ middle, reach }) => middle + reach),
  );
  const top = Math.min(
    rowTop - 2,
    ...marks.map(({ line }) => line - LABEL_ROOM),
  );
  const bottom = Math.max(
    rowBottom + 2,
    ...marks.map(({ line }) => line + LABEL_ROOM),
  );
  const at = (x: number) => x - left + 2;
  const down = (y: number) => y - top;
  const words = pattern.numbers.map((number) =>
    "top" in number
      ? `${number.top.text}/${number.bottom.text}`
      : number.isRaised
        ? `^${number.text}`
        : number.text,
  );
  const boxes = parts.flatMap((part) => {
    const { x, y, width: w, height: h, size, text, on } = part;
    const box = on
      ? part
      : parts.find(
          (one) => !one.text && one.x === x && one.width === w && one.on,
        );
    return [
      on && rect(at(x), down(y - h / 2), w, h, 12, isDark(part) ? DEEP : TILE),
      text &&
        label(
          at(x + w / 2),
          down(y + size * 0.36),
          size,
          box && isDark(box) ? WHITE : INK,
          text,
        ),
    ];
  });
  const lines = bars.map((bar) => {
    const box = parts.find((one) => !one.text && one.x === bar.x - 6);
    const fill = box && isDark(box) ? WHITE : INK;
    return rect(at(bar.x), down(-1.5), bar.width, 3, 1.5, fill);
  });
  const labels = marks.flatMap((mark) => {
    const { centers, ends, line, isBelow, isAlone, hasArrow } = mark;
    const last = centers.length - 1;
    const [x, y] = [at(centers[last]), down(ends[last])];
    const back = y + (isBelow ? 7 : -7);
    const path = [
      ...centers.map(
        (center, i) =>
          `M${tidy(at(center))} ${tidy(down(ends[i]))}V${tidy(down(line))}`,
      ),
      `M${tidy(at(centers[0]))} ${tidy(down(line))}H${tidy(x)}`,
      hasArrow &&
        `M${tidy(x - 7)} ${tidy(back)}L${tidy(x)} ${tidy(y)}L${tidy(x + 7)} ${tidy(back)}`,
    ];
    return [
      !isAlone &&
        `<path d="${join(path)}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
      label(
        at(mark.middle),
        down(line + (isBelow ? 20 : -8)),
        LABEL_SIZE,
        INK,
        mark.label,
      ),
    ];
  });
  const about = [
    words.join(" "),
    ...marks.map(({ members, label: name }) => {
      const texts = members.map(({ text }, i) => {
        const next = parts[parts.indexOf(members[i]) + 1];
        const after = parts[parts.indexOf(members[i]) + 2];
        return text || `${next.text}/${after.text}`;
      });
      return `${texts.join(" and ")}: ${name}`;
    }),
  ].join(". ");
  const size = [Math.ceil(right - left + 4), Math.ceil(bottom - top)];
  return `<svg viewBox="0 0 ${size.join(" ")}" aria-label="${about}">${join([...boxes, ...lines, ...labels])}</svg>`;
};
