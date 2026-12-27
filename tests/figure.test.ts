import { Figure } from "~/lib/figure";
import { Drawing, layoutFigure } from "~/lib/figure/layout";

type Items = Figure["items"];

const layout = (items: Items, size?: Figure["size"]) =>
  layoutFigure({ about: "A drawing.", items, size });

/** The points that a path goes through or near. */
const pointsOf = (path: string) => {
  const numbers = (path.match(/-?[\d.]+/g) ?? []).map(Number);
  return Array.from({ length: numbers.length / 2 }, (_, i) => [
    numbers[2 * i],
    numbers[2 * i + 1],
  ]);
};

const expectInside = ({ width, height, strokes, labels }: Drawing) => {
  for (const [x, y] of strokes.flatMap(({ path }) => pointsOf(path))) {
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThanOrEqual(width);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(y).toBeLessThanOrEqual(height);
  }
  for (const { box, x, y } of labels) {
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x + box.width).toBeLessThanOrEqual(width);
    expect(y - box.height).toBeGreaterThanOrEqual(0);
    expect(y + box.depth).toBeLessThanOrEqual(height);
  }
};

const triangle: Items = [
  {
    type: "outline",
    points: [
      [0, 0],
      [30, 0],
      [0, 10],
    ],
  },
  {
    type: "corner",
    points: [
      [30, 0],
      [0, 0],
      [0, 10],
    ],
  },
  {
    type: "side",
    points: [
      [0, 0],
      [30, 0],
    ],
    text: "30 cm",
  },
  { type: "name", at: [0, 10], text: "$A$" },
  {
    type: "angle",
    points: [
      [0, 0],
      [30, 0],
      [0, 10],
    ],
    text: "$x°$",
  },
];

test("makes any drawing fit, with up at the top", () => {
  const drawing = layout(triangle);
  expectInside(drawing);
  expect(drawing.width).toBeLessThan(18);
  const [corner, right, top] = pointsOf(drawing.strokes[0].path);
  expect(right[0] - corner[0]).toBeCloseTo(13);
  expect(top[1]).toBeLessThan(corner[1]);
  // Only the scale is different, never the shape or the letters.
  const large = layout([
    {
      type: "outline",
      points: [
        [0, 0],
        [3000, 0],
        [0, 1000],
      ],
    },
  ]);
  const [a, b] = pointsOf(large.strokes[0].path);
  expect(b[0] - a[0]).toBeCloseTo(13);
  expect(layout(triangle, [26, 16]).labels[0].box).toEqual(
    drawing.labels[0].box,
  );
});

test("puts a label beside its line, on the right of the way", () => {
  const { strokes, labels } = layout(triangle);
  const [corner, right] = pointsOf(strokes[0].path);
  const [{ box, x, y }] = labels;
  expect(y - box.height).toBeGreaterThan(corner[1]);
  expect(x + box.width / 2).toBeCloseTo((corner[0] + right[0]) / 2);
});

test("fits everything that a server can send", () => {
  expectInside(
    layout([
      {
        type: "line",
        points: [
          [-5, 0],
          [5, 0],
        ],
        arrows: "both",
      },
      {
        type: "line",
        points: [
          [0, 0],
          [5, 3],
        ],
        look: "thick",
        arrows: "end",
      },
      {
        type: "line",
        points: [
          [-5, 2],
          [5, 2],
        ],
        look: "thin",
      },
      {
        type: "line",
        points: [
          [0, -5],
          [0, 5],
        ],
        look: "dashed",
      },
      {
        type: "shaded",
        loops: [
          [
            [-5, -5],
            [-1, -5],
            [-1, -1],
            [-5, -1],
          ],
          { center: [-3, -3], radius: 1 },
          { center: [3, 3], radius: 2, from: 0, to: 90 },
        ],
      },
      { type: "circle", center: [2, -2], radius: 3 },
      { type: "arc", center: [0, 0], radius: 4, from: 45, to: 200 },
      { type: "dot", at: [1, 1] },
      { type: "dot", at: [2, 0], open: true },
      {
        type: "marks",
        points: [
          [0, 0],
          [5, 3],
        ],
        count: 2,
      },
      { type: "name", at: [1, 1], text: "P", toward: 90 },
      { type: "text", at: [0, 0], text: "$\\frac{1}{2}$ of it" },
    ]),
  );
});

test("keeps an empty dot empty, and a grid out of the letters", () => {
  const line: Items[number] = {
    type: "line",
    points: [
      [0, 0],
      [10, 0],
    ],
  };
  const [whole] = layout([line]).strokes;
  const [cut] = layout([line, { type: "dot", at: [5, 0], open: true }]).strokes;
  expect(whole.path.match(/M/g)).toHaveLength(1);
  expect(cut.path.match(/M/g)).toHaveLength(2);
  const [behind] = layout([
    { ...line, look: "thin" },
    { type: "text", at: [5, 0], text: "5" },
  ]).strokes;
  expect(behind.path.match(/M/g)).toHaveLength(2);
});

test("refuses a sign that it can't draw", () => {
  expect(() =>
    layout([{ type: "text", at: [0, 0], text: "$\\unknown$" }]),
  ).toThrow();
});
