// SVG shapes have an x and a y. Only the ones that every React Native view has are deprecated.
/* eslint-disable @typescript-eslint/no-deprecated */
import { Fragment } from "react";
import { LessonPattern, PatternPart } from "~/lib/trickPage";
import { Path, Rect } from "react-native-svg";
import { DEEP, INK, Label, Picture, WHITE } from "./drawing";

const SIZE = 28;
const FRACTION_SIZE = 23;
const LABEL_SIZE = 17;
/** From the numbers to the line that joins some of them. */
const STEM = 16;
/** For a label and the space around it. */
const LABEL_ROOM = 25;
/** Of half a fraction. */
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

/** Puts the numbers in a row whose middle is at a height of 0. */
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
      // A fraction in one box is closer together than one with a box for each half.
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

/**
 * How to recognize a problem that a trick works on: the problem, with lines between the digits or
 * numbers that belong together. Those with a line above them are dark.
 */
export const Pattern = ({ pattern }: { pattern: LessonPattern }) => {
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
  return (
    <Picture
      width={Math.ceil(right - left + 4)}
      height={Math.ceil(bottom - top)}
      label={[
        words.join(" "),
        ...marks.map(({ members, label }) => {
          const texts = members.map(({ text }, i) => {
            const next = parts[parts.indexOf(members[i]) + 1];
            const after = parts[parts.indexOf(members[i]) + 2];
            return text || `${next.text}/${after.text}`;
          });
          return `${texts.join(" and ")}: ${label}`;
        }),
      ].join(". ")}
    >
      {parts.map((part, i) => {
        const { x, y, width: w, height: h, size, text, on } = part;
        // The numbers of a fraction in one box have the color for that box.
        const box = on
          ? part
          : parts.find(
              (one) => !one.text && one.x === x && one.width === w && one.on,
            );
        return (
          <Fragment key={i}>
            {on && (
              <Rect
                x={at(x)}
                y={down(y - h / 2)}
                width={w}
                height={h}
                rx={12}
                fill={isDark(part) ? DEEP : WHITE}
              />
            )}
            {!!text && (
              <Label
                x={at(x + w / 2)}
                y={down(y + size * 0.36)}
                size={size}
                color={box && isDark(box) ? "#fff" : INK}
              >
                {text}
              </Label>
            )}
          </Fragment>
        );
      })}
      {bars.map((bar) => {
        const box = parts.find((one) => !one.text && one.x === bar.x - 6);
        return (
          <Rect
            key={bar.x}
            x={at(bar.x)}
            y={down(-1.5)}
            width={bar.width}
            height={3}
            rx={1.5}
            fill={box && isDark(box) ? "#fff" : INK}
          />
        );
      })}
      {marks.map((mark) => {
        const { name, centers, ends, line, isBelow, isAlone } = mark;
        const last = centers.length - 1;
        const [x, y] = [at(centers[last]), down(ends[last])];
        const back = y + (isBelow ? 7 : -7);
        const stems = centers.map((center, i) =>
          [
            `M${at(center).toFixed(1)} ${down(ends[i]).toFixed(1)}`,
            `V${down(line).toFixed(1)}`,
          ].join(""),
        );
        return (
          <Fragment key={name}>
            {!isAlone && (
              <Path
                d={[
                  ...stems,
                  `M${at(centers[0]).toFixed(1)} ${down(line).toFixed(1)}`,
                  `H${x.toFixed(1)}`,
                  ...(mark.hasArrow
                    ? [
                        `M${(x - 7).toFixed(1)} ${back.toFixed(1)}`,
                        `L${x.toFixed(1)} ${y.toFixed(1)}`,
                        `L${(x + 7).toFixed(1)} ${back.toFixed(1)}`,
                      ]
                    : []),
                ].join("")}
                fill="none"
                stroke={INK}
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <Label
              x={at(mark.middle)}
              y={down(line + (isBelow ? 20 : -8))}
              size={LABEL_SIZE}
            >
              {mark.label}
            </Label>
          </Fragment>
        );
      })}
    </Picture>
  );
};
