// The drawings of circles, triangles and angles.
import { ReactNode } from "react";
import { Circle, Path } from "react-native-svg";
import { BROWN, CORAL, DEEP, INK, Label, Picture, WHITE } from "./drawing";

type Point = [number, number];

/** The point of a circle at an angle, counted from the right and going up. */
const on = ([x, y]: Point, r: number, degrees: number): Point => {
  const angle = (degrees * Math.PI) / 180;
  return [x + r * Math.cos(angle), y - r * Math.sin(angle)];
};

/** The part of the way from one point to another. */
const along = (a: Point, b: Point, part: number): Point => [
  a[0] + (b[0] - a[0]) * part,
  a[1] + (b[1] - a[1]) * part,
];

/** Where the line from `p` meets the line through `a` and `b` at a right angle. */
const foot = (p: Point, a: Point, b: Point) => {
  const [x, y] = [b[0] - a[0], b[1] - a[1]];
  const part = ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y);
  return along(a, b, part);
};

const written = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const line = (...points: Point[]) => `M${points.map(written).join("L")}`;

/** The arc of a circle from one angle up to another. */
const arc = (center: Point, r: number, from: number, to: number) =>
  `${written(on(center, r, from))}A${r.toString()} ${r.toString()} 0 ${
    to - from > 180 ? "1" : "0"
  } 0 ${written(on(center, r, to))}`;

/** The slice between two sides of an angle. */
const slice = (center: Point, r: number, from: number, to: number) =>
  `M${written(center)}L${arc(center, r, from, to)}Z`;

const Line = ({
  points,
  color = INK,
  width = 3,
  isDashed,
}: {
  points: Point[];
  color?: string;
  width?: number;
  isDashed?: boolean;
}) => (
  <Path
    d={line(...points)}
    fill="none"
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeDasharray={isDashed ? "1 7" : undefined}
  />
);

const Arc = ({
  center,
  r,
  from,
  to,
  color = INK,
  width = 6,
}: {
  center: Point;
  r: number;
  from: number;
  to: number;
  color?: string;
  width?: number;
}) => (
  <Path
    d={`M${arc(center, r, from, to)}`}
    fill="none"
    stroke={color}
    strokeWidth={width}
    strokeLinecap="round"
  />
);

const Dot = ({ at, color = DEEP }: { at: Point; color?: string }) => (
  <Circle cx={at[0]} cy={at[1]} r={6} fill={color} />
);

const Round = ({ at, r }: { at: Point; r: number }) => (
  <Circle
    cx={at[0]}
    cy={at[1]}
    r={r}
    fill={CORAL}
    stroke={INK}
    strokeWidth={3}
  />
);

/** The small square that marks a right angle at `at`. */
const Corner = ({ at, a, b }: { at: Point; a: Point; b: Point }) => {
  const step = (to: Point): Point => {
    const long = Math.hypot(to[0] - at[0], to[1] - at[1]);
    return [((to[0] - at[0]) * 11) / long, ((to[1] - at[1]) * 11) / long];
  };
  const [p, q] = [step(a), step(b)];
  return (
    <Line
      width={2}
      points={[
        [at[0] + p[0], at[1] + p[1]],
        [at[0] + p[0] + q[0], at[1] + p[1] + q[1]],
        [at[0] + q[0], at[1] + q[1]],
      ]}
    />
  );
};

// One triangle for all four centers.
const A: Point = [16, 166];
const B: Point = [236, 166];
const C: Point = [150, 14];
const SIDES = [
  [A, B, C],
  [B, C, A],
  [C, A, B],
] as const;

const Triangle = ({ fill = WHITE }: { fill?: string }) => (
  <Path
    d={`${line(A, B, C)}Z`}
    fill={fill}
    stroke={INK}
    strokeWidth={3}
    strokeLinejoin="round"
  />
);

const incenter = (): { at: Point; r: number } => {
  const [a, b, c] = SIDES.map(([, p, q]) =>
    Math.hypot(p[0] - q[0], p[1] - q[1]),
  );
  const at: Point = [
    (a * A[0] + b * B[0] + c * C[0]) / (a + b + c),
    (a * A[1] + b * B[1] + c * C[1]) / (a + b + c),
  ];
  return { at, r: A[1] - at[1] };
};

