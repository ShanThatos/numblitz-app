// SVG shapes have an x and a y. Only the ones that every React Native view has are deprecated.
/* eslint-disable @typescript-eslint/no-deprecated */
import { Fragment, ReactNode } from "react";
import { Maths } from "~/components/math/Maths";
import { cn } from "~/lib/utils";
import { View } from "react-native";
import Svg, { Circle, Path, Polygon, Rect } from "react-native-svg";
import { BROWN, CORAL, DEEP, INK, Label, Picture, WHITE } from "./drawing";
import { GEOMETRY } from "./geometry";
import { MONEY } from "./money";

const LAYERS = [DEEP, WHITE, CORAL, "#FBDDD6", BROWN];

export const Caption = ({ children }: { children: string }) => (
  <Maths size={16} weight={600} color={INK} align="center">
    {children}
  </Maths>
);

const Square = ({
  size,
  width = size,
  isDark,
  children,
}: {
  size: number;
  width?: number;
  isDark?: boolean;
  children: string | number;
}) => (
  <View
    className={cn(
      "items-center justify-center",
      isDark ? "bg-deep" : "bg-tile",
    )}
    style={{ width, height: size, borderRadius: size * 0.24 }}
  >
    <Maths size={size * 0.5} weight={700} color={isDark ? "#fff" : INK}>
      {String(children)}
    </Maths>
  </View>
);

/** Squares in rows, each colored by its place. */
const Grid = ({
  rows,
  columns,
  size,
  colorAt,
  label,
  caption,
}: {
  rows: number;
  columns: number;
  size: number;
  colorAt: (row: number, column: number) => string;
  label: string;
  caption: string;
}) => (
  <View className="gap-3">
    <Picture width={columns * size} height={rows * size} label={label}>
      {Array.from({ length: rows * columns }, (_, i) => {
        const row = Math.floor(i / columns);
        const column = i % columns;
        return (
          <Rect
            key={i}
            x={column * size + 1}
            y={row * size + 1}
            width={size - 3}
            height={size - 3}
            rx={4}
            fill={colorAt(row, column)}
          />
        );
      })}
    </Picture>
    <Caption>{caption}</Caption>
  </View>
);

