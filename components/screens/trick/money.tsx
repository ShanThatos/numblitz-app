// SVG shapes have an x and a y. Only the ones that every React Native view has are deprecated.
/* eslint-disable @typescript-eslint/no-deprecated */
import { Fragment, ReactNode } from "react";
import { Rect } from "react-native-svg";
import { CORAL, DEEP, INK, Label, Picture, WHITE } from "./drawing";

const PALE = "#FBDDD6";

interface Share {
  width: number;
  amount: string;
  name: string;
  fill?: string;
}

/** A whole amount of money, cut into parts, with the name of each part below. */
const Shares = ({ shares }: { shares: Share[] }) =>
  shares.map(({ width, amount, name, fill = WHITE }, i) => {
    const x = shares.slice(0, i).reduce((sum, part) => sum + part.width, 10);
    return (
      <Fragment key={name}>
        <Rect
          x={x + 1.5}
          y={8}
          width={width - 3}
          height={46}
          rx={9}
          fill={fill}
        />
        <Label
          x={x + width / 2}
          y={38}
          size={18}
          color={fill === DEEP ? WHITE : INK}
        >
          {amount}
        </Label>
        <Label x={x + width / 2} y={76}>
          {name}
        </Label>
      </Fragment>
    );
  });

/** What 100 dollars at 50% are after 1, 2 and 3 years: simple interest, and what compound adds. */
const YEARS = [
  { simple: 50, extra: 0 },
  { simple: 100, extra: 25 },
  { simple: 150, extra: 87.5 },
];
const FLOOR = 158;
const TALL = 0.42;

const Growth = () =>
  YEARS.map(({ simple, extra }, i) => {
    const x = 14 + i * 58;
    const start = FLOOR - 100 * TALL;
    const middle = start - simple * TALL;
    return (
      <Fragment key={simple}>
        <Rect
          x={x}
          y={start}
          width={46}
          height={100 * TALL - 2}
          rx={6}
          fill={DEEP}
        />
        <Rect
          x={x}
          y={middle}
          width={46}
          height={simple * TALL - 2}
          rx={6}
          fill={WHITE}
        />
        {extra > 0 && (
          <Rect
            x={x}
            y={middle - extra * TALL}
            width={46}
            height={extra * TALL - 2}
            rx={4}
            fill={PALE}
            stroke={INK}
            strokeWidth={1.5}
          />
        )}
        <Label x={x + 23} y={FLOOR + 19}>
          {`Year ${(i + 1).toString()}`}
        </Label>
      </Fragment>
    );
  });

const KEY = [
  { fill: PALE, words: ["Interest", "on interest"], y: 34 },
  { fill: WHITE, words: ["Interest on", "the principal"], y: 82 },
  { fill: DEEP, words: ["Principal"], y: 134 },
];

export const MONEY: Record<string, ReactNode> = {
  paycheck: (
    <Picture width={340} height={86} label="80% net income and 20% taxes">
      <Shares
        shares={[
          { width: 250, amount: "80%", name: "Net income" },
          { width: 70, amount: "20%", name: "Taxes", fill: CORAL },
        ]}
      />
    </Picture>
  ),
  budget: (
    <Picture
      width={340}
      height={86}
      label="800 for rent, 400 for food, 400 for other things and 400 to save"
    >
      <Shares
        shares={[
          { width: 128, amount: "800", name: "Rent" },
          { width: 64, amount: "400", name: "Food" },
          { width: 64, amount: "400", name: "Other" },
          { width: 64, amount: "400", name: "Save", fill: DEEP },
        ]}
      />
    </Picture>
  ),
  interest: (
    <Picture
      width={340}
      height={186}
      label="Three columns, one for each year. The part from interest on interest is 0, then 25, then 87.50 dollars."
    >
      <Growth />
      {KEY.map(({ fill, words, y }) => (
        <Fragment key={y}>
          <Rect
            x={196}
            y={y - 13}
            width={16}
            height={16}
            rx={4}
            fill={fill}
            stroke={fill === PALE ? INK : undefined}
            strokeWidth={1.5}
          />
          {words.map((word, i) => (
            <Label key={word} x={220} y={y + i * 19} anchor="start">
              {word}
            </Label>
          ))}
        </Fragment>
      ))}
    </Picture>
  ),
};