const circumcenter = (): { at: Point; r: number } => {
  // A and B are level, so it is above the middle of AB.
  const x = (A[0] + B[0]) / 2;
  const up =
    ((C[0] - x) ** 2 + (A[1] - C[1]) ** 2 - (A[0] - x) ** 2) /
    (2 * (A[1] - C[1]));
  return { at: [x, A[1] - up], r: Math.hypot(A[0] - x, up) };
};

const Medians = () => (
  <Picture
    width={252}
    height={182}
    label="A triangle with a line from each corner to the middle of the other side. They meet at one point"
  >
    <Triangle />
    {SIDES.map(([p, q, r], i) => (
      <Line key={i} points={[p, along(q, r, 0.5)]} color={CORAL} width={4} />
    ))}
    {SIDES.map(([, q, r], i) => (
      <Circle
        key={i}
        cx={along(q, r, 0.5)[0]}
        cy={along(q, r, 0.5)[1]}
        r={4.5}
        fill={INK}
      />
    ))}
    <Dot at={[(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3]} />
  </Picture>
);

const Altitudes = () => {
  // C is straight above the point on AB, so the center is on that line.
  const [from, to] = [A, foot(A, B, C)];
  const part = (C[0] - from[0]) / (to[0] - from[0]);
  return (
    <Picture
      width={252}
      height={182}
      label="A triangle with a line from each corner that meets the other side at a right angle. They meet at one point"
    >
      <Triangle />
      {SIDES.map(([p, q, r], i) => (
        <Line key={i} points={[p, foot(p, q, r)]} color={CORAL} width={4} />
      ))}
      {SIDES.map(([p, q, r], i) => (
        <Corner key={i} at={foot(p, q, r)} a={p} b={q} />
      ))}
      <Dot at={along(from, to, part)} />
    </Picture>
  );
};

const Inside = () => {
  const { at, r } = incenter();
  return (
    <Picture
      width={252}
      height={182}
      label="A triangle with a circle inside that touches all three sides. The angle bisectors meet at its center"
    >
      <Triangle />
      <Circle
        cx={at[0]}
        cy={at[1]}
        r={r}
        fill={CORAL}
        stroke={DEEP}
        strokeWidth={4}
      />
      {SIDES.map(([p], i) => (
        <Line key={i} points={[p, at]} width={2.5} />
      ))}
      <Dot at={at} />
    </Picture>
  );
};

const Around = () => {
  const { at, r } = circumcenter();
  const down = (p: Point): Point => [p[0] - 6, p[1] - 8];
  const center = down(at);
  return (
    <Picture
      width={240}
      height={240}
      label="A triangle with a circle around it, through all three corners. The perpendicular bisectors meet at its center"
    >
      <Circle
        cx={center[0]}
        cy={center[1]}
        r={r}
        fill={CORAL}
        stroke={DEEP}
        strokeWidth={4}
      />
      <Path
        d={`${line(down(A), down(B), down(C))}Z`}
        fill={WHITE}
        stroke={INK}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {SIDES.map(([, q, s], i) => {
        const middle = along(down(q), down(s), 0.5);
        return (
          <Line key={i} points={[middle, center]} color={CORAL} width={4} />
        );
      })}
      {SIDES.map(([, q, s], i) => (
        <Corner
          key={i}
          at={along(down(q), down(s), 0.5)}
          a={center}
          b={down(q)}
        />
      ))}
      <Dot at={center} />
    </Picture>
  );
};

const Trig = () => {
  const [a, right, top]: Point[] = [
    [18, 158],
    [208, 158],
    [208, 32],
  ];
  return (
    <Picture
      width={300}
      height={190}
      label="A right triangle. The side across from angle A is the opposite, the side next to it the adjacent, and the longest side the hypotenuse"
    >
      <Path d={`${line(a, right, top)}Z`} fill={WHITE} />
      <Path d={slice(a, 42, 0, 33.6)} fill={DEEP} />
      <Path
        d={`${line(a, right, top)}Z`}
        fill="none"
        stroke={INK}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Corner at={right} a={a} b={top} />
      <Label x={74} y={150} size={18}>
        A
      </Label>
      <Label x={113} y={182}>
        adjacent
      </Label>
      <Label x={216} y={101} anchor="start">
        opposite
      </Label>
      <Label x={104} y={82} anchor="end">
        hypotenuse
      </Label>
    </Picture>
  );
};

const CircleWords = () => {
  const center: Point = [130, 118];
  const r = 74;
  const [chord, secant] = [
    [on(center, r, 152), on(center, r, 40)],
    [on(center, r, 190), on(center, r, -28)],
  ];
  return (
    <Picture
      width={300}
      height={226}
      label="A circle with a chord that ends on it, a secant that goes on past it, and a tangent that touches it once"
    >
      <Round at={center} r={r} />
      <Line points={chord} color={WHITE} width={5} />
      <Line
        points={[
          along(secant[0], secant[1], -0.25),
          along(secant[0], secant[1], 1.3),
        ]}
        color={DEEP}
        width={5}
      />
      <Line
        points={[
          [22, center[1] - r],
          [248, center[1] - r],
        ]}
        color={BROWN}
        width={5}
      />
      <Circle cx={center[0]} cy={center[1] - r} r={5} fill={INK} />
      {[...chord, ...secant].map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={5} fill={INK} />
      ))}
      <Label x={60} y={32}>
        tangent
      </Label>
      <Label x={130} y={98}>
        chord
      </Label>
      <Label x={118} y={131}>
        secant
      </Label>
    </Picture>
  );
};