export const NeighborSums = () => {
  const size = 54;
  const gap = 10;
  const step = size + gap;
  const width = 4 * size + 3 * gap;
  const offset = (width - 3 * size - 2 * gap) / 2;
  return (
    <View className="items-center gap-1.5">
      <View className="flex-row" style={{ gap }}>
        {[4, 3, 2].map((digit, i) => (
          <Square key={i} size={size}>
            {digit}
          </Square>
        ))}
      </View>
      <Svg width={width} height={24} aria-hidden>
        {[0, 1, 2, 3].flatMap((to) =>
          [to - 1, to]
            .filter((from) => from >= 0 && from < 3)
            .map((from) => (
              <Path
                key={`${from.toString()}-${to.toString()}`}
                d={`M${(offset + from * step + size / 2).toString()} 2L${(to * step + size / 2).toString()} 21`}
                stroke={INK}
                strokeWidth={3}
                strokeLinecap="round"
              />
            )),
        )}
      </Svg>
      <View className="flex-row" style={{ gap }}>
        {[
          [4, "4"],
          [7, "4 + 3"],
          [5, "3 + 2"],
          [2, "2"],
        ].map(([digit, sum], i) => (
          <View
            key={i}
            className="items-center gap-1.5"
            style={{ width: size }}
          >
            <Square size={size} isDark>
              {digit}
            </Square>
            <View style={{ width: size + gap }}>
              <Maths size={14} weight={500} color={INK} align="center">
                {String(sum)}
              </Maths>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

/** Adding or subtracting in columns, with the carries on top. */
export const Columns = ({
  carries,
  rows,
  answer,
}: {
  carries: string[];
  rows: string[][];
  answer: string[];
}) => {
  const line = (cells: ReactNode[]) => (
    <View className="flex-row gap-1.5">
      {cells.map((cell, i) => (
        <View key={i} className="w-11 items-center">
          {cell}
        </View>
      ))}
    </View>
  );
  return (
    <View className="gap-1 self-center rounded-[20px] bg-tile px-[22px] py-3.5">
      <View className="h-[30px]">
        {line(
          carries.map(
            (carry, i) =>
              !!carry && (
                <View
                  key={i}
                  className="h-7 min-w-[44px] items-center justify-center rounded-lg bg-coral px-1"
                >
                  <Maths
                    size={carry.length > 1 ? 15 : 18}
                    weight={700}
                    color={INK}
                  >
                    {carry}
                  </Maths>
                </View>
              ),
          ),
        )}
      </View>
      <View className="gap-1 border-b-[3px] border-ink pb-1.5">
        {rows.map((row, i) => (
          <View key={i}>
            {line(
              row.map((digit) => (
                <Maths key={digit} size={34} weight={700} color={INK}>
                  {digit}
                </Maths>
              )),
            )}
          </View>
        ))}
      </View>
      <View className="pt-1">
        {line(
          answer.map(
            (digit, i) =>
              !!digit && (
                <Square key={i} size={50} width={44} isDark>
                  {digit}
                </Square>
              ),
          ),
        )}
      </View>
    </View>
  );
};

/** The dots of a polygonal number, layer by layer from one corner. */
const polygonDots = (sides: number, layers: number) => {
  const dots = [{ x: 0, y: 0, layer: 1 }];
  for (let layer = 2; layer <= layers; layer++) {
    const length = layer - 1;
    const corners = [{ x: 0, y: 0 }];
    let angle = Math.PI * 1.5 + (Math.PI * (sides - 2)) / sides / 2;
    for (let side = 0; side < sides; side++) {
      const { x, y } = corners[corners.length - 1];
      corners.push({
        x: x + length * Math.cos(angle),
        y: y + length * Math.sin(angle),
      });
      angle -= (2 * Math.PI) / sides;
    }
    for (let side = 1; side < sides - 1; side++) {
      const from = corners[side];
      const to = corners[side + 1];
      for (let i = 0; i < length; i++) {
        dots.push({
          x: from.x + ((to.x - from.x) * i) / length,
          y: from.y + ((to.y - from.y) * i) / length,
          layer,
        });
      }
    }
    dots.push({ ...corners[sides - 1], layer });
  }
  return dots;
};

/** A bar cut into pieces, each with its width and what it says. */
const Bar = ({
  y,
  height = 42,
  pieces,
}: {
  y: number;
  height?: number;
  pieces: { width: number; text?: string | number; dark?: boolean }[];
}) =>
  pieces.map(({ width, text = "", dark }, i) => {
    const x = pieces.slice(0, i).reduce((sum, piece) => sum + piece.width, 10);
    return (
      <Fragment key={i}>
        <Rect
          x={x + 1.5}
          y={y}
          width={width - 3}
          height={height}
          rx={9}
          fill={dark ? DEEP : WHITE}
        />
        <Label
          x={x + width / 2}
          y={y + height / 2 + 7}
          size={19}
          color={dark ? WHITE : INK}
        >
          {text}
        </Label>
      </Fragment>
    );
  });

const repeat = <T,>(count: number, make: (i: number) => T) =>
  Array.from({ length: count }, (_, i) => make(i));

/** Bars of small squares that stand on the same line. */
const Towers = ({ heights, x }: { heights: number[]; x: number }) =>
  heights.flatMap((height, i) =>
    repeat(height, (j) => (
      <Rect
        key={`${i.toString()}-${j.toString()}`}
        x={x + i * 34}
        y={124 - j * 15}
        width={30}
        height={13}
        rx={4}
        fill={i === 1 ? DEEP : WHITE}
      />
    )),
  );

/** Its ten corners, around the middle at `x`, `y`. */
const starAt = (x: number, y: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 ? 8.5 : 19;
    const angle = (i * Math.PI) / 5;
    return `${(x + radius * Math.sin(angle)).toFixed(1)},${(y - radius * Math.cos(angle)).toFixed(1)}`;
  }).join(" ");

/** 2 cookies, 1 cookie and 1 cookie, with bars between them. */
const StarsAndBars = () => (
  <Picture
    width={300}
    height={64}
    label="Two stars, a bar, one star, a bar, one star"
  >
    {Array.from("**|*|*", (sign, i) =>
      sign === "|" ? (
        <Rect
          key={i}
          x={i * 50 + 22}
          y={6}
          width={6}
          height={52}
          rx={3}
          fill={DEEP}
        />
      ) : (
        <Polygon key={i} points={starAt(i * 50 + 25, 34)} fill={WHITE} />
      ),
    )}
  </Picture>
);

/** The number of ways to each corner, from A at the bottom left. */
const GridPaths = () => {
  const size = 62;
  const xOf = (column: number) => column * size + 44;
  const yOf = (row: number) => (2 - row) * size + 22;
  const ways = [
    [1, 1, 1, 1],
    [1, 2, 3, 4],
    [1, 3, 6, 10],
  ];
  return (
    <Picture
      width={size * 3 + 88}
      height={size * 2 + 44}
      label="A grid 3 wide and 2 tall. The ways to its corners, from the bottom: 1, 1, 1, 1, then 1, 2, 3, 4, then 1, 3, 6, 10"
    >
      {[0, 1, 2].map((row) => (
        <Rect
          key={`row${row.toString()}`}
          x={xOf(0)}
          y={yOf(row) - 2}
          width={size * 3}
          height={4}
          fill={DEEP}
        />
      ))}
      {[0, 1, 2, 3].map((column) => (
        <Rect
          key={`column${column.toString()}`}
          x={xOf(column) - 2}
          y={yOf(2)}
          width={4}
          height={size * 2}
          fill={DEEP}
        />
      ))}
      {ways.flatMap((numbers, row) =>
        numbers.map((number, column) => (
          <Fragment key={`${row.toString()} ${column.toString()}`}>
            <Circle cx={xOf(column)} cy={yOf(row)} r={18} fill={WHITE} />
            <Label x={xOf(column)} y={yOf(row) + 6}>
              {number}
            </Label>
          </Fragment>
        )),
      )}
      <Label x={12} y={yOf(0) + 7} size={20}>
        A
      </Label>
      <Label x={xOf(3) + 32} y={yOf(2) + 7} size={20}>
        B
      </Label>
    </Picture>
  );
};

/** A shape on dots, with 7 of them inside and 10 on its border. */
const DotShape = () => {
  const size = 38;
  const border = new Set([
    "00",
    "10",
    "20",
    "30",
    "40",
    "41",
    "24",
    "13",
    "02",
    "01",
  ]);
  const inside = new Set(["11", "21", "31", "12", "22", "32", "23"]);
  return (
    <Picture
      width={size * 4 + 32}
      height={size * 4 + 32}
      label="A shape on a grid of dots, with 7 dots inside and 10 on its border"
    >
      <Path
        d={`M16 ${(size * 4 + 16).toString()}h${(size * 4).toString()}v${(-size).toString()}L${(size * 2 + 16).toString()} 16L16 ${(size * 2 + 16).toString()}z`}
        fill="#FBDDD6"
        stroke={DEEP}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      {Array.from({ length: 25 }, (_, i) => {
        const x = i % 5;
        const y = Math.floor(i / 5);
        const name = `${x.toString()}${y.toString()}`;
        return (
          <Circle
            key={name}
            cx={x * size + 16}
            cy={(4 - y) * size + 16}
            r={border.has(name) || inside.has(name) ? 7 : 3.5}
            fill={border.has(name) ? DEEP : inside.has(name) ? CORAL : BROWN}
          />
        );
      })}
    </Picture>
  );
};

export const PLACES = [
  ["36s", "1", "36"],
  ["6s", "2", "12"],
  ["1s", "5", "5"],
];
export const PLACES_CAPTION = "36 + 12 + 5 = 53";

/** What each digit of 125 in base 6 is worth. */
export const PlaceValues = () => (
  <View className="gap-3">
    <View className="flex-row justify-center gap-3">
      {PLACES.map(([place, digit, value]) => (
        <View key={place} className="items-center gap-1.5">
          <Maths size={16} weight={500} color={INK}>
            {place}
          </Maths>
          <Square size={72}>{digit}</Square>
          <Square size={50} width={72} isDark>
            {value}
          </Square>
        </View>
      ))}
    </View>
    <Caption>{PLACES_CAPTION}</Caption>
  </View>
);

/** By the name in a section's `picture`. */
/** Splits 72 until only primes are left, which are dark. */
const FactorTree = () => {
  const nodes: [value: number, x: number, y: number, parent?: number][] = [
    [72, 150, 22],
    [8, 90, 76, 0],
    [9, 210, 76, 0],
    [2, 50, 130, 1],
    [4, 120, 130, 1],
    [3, 185, 130, 2],
    [3, 245, 130, 2],
    [2, 95, 184, 4],
    [2, 145, 184, 4],
  ];
  const isPrime = (value: number) => value < 4;
  return (
    <Picture
      width={300}
      height={206}
      label="72 splits into 8 and 9. 8 splits into 2 and 4, and 4 into 2 and 2. 9 splits into 3 and 3."
    >
      {nodes.map(([, x, y, parent], i) => {
        if (parent === undefined) return null;
        const [, fromX, fromY] = nodes[parent];
        return (
          <Path
            key={i}
            d={`M${fromX.toString()} ${fromY.toString()}L${x.toString()} ${y.toString()}`}
            stroke={INK}
            strokeWidth={3}
          />
        );
      })}
      {nodes.map(([value, x, y], i) => (
        <Fragment key={i}>
          <Circle cx={x} cy={y} r={20} fill={isPrime(value) ? DEEP : WHITE} />
          <Label x={x} y={y + 6} color={isPrime(value) ? "#fff" : INK}>
            {value}
          </Label>
        </Fragment>
      ))}
    </Picture>
  );
};

/** Boxes of 3 and 5: each number is one box of 3 more than the one above it. */
const Nuggets = () => (
  <View className="gap-3">
    <Picture
      width={174}
      height={168}
      label="The numbers 1 to 12 in rows of three. You can’t buy 1, 2, 4 and 7, and you can buy all others."
    >
      {Array.from({ length: 12 }, (_, i) => {
        const number = i + 1;
        const canBuy = ![1, 2, 4, 7].includes(number);
        const x = (i % 3) * 58 + 2;
        const y = Math.floor(i / 3) * 42 + 2;
        return (
          <Fragment key={number}>
            <Rect
              x={x}
              y={y}
              width={54}
              height={38}
              rx={9}
              fill={canBuy ? DEEP : WHITE}
              {...(number === 7 && { stroke: INK, strokeWidth: 3 })}
            />
            <Label x={x + 27} y={y + 26} size={20} color={canBuy ? WHITE : INK}>
              {number}
            </Label>
          </Fragment>
        );
      })}
    </Picture>
    <Caption>With 3 and 5, you can buy the dark ones</Caption>
  </View>
);

export const PICTURES: Record<string, ReactNode> = {
  nuggets: <Nuggets />,
  ...GEOMETRY,
  ...MONEY,
  eleven: <NeighborSums />,
  area: (
    <Picture
      width={340}
      height={132}
      label="Two rectangles 11 tall, 38 and 22 wide"
    >
      <Rect x={24} y={26} width={196} height={76} rx={10} fill={WHITE} />
      <Rect x={224} y={26} width={112} height={76} rx={10} fill="#FBDDD6" />
      <Label x={122} y={72} size={20}>
        38 × 11
      </Label>
      <Label x={280} y={72} size={20}>
        22 × 11
      </Label>
      <Label x={122} y={18}>
        38
      </Label>
      <Label x={280} y={18}>
        22
      </Label>
      <Label x={12} y={70}>
        11
      </Label>
      <Label x={180} y={125}>
        60 wide in all, so 11 × 60
      </Label>
    </Picture>
  ),
  cross: (
    <Picture
      width={320}
      height={176}
      label="3 times 9 is 27, 5 times 5 is 25, so three fifths is bigger"
    >
      <Path
        d="M212 146L108 42M108 146L212 42M118 52l-11-11 1 15M202 52l11-11-1 15"
        fill="none"
        stroke={WHITE}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {[
        { x: 90, product: 27, top: 3, bottom: 5 },
        { x: 230, product: 25, top: 5, bottom: 9 },
      ].flatMap(({ x, product, top, bottom }) => [
        <Label key={`${x.toString()}p`} x={x} y={26} size={26}>
          {product}
        </Label>,
        <Label key={`${x.toString()}t`} x={x} y={96} size={40}>
          {top}
        </Label>,
        <Rect
          key={`${x.toString()}l`}
          x={x - 24}
          y={106}
          width={48}
          height={4}
          rx={2}
          fill={DEEP}
        />,
        <Label key={`${x.toString()}b`} x={x} y={148} size={40}>
          {bottom}
        </Label>,
      ])}
      <Path
        d="M38 18l6 6 12-12"
        fill="none"
        stroke={INK}
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Label x={90} y={172} size={14}>
        bigger
      </Label>
    </Picture>
  ),
  bar: (
    <Picture width={340} height={96} label="48 split in four parts of 12">
      {[0, 1, 2, 3].flatMap((i) => [
        <Rect
          key={`${i.toString()}r`}
          x={i * 85 + 2}
          y={8}
          width={81}
          height={54}
          rx={12}
          fill={i < 3 ? DEEP : WHITE}
        />,
        <Label
          key={`${i.toString()}t`}
          x={i * 85 + 42}
          y={43}
          size={22}
          color={i < 3 ? WHITE : INK}
        >
          12
        </Label>,
      ])}
      <Label x={127} y={88}>
        three quarters is 36
      </Label>
    </Picture>
  ),
  places: <PlaceValues />,
  addcol: (
    <Columns
      carries={["", "1", ""]}
      rows={[
        ["", "6", "8"],
        ["+", "5", "7"],
      ]}
      answer={["1", "3", "6"]}
    />
  ),
  subcol: (
    <Columns
      carries={["0", "1+5", "3+5"]}
      rows={[
        ["1", "2", "3"],
        ["−", "4", "4"],
      ]}
      answer={["", "2", "4"]}
    />
  ),
  stairs: (
    <Grid
      rows={5}
      columns={6}
      size={30}
      colorAt={(row, column) => (column <= row ? DEEP : WHITE)}
      label="Two equal staircases make a 5 by 6 rectangle"
      caption="1 + 2 + 3 + 4 + 5 is half of 5 × 6"
    />
  ),
  odds: (
    <Grid
      rows={4}
      columns={4}
      size={36}
      colorAt={(row, column) => LAYERS[Math.max(row, column)]}
      label="Odd numbers fill a 4 by 4 square"
      caption="1 + 3 + 5 + 7 = 4 × 4"
    />
  ),
  evens: (
    <Grid
      rows={4}
      columns={5}
      size={34}
      colorAt={(row, column) => LAYERS[Math.max(row, column - 1)]}
      label="Even numbers fill a 4 by 5 rectangle"
      caption="2 + 4 + 6 + 8 = 4 × 5"
    />
  ),
  cubes: (
    <Grid
      rows={6}
      columns={6}
      size={26}
      colorAt={(row, column) => {
        const layer = Math.max(row, column);
        return LAYERS[layer < 1 ? 0 : layer < 3 ? 1 : 2];
      }}
      label="Cubes 1, 8 and 27 fill a 6 by 6 square"
      caption="1^3 + 2^3 + 3^3 = (1 + 2 + 3)^2"
    />
  ),
  pairs: (
    <Picture
      width={340}
      height={126}
      label="8, 14, 20, 26, 32. Pairs from the two ends each make 40."
    >
      {[8, 14, 20, 26, 32].flatMap((number, i) => [
        <Rect
          key={`${i.toString()}r`}
          x={i * 68 + 6}
          y={72}
          width={56}
          height={48}
          rx={12}
          fill={WHITE}
        />,
        <Label key={`${i.toString()}t`} x={i * 68 + 34} y={103} size={20}>
          {number}
        </Label>,
      ])}
      <Path
        d="M34 66C34 6 306 6 306 66M102 66C102 36 238 36 238 66"
        fill="none"
        stroke={INK}
        strokeWidth={3}
      />
      {[6, 38].flatMap((y) => [
        <Rect
          key={`${y.toString()}r`}
          x={146}
          y={y}
          width={48}
          height={26}
          rx={8}
          fill={DEEP}
        />,
        <Label key={`${y.toString()}t`} x={170} y={y + 19} color={WHITE}>
          40
        </Label>,
      ])}
    </Picture>
  ),
  jumps: (
    <Picture width={344} height={96} label="Seven steps of ten from 3 to 73">
      <Path d="M10 62H334" stroke={INK} strokeWidth={3} />
      {[3, 13, 23, 33, 43, 53, 63, 73].flatMap((number, i) => {
        const x = 20 + i * 43;
        return [
          <Circle key={`${i.toString()}c`} cx={x} cy={62} r={6} fill={DEEP} />,
          <Label key={`${i.toString()}t`} x={x} y={88} size={15}>
            {number}
          </Label>,
          i < 7 && (
            <Path
              key={`${i.toString()}p`}
              d={`M${x.toString()} 52c6-28 37-28 43 0`}
              fill="none"
              stroke={WHITE}
              strokeWidth={4}
            />
          ),
        ];
      })}
      <Label x={170} y={18}>
        7 steps of 10
      </Label>
    </Picture>
  ),
  poly: (
    <Picture
      width={320}
      height={158}
      label="The first four pentagonal numbers are 1, 5, 12 and 22"
    >
      {[
        { x: 18, count: 1, place: "1st" },
        { x: 72, count: 5, place: "2nd" },
        { x: 151, count: 12, place: "3rd" },
        { x: 260, count: 22, place: "4th" },
      ].flatMap(({ x, count, place }, index) => [
        ...polygonDots(5, index + 1).map((dot, i) => (
          <Circle
            key={`${place}-${i.toString()}`}
            cx={x + dot.x * 18}
            cy={104 + dot.y * 18}
            r={5.8}
            // White dots are the ones that are new.
            fill={dot.layer === index + 1 ? WHITE : DEEP}
          />
        )),
        <Label key={`${place}c`} x={x} y={134} size={18}>
          {count}
        </Label>,
        <Label key={place} x={x} y={153} size={13}>
          {place}
        </Label>,
      ])}
    </Picture>
  ),
  chop: (
    <Picture
      width={340}
      height={160}
      label="A 45 by 20 rectangle cut into squares of 20, then squares of 5"
    >
      {[0, 1].flatMap((i) => [
        <Rect
          key={`${i.toString()}r`}
          x={i * 136 + 18}
          y={8}
          width={132}
          height={132}
          rx={10}
          fill={WHITE}
        />,
        <Label key={`${i.toString()}t`} x={i * 136 + 84} y={82} size={26}>
          20
        </Label>,
      ])}
      {[0, 1, 2, 3].flatMap((i) => [
        <Rect
          key={`${i.toString()}s`}
          x={290}
          y={8 + i * 33.5}
          width={31}
          height={31}
          rx={7}
          fill={DEEP}
        />,
        <Label
          key={`${i.toString()}f`}
          x={305.5}
          y={29 + i * 33.5}
          color={WHITE}
        >
          5
        </Label>,
      ])}
      <Label x={170} y={157} size={14}>
        45 by 20: the smallest square fits everywhere
      </Label>
    </Picture>
  ),
  equation: (
    <Picture width={340} height={92} label="x, x, x and 7 are as long as 31">
      <Bar
        y={0}
        pieces={[
          ...repeat(3, () => ({ width: 83, text: "x" })),
          { width: 71, text: 7, dark: true },
        ]}
      />
      <Bar y={48} pieces={[{ width: 320, text: 31 }]} />
    </Picture>
  ),
  slope: (
    <Picture
      width={240}
      height={196}
      label="A line through two points, 2 across and 4 up from each other"
    >
      {repeat(7, (i) => (
        <Path
          key={i}
          d={`M${(30 + i * 30).toString()} 8V188M30 ${(8 + i * 30).toString()}H210`}
          stroke={CORAL}
          strokeWidth={1.5}
        />
      ))}
      <Path d="M45 188L135 8" stroke={INK} strokeWidth={4} />
      <Path
        d="M60 158H120V38"
        fill="none"
        stroke={WHITE}
        strokeWidth={5}
        strokeLinejoin="round"
      />
      <Circle cx={60} cy={158} r={7} fill={DEEP} />
      <Circle cx={120} cy={38} r={7} fill={DEEP} />
      <Label x={90} y={181} size={18}>
        2
      </Label>
      <Label x={138} y={105} size={18}>
        4
      </Label>
    </Picture>
  ),
  parabola: (
    <Picture
      width={280}
      height={180}
      label="A curve that crosses the line at 2 and 4, with its lowest point at 3"
    >
      <Path d="M20 120H260" stroke={INK} strokeWidth={3} />
      <Path
        d="M140 10V170"
        stroke={INK}
        strokeWidth={2}
        strokeDasharray="5 6"
      />
      {/* y = x^2 − 6x + 8 from 1.4 to 4.6, 50 to a step across and 40 up. */}
      <Path
        d="M60 57.6Q140 262.4 220 57.6"
        fill="none"
        stroke={WHITE}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Circle cx={90} cy={120} r={7} fill={DEEP} />
      <Circle cx={190} cy={120} r={7} fill={DEEP} />
      <Circle cx={140} cy={160} r={6} fill={DEEP} />
      <Label x={74} y={143} size={18}>
        2
      </Label>
      <Label x={206} y={143} size={18}>
        4
      </Label>
      <Label x={152} y={113} size={18}>
        3
      </Label>
    </Picture>
  ),
  sixths: (
    <Picture
      width={340}
      height={140}
      label="A half is three sixths, a third is two sixths, and together they are five sixths"
    >
      <Bar
        y={0}
        pieces={[
          { width: 160, text: "1/2", dark: true },
          { width: 106, text: "1/3" },
        ]}
      />
      <Bar
        y={48}
        pieces={repeat(5, (i) => ({
          width: i === 2 ? 54 : 53,
          text: "1/6",
          dark: i < 3,
        }))}
      />
      <Path
        d="M278 1H328V89H278"
        fill="none"
        stroke={INK}
        strokeWidth={2}
        strokeDasharray="5 5"
      />
      <Label x={170} y={122}>
        3 sixths and 2 sixths are 5 sixths
      </Label>
    </Picture>
  ),
  hundred: (
    <Picture width={170} height={170} label="100 squares, 35 of them dark">
      {repeat(100, (i) => (
        <Rect
          key={i}
          x={(i % 10) * 17 + 1}
          y={Math.floor(i / 10) * 17 + 1}
          width={15}
          height={15}
          rx={4}
          fill={i < 35 ? DEEP : WHITE}
        />
      ))}
    </Picture>
  ),
  ratio: (
    <Picture
      width={340}
      height={76}
      label="3 parts and 5 parts, with 5 cards in each part"
    >
      <Bar
        y={0}
        pieces={repeat(8, (i) => ({ width: 40, text: 5, dark: i < 3 }))}
      />
      <Label x={70} y={66}>
        3 parts: 15
      </Label>
      <Label x={230} y={66}>
        5 parts: 25
      </Label>
    </Picture>
  ),
  tiles: (
    <Picture width={200} height={132} label="3 rows of 5 squares">
      {repeat(15, (i) => (
        <Rect
          key={i}
          x={(i % 5) * 34 + 28}
          y={Math.floor(i / 5) * 34 + 26}
          width={31}
          height={31}
          rx={7}
          fill={i < 5 ? DEEP : WHITE}
        />
      ))}
      <Label x={111} y={18}>
        5
      </Label>
      <Label x={14} y={82}>
        3
      </Label>
    </Picture>
  ),
  triple: (
    <Picture
      width={250}
      height={268}
      label="A right triangle with a square on each side: 9, 16 and 25"
    >
      {/* Sides of 3, 4 and 5, with 24 to a step. */}
      <Path d="M78 98V170H6V98Z" fill={WHITE} />
      <Path d="M78 170H174V266H78Z" fill={WHITE} />
      <Path d="M78 98L174 170L246 74L150 2Z" fill={DEEP} />
      <Path d="M78 98V170H174Z" fill={CORAL} stroke={INK} strokeWidth={3} />
      <Label x={42} y={141} size={22}>
        9
      </Label>
      <Label x={126} y={226} size={22}>
        16
      </Label>
      <Label x={162} y={94} size={22} color={WHITE}>
        25
      </Label>
    </Picture>
  ),
  corners: (
    <Picture
      width={330}
      height={112}
      label="Three corners side by side along a straight line"
    >
      {/* 50°, 60° and 70°, in a triangle and then side by side. */}
      <Path d="M12 100H142L89.0 8.2Z" fill={WHITE} />
      <Path d="M12.0 100.0L42.0 100.0A30 30 0 0 0 31.3 77.0Z" fill={DEEP} />
      <Path d="M142.0 100.0L127.0 74.0A30 30 0 0 0 112.0 100.0Z" fill={CORAL} />
      <Path d="M89.0 8.2L69.7 31.2A30 30 0 0 0 104.0 34.2Z" fill={BROWN} />
      <Path d="M250.0 100.0L312.0 100.0A62 62 0 0 0 289.9 52.5Z" fill={DEEP} />
      <Path d="M250.0 100.0L289.9 52.5A62 62 0 0 0 219.0 46.3Z" fill={BROWN} />
      <Path d="M250.0 100.0L219.0 46.3A62 62 0 0 0 188.0 100.0Z" fill={CORAL} />
      <Path d="M172 101.5H328" stroke={INK} strokeWidth={3} />
    </Picture>
  ),
  level: (
    <Picture
      width={280}
      height={142}
      label="Towers of 3, 4 and 8 become three towers of 5"
    >
      <Towers heights={[3, 4, 8]} x={10} />
      <Path
        d="M126 92H154M146 84L154 92L146 100"
        fill="none"
        stroke={INK}
        strokeWidth={3.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Towers heights={[5, 5, 5]} x={172} />
    </Picture>
  ),
  starsbars: <StarsAndBars />,
  gridpaths: <GridPaths />,
  factortree: <FactorTree />,
  pick: <DotShape />,
  venn: (
    <Picture
      width={300}
      height={176}
      label="Two circles that overlap: 10 only soccer, 5 both, 7 only piano"
    >
      <Circle cx={110} cy={102} r={70} fill={WHITE} />
      <Circle cx={190} cy={102} r={70} fill="#FBDDD6" />
      <Path
        d="M150 44.6a70 70 0 0 1 0 114.8a70 70 0 0 1 0-114.8z"
        fill={CORAL}
      />
      <Circle
        cx={110}
        cy={102}
        r={70}
        fill="none"
        stroke={DEEP}
        strokeWidth={4}
      />
      <Circle
        cx={190}
        cy={102}
        r={70}
        fill="none"
        stroke={DEEP}
        strokeWidth={4}
      />
      <Label x={84} y={20}>
        soccer 15
      </Label>
      <Label x={218} y={20}>
        piano 12
      </Label>
      <Label x={82} y={110} size={26}>
        10
      </Label>
      <Label x={150} y={110} size={26}>
        5
      </Label>
      <Label x={218} y={110} size={26}>
        7
      </Label>
    </Picture>
  ),
  scale: (
    <Picture
      width={260}
      height={158}
      label="A small square, and one with sides 3 times as long, which holds 9 of them"
    >
      <Rect x={14} y={82} width={42} height={42} rx={6} fill={WHITE} />
      <Label x={35} y={148}>
        1
      </Label>
      {Array.from({ length: 9 }, (_, i) => (
        <Rect
          key={i}
          x={110 + (i % 3) * 42}
          y={(i - (i % 3)) * 14}
          width={39}
          height={39}
          rx={6}
          fill={i === 6 ? WHITE : "#FBDDD6"}
        />
      ))}
      <Label x={172} y={148}>
        3
      </Label>
      <Label x={248} y={68}>
        3
      </Label>
    </Picture>
  ),
};
