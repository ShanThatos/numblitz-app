import { decimalOf, percentOf } from "~/lib/decimals";
import { parseLatex, parseNotation, toSpeech } from "~/lib/math";

const spoken = (source: string) => {
  const nodes = parseLatex(source);
  return nodes && toSpeech(nodes);
};

test.each([
  ["$2 + 3 =$", "2 + 3 ="],
  ["$3\\frac{1}{2} \\times 4$", "3 1 over 2 × 4"],
  ["$-7 - 2$", "−7 − 2"],
  ["$12^2$", "12 to the power 2"],
  ["$243_{5} =$", "243 base 5 ="],
  ["$0.\\overline{36}$", "0.36 repeating"],
  ["What is $15\\%$ of 40?", "What is 15% of 40?"],
])("reads %s", (source, expected) => {
  expect(spoken(source)).toBe(expected);
});

test.each(["$\\sqrt{2}$", "$1 + 2", "<b>B</b> $2$", "$x_$"])(
  "leaves %s to KaTeX",
  (source) => {
    expect(parseLatex(source)).toBeNull();
  },
);

test("reads the notation of the explanations", () => {
  expect(parseNotation("{3/5} + x^2 = 14_5 {.1~6}")).toEqual([
    {
      type: "frac",
      top: [{ type: "text", text: "3" }],
      bottom: [{ type: "text", text: "5" }],
    },
    { type: "text", text: " + x" },
    { type: "sup", text: "2" },
    { type: "text", text: " = 14" },
    { type: "sub", text: "5" },
    { type: "text", text: " " },
    { type: "text", text: ".1" },
    { type: "over", text: "6" },
  ]);
});

test.each([
  [1, 8, ".125", "12{1/2}%"],
  [1, 6, "{.1~6}", "16{2/3}%"],
  [2, 7, "{.~285714}", "28{4/7}%"],
  [3, 4, ".75", "75%"],
])("%i/%i as a decimal and a percent", (top, bottom, decimal, percent) => {
  expect(decimalOf(top, bottom)).toBe(decimal);
  expect(percentOf(top, bottom)).toBe(percent);
});