const CirclePieces = () => {
  const [left, right]: Point[] = [
    [80, 82],
    [230, 82],
  ];
  const r = 64;
  return (
    <Picture
      width={310}
      height={184}
      label="Two circles: one with a slice from the center, a sector, and one with a cap cut off by a chord, a segment"
    >
      <Round at={left} r={r} />
      <Path d={slice(left, r, 20, 100)} fill={WHITE} />
      <Line points={[on(left, r, 20), left, on(left, r, 100)]} />
      <Arc center={left} r={r} from={20} to={100} width={3} />
      <Circle cx={left[0]} cy={left[1]} r={5} fill={INK} />
      <Round at={right} r={r} />
      <Path d={`M${arc(right, r, 25, 155)}Z`} fill={WHITE} />
      <Line points={[on(right, r, 25), on(right, r, 155)]} />
      <Arc center={right} r={r} from={25} to={155} width={3} />
      <Circle cx={right[0]} cy={right[1]} r={5} fill={INK} />
      <Label x={left[0]} y={174}>
        sector
      </Label>
      <Label x={right[0]} y={174}>
        segment
      </Label>
    </Picture>
  );
};

const CentralAngle = () => {
  const center: Point = [110, 100];
  const r = 82;
  return (
    <Picture
      width={240}
      height={200}
      label="Two radii with an angle of 70 degrees at the center. The arc between them is 70 degrees"
    >
      <Round at={center} r={r} />
      <Path d={slice(center, 34, 0, 70)} fill={WHITE} />
      <Line points={[on(center, r, 0), center, on(center, r, 70)]} />
      <Arc center={center} r={r} from={0} to={70} color={DEEP} width={8} />
      <Label x={center[0] + 45} y={center[1] - 28} size={18}>
        70°
      </Label>
      <Label x={center[0] + 77} y={center[1] - 58} size={18} anchor="start">
        70°
      </Label>
    </Picture>
  );
};

const Inscribed = () => {
  const center: Point = [112, 100];
  const r = 82;
  const [a, b] = [on(center, r, -40), on(center, r, 40)];
  const corner = on(center, r, 180);
  return (
    <Picture
      width={250}
      height={200}
      label="An arc of 80 degrees. Its angle at the center is 80 degrees, and its angle on the circle is 40"
    >
      <Round at={center} r={r} />
      <Path d={slice(corner, 40, -20, 20)} fill={WHITE} />
      <Path d={slice(center, 26, -40, 40)} fill={WHITE} />
      <Line points={[a, corner, b]} />
      <Line points={[a, center, b]} />
      <Arc center={center} r={r} from={-40} to={40} color={DEEP} width={8} />
      <Label x={corner[0] + 62} y={corner[1] + 6}>
        40°
      </Label>
      <Label x={center[0] + 46} y={center[1] + 6}>
        80°
      </Label>
      <Label x={center[0] + r + 9} y={center[1] + 6} anchor="start">
        80°
      </Label>
    </Picture>
  );
};

