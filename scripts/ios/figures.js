// Drawings for the general math tests of the app under test: every kind of thing
// that the function `problems` can draw and the app must show. Made up, like the
// questions beside them. The simulated iPhone draws them with other code than a
// browser does.
const line = (points, more) => ({ type: "line", points, ...more });
const text = (at, words) => ({ type: "text", at, text: words });
const beside = (at, words, toward) => ({
  ...text(at, words),
  type: "name",
  toward,
});
const around = (degrees, away) => {
  const turn = ((90 - degrees) * Math.PI) / 180;
  return [Math.cos(turn) * away, Math.sin(turn) * away];
};

const bars = [
  ["Ann", 3],
  ["Bo", 5],
  ["Cy", 2],
].map(([name, height], i) => {
  const [left, right] = [0.6 + i * 2.5, 1.9 + i * 2.5];
  const points = [
    [left, 0],
    [right, 0],
    [right, height],
    [left, height],
  ];
  return [
    { type: "shaded", loops: [points] },
    { type: "outline", points },
    beside([(left + right) / 2, 0], name, 270),
  ];
});

const BAR_GRAPH = {
  size: [10, 7],
  about: 'A bar graph with the title "Goals". Ann: 3, Bo: 5, Cy: 2.',
  items: [
    text([3.75, 6.2], "Goals"),
    ...[1, 2, 3, 4, 5].flatMap((y) => [
      line(
        [
          [0, y],
          [7.5, y],
        ],
        { look: "thin" },
      ),
      beside([0, y], `$${y}$`, 180),
    ]),
    ...bars.flat(),
    line([
      [0, 5.4],
      [0, 0],
      [7.5, 0],
    ]),
  ],
};

const CLOCK = {
  size: [8.4, 8.4],
  about:
    "A clock with two hands. The short hand is just after the 2, and the long hand points at the 2.",
  items: [
    { type: "circle", center: [0, 0], radius: 10 },
    ...Array.from({ length: 12 }, (_, i) => i + 1).flatMap((hour) => [
      line([around(hour * 30, 9.3), around(hour * 30, 10)]),
      text(around(hour * 30, 7.6), `$${hour}$`),
    ]),
    line([[0, 0], around(65, 3.6)], { look: "thick" }),
    line([[0, 0], around(60, 5.9)]),
    { type: "dot", at: [0, 0] },
  ],
};

const ANGLES = {
  about:
    "Two rays with arrows from one point, with an angle of $50^\\circ$ between them. Beside them is half of a circle, and an open dot.",
  items: [
    line(
      [
        [0, 0],
        [7, 0],
      ],
      { arrows: "end" },
    ),
    line(
      [
        [0, 0],
        [4.5, 5.363],
      ],
      { arrows: "end" },
    ),
    {
      type: "angle",
      points: [
        [7, 0],
        [0, 0],
        [4.5, 5.363],
      ],
      text: "$50^\\circ$",
    },
    { type: "arc", center: [10, 0], radius: 2, from: 0, to: 180 },
    line(
      [
        [8, 0],
        [12, 0],
      ],
      { look: "dashed" },
    ),
    {
      type: "marks",
      points: [
        [8, 0],
        [10, 0],
      ],
      count: 2,
    },
    { type: "dot", at: [10, 0], open: true },
  ],
};

module.exports = { BAR_GRAPH, CLOCK, ANGLES };
