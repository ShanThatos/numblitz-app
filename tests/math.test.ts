import { execFileSync } from "node:child_process";
import { decimalOf, percentOf } from "~/lib/decimals";
import { layoutTex, toPath } from "~/lib/latex/layout";
import { parseTex } from "~/lib/latex/parse";
import {
  fromNotation,
  mathWidth,
  parseMathText,
  toPlainText,
} from "~/lib/math";

test.each([
  ["$2 + 3 =$", "2 + 3 ="],
  ["$-7 - 2$", "−7 − 2"],
  ["$243_{5} =$", "243 base 5 ="],
  ["What is $15\\%$ of 40?", "What is 15% of 40?"],
  ["What is $22072 \\pmod 9$?", "What is 22072 (mod 9)?"],
])("reads %s aloud", (source, expected) => {
  expect(parseMathText(source)?.speech).toBe(expected);
});

test.each(["$\\sqrt{2}$", "$\\boxed{1} + \\underline{\\frac{3}{4}}$", "$x^2$"])(
  "draws %s",
  (source) => {
    expect(parseMathText(source)).not.toBeNull();
    expect(mathWidth(source)).toBeGreaterThan(0);
  },
);

test.each([
  "$1 + 2",
  "<b>B</b> $2$",
  "$x_$",
  "$\\begin{matrix}1\\end{matrix}$",
])("leaves %s to KaTeX", (source) => {
  expect(parseMathText(source)).toBeNull();
});

test("breaks a long formula only where it is allowed to", () => {
  const boxes = (tex: string) => layoutTex(parseTex(tex) ?? []);
  expect(boxes("1 + 2")).toHaveLength(1);
  expect(boxes("(1 + 2 + 3 + 4 + 5 + 6)")).toHaveLength(1);
  expect(boxes("100 + 200 + 300 + 400 = 1000").length).toBeGreaterThan(1);
  expect(toPath(boxes("1")[0].shapes, 1)).toMatch(/^M/);
});

test("has an outline for every sign, and heavier ones for bold", () => {
  const paths = (tex: string, weight: 400 | 700) =>
    layoutTex(parseTex(tex) ?? [], weight, Infinity)[0].shapes.map(
      ({ path }) => path,
    );
  const signs =
    "+ - = < > ( ) [ ] , ; . : ? ! / \\times \\div \\cdot \\pm \\dots \\cdots \\to \\leftarrow \\Rightarrow \\approx \\leq \\geq \\circ \\pi \\% \\$ \\&";
  expect(paths(signs, 400)).toHaveLength(signs.split(" ").length);
  expect(paths(signs, 700)).toHaveLength(signs.split(" ").length);
  expect(paths("35^\\circ", 400)).toHaveLength(3);
  expect(paths("7x", 700)).not.toEqual(paths("7x", 400));
});

test.each([
  ["{3/5}", "$\\frac{3}{5}$"],
  ["14_5", "$14_{5}$"],
  ["and", "and"],
  ["MCM", "MCM"],
  ["(7! + 6!) ÷ 5!", "$(7! + 6!) ÷ 5!$"],
  ["√72 = 6√2", "$\\sqrt{72} = 6\\sqrt{2}$"],
])("turns the short notation %s into LaTeX", (source, expected) => {
  expect(fromNotation(source)).toBe(expected);
});

test("keeps numbers in a sentence as words", () => {
  expect(fromNotation("Add 32.", true)).toBe("Add 32.");
  expect(fromNotation("Find 10% first.", true)).toBe("Find 10% first.");
});

test("every explanation can be drawn, and its math is right", () => {
  const output = execFileSync("node", ["scripts/lessons.js"]).toString();
  expect(output).toMatch(/ 0 problems/);
}, 60000);

test.each([
  [1, 8, ".125", "12{1/2}%"],
  [1, 6, "{.1~6}", "16{2/3}%"],
  [2, 7, "{.~285714}", "28{4/7}%"],
  [3, 4, ".75", "75%"],
])("%i/%i as a decimal and a percent", (top, bottom, decimal, percent) => {
  expect(decimalOf(top, bottom)).toBe(decimal);
  expect(percentOf(top, bottom)).toBe(percent);
});

test("n choose k is read and written the way people say it", () => {
  const line = "${}_{12}C_3 = \\frac{12!}{3! \\times 9!}$";
  expect(parseMathText(line)?.speech).toContain("12 choose 3 =");
  expect(toPlainText("${}_8C_3$")).toBe("8C3");
});