const LineAngles = () => {
  const r = 58;
  const [left, right]: Point[] = [
    [72, 84],
    [258, 84],
  ];
  // Inside: arcs of 80 and 50. Outside: arcs of 100 and 30.
  const inside = [
    [on(left, r, 40), on(left, r, 205)],
    [on(left, r, -40), on(left, r, 155)],
  ];
  const outside = [
    [on(right, r, 50), on(right, r, 165)],
    [on(right, r, -50), on(right, r, 195)],
  ];
  // Both pairs are mirror images, so they meet halfway up.
  const meet = ([[p, q]]: Point[][]) =>
    along(p, q, (left[1] - p[1]) / (q[1] - p[1]));
  const [crossing, tip] = [meet(inside), meet(outside)];
  return (
    <Picture
      width={330}
      height={190}
      label="Two chords that cross inside a circle, with arcs of 80 and 50 degrees and an angle of 65, and two secants that meet outside, with arcs of 100 and 30 degrees and an angle of 35"
    >
      <Round at={left} r={r} />
      <Path d={slice(crossing, 24, -32.5, 32.5)} fill={WHITE} />
      {inside.map((points, i) => (
        <Line key={i} points={points} />
      ))}
      <Arc center={left} r={r} from={-40} to={40} color={DEEP} />
      <Arc center={left} r={r} from={155} to={205} color={DEEP} />
      <Round at={right} r={r} />
      <Path d={slice(tip, 32, -17.5, 17.5)} fill={WHITE} />
      {outside.map(([p], i) => (
        <Line key={i} points={[p, tip]} />
      ))}
      <Arc center={right} r={r} from={-50} to={50} color={DEEP} />
      <Arc center={right} r={r} from={165} to={195} color={DEEP} />
      <Label x={72} y={170}>
        inside: add
      </Label>
      <Label x={246} y={170}>
        outside: subtract
      </Label>
    </Picture>
  );
};

const LineLengths = () => {
  // Chords of 11 and 10 that cross at 3 and 4, at an angle of 60 degrees.
  const step = 15;
  const at: Point = [106, 82];
  const ends = [
    on(at, 3 * step, 150),
    on(at, 8 * step, -30),
    on(at, 4 * step, 60),
    on(at, 6 * step, 240),
  ];
  const [p, q, s] = ends;
  // The center of the circle through three of the ends. The fourth is on it, too.
  const [ax, ay] = [q[0] - p[0], q[1] - p[1]];
  const [bx, by] = [s[0] - p[0], s[1] - p[1]];
  const d = 2 * (ax * by - ay * bx);
  const [aa, bb] = [ax * ax + ay * ay, bx * bx + by * by];
  const center: Point = [
    p[0] + (by * aa - ay * bb) / d,
    p[1] + (ax * bb - bx * aa) / d,
  ];
  const r = Math.hypot(center[0] - p[0], center[1] - p[1]);
  return (
    <Picture
      width={250}
      height={208}
      label="Two chords that cross in a circle. One is cut into 3 and 8, the other into 4 and 6"
    >
      <Round at={center} r={r} />
      <Line points={[p, q]} color={WHITE} width={5} />
      <Line points={[s, ends[3]]} color={DEEP} width={5} />
      <Circle cx={at[0]} cy={at[1]} r={6} fill={INK} />
      <Label x={at[0] - 24} y={at[1] + 7} size={18}>
        3
      </Label>
      <Label x={at[0] + 60} y={at[1] + 24} size={18}>
        8
      </Label>
      <Label x={at[0] + 27} y={at[1] - 22} size={18}>
        4
      </Label>
      <Label x={at[0] - 37} y={at[1] + 38} size={18}>
        6
      </Label>
    </Picture>
  );
};

const CircleEquation = () => {
  const step = 19;
  const point = (x: number, y: number): Point => [
    52 + x * step,
    146 - y * step,
  ];
  const [center, across, up] = [point(3, 2), point(6, 2), point(6, 6)];
  const steps = Array.from({ length: 11 }, (_, i) => i);
  return (
    <Picture
      width={222}
      height={214}
      label="A circle around the point 3, 2 with a radius of 5. From its center, 3 across and 4 up lead to a point of the circle"
    >
      {steps.map((i) => (
        <Line
          key={i}
          color={CORAL}
          width={1.5}
          points={[point(i - 2, -3), point(i - 2, 7)]}
        />
      ))}
      {steps.map((i) => (
        <Line
          key={i}
          color={CORAL}
          width={1.5}
          points={[point(-2, i - 3), point(8, i - 3)]}
        />
      ))}
      <Line points={[point(-2, 0), point(8, 0)]} width={2.5} />
      <Line points={[point(0, -3), point(0, 7)]} width={2.5} />
      <Circle
        cx={center[0]}
        cy={center[1]}
        r={5 * step}
        fill="none"
        stroke={DEEP}
        strokeWidth={5}
      />
      <Line points={[center, across, up]} color={WHITE} width={5} />
      <Line points={[center, up]} width={4} />
      <Dot at={center} />
      <Dot at={up} />
      <Label x={center[0] + 28} y={center[1] + 17} size={17}>
        3
      </Label>
      <Label x={across[0] + 11} y={across[1] - 32} size={17}>
        4
      </Label>
      <Label x={center[0] + 19} y={center[1] - 42} size={17}>
        5
      </Label>
    </Picture>
  );
};

const BoxPlot = () => {
  const at = (value: number) => 22 + ((value - 10) * 256) / 40;
  const [low, start, middle, end, high] = [13, 19, 26, 35, 45].map(at);
  return (
    <Picture
      width={300}
      height={124}
      label="A box from 19 to 35 with a line at 26. Its whiskers end at 13 and 45"
    >
      <Line
        points={[
          [low, 40],
          [start, 40],
        ]}
        width={4}
      />
      <Line
        points={[
          [end, 40],
          [high, 40],
        ]}
        width={4}
      />
      <Line
        points={[
          [low, 26],
          [low, 54],
        ]}
        width={4}
      />
      <Line
        points={[
          [high, 26],
          [high, 54],
        ]}
        width={4}
      />
      <Path
        d={`${line([start, 14], [end, 14], [end, 66], [start, 66])}Z`}
        fill={WHITE}
        stroke={INK}
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <Line
        points={[
          [middle, 14],
          [middle, 66],
        ]}
        color={DEEP}
        width={6}
      />
      <Line
        points={[
          [at(10), 92],
          [at(50), 92],
        ]}
        width={2.5}
      />
      {[13, 19, 26, 35, 45].map((value) => (
        <Line
          key={value}
          points={[
            [at(value), 87],
            [at(value), 97],
          ]}
          width={2.5}
        />
      ))}
      {[13, 19, 26, 35, 45].map((value) => (
        <Label key={value} x={at(value)} y={116}>
          {value}
        </Label>
      ))}
    </Picture>
  );
};

const Parallel = () => {
  const turn = 62;
  const [top, bottom]: Point[] = [
    [176, 56],
    [176 - 90 / Math.tan((turn * Math.PI) / 180), 146],
  ];
  return (
    <Picture
      width={280}
      height={202}
      label="Two parallel lines and a third line across them. At both crossings the angles are 1, 2, 1, 2 around the point"
    >
      {[top, bottom].map((point, i) => (
        <Path
          key={i}
          d={`${slice(point, 34, turn, 180)}${slice(point, 34, turn + 180, 360)}`}
          fill={WHITE}
        />
      ))}
      {[top, bottom].map((point, i) => (
        <Path
          key={i}
          d={`${slice(point, 34, 0, turn)}${slice(point, 34, 180, turn + 180)}`}
          fill={DEEP}
        />
      ))}
      <Line
        points={[
          [14, top[1]],
          [266, top[1]],
        ]}
        width={4}
      />
      <Line
        points={[
          [14, bottom[1]],
          [266, bottom[1]],
        ]}
        width={4}
      />
      <Line
        points={[on(top, 58, turn), on(bottom, 58, turn + 180)]}
        width={4}
      />
      {[top, bottom].flatMap((point) =>
        [turn / 2, turn / 2 + 90, turn / 2 + 180, turn / 2 + 270].map(
          (angle, i) => {
            const [x, y] = on(point, 22, angle);
            return (
              <Label
                key={`${point[1].toString()} ${angle.toString()}`}
                x={x}
                y={y + 5}
                size={14}
                color={i % 2 ? INK : WHITE}
              >
                {i % 2 ? 2 : 1}
              </Label>
            );
          },
        ),
      )}
    </Picture>
  );
};

export const GEOMETRY: Record<string, ReactNode> = {
  trig: <Trig />,
  centroid: <Medians />,
  orthocenter: <Altitudes />,
  incenter: <Inside />,
  circumcenter: <Around />,
  circlewords: <CircleWords />,
  circlepieces: <CirclePieces />,
  centralangle: <CentralAngle />,
  inscribed: <Inscribed />,
  lineangles: <LineAngles />,
  linelengths: <LineLengths />,
  circleequation: <CircleEquation />,
  boxplot: <BoxPlot />,
  parallel: <Parallel />,
};
