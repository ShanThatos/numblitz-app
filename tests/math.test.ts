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
  ["$|x - 3| = 7$", "the absolute value of x − 3, = 7"],
  ["$2 \\times |-5|$", "2 × the absolute value of −5"],
  ["$||x| - 3|$", "the absolute value of the absolute value of x − 3"],
  ["$\\left|\\frac{1}{2}\\right|$", "the absolute value of 1 over 2"],
  ["$\\sqrt[3]{8} = 2$", "the cube root of 8 = 2"],
  ["$2,\\ \\underline{\\qquad},\\ 8$", "2, blank, 8"],
  ["What is $22072 \\pmod 9$?", "What is 22072 (mod 9)?"],
  ["$a \\equiv b \\pmod{x + 1}$", "a is congruent to b (mod x + 1)"],
  ["$\\angle ABC \\neq \\theta$", "angle ABC is not equal to theta"],
  ["$\\triangle ABC$", "triangle ABC"],
  ["$A \\cup B = \\{1, 2\\}$", "A union B = {1, 2}"],
  ["$A \\cap B = \\emptyset$", "A intersection B = the empty set"],
  ["$4 \\in A$", "4 is in A"],
  ["$B \\subset A$", "B is a subset of A"],
  ["$\\ln 5 + \\sin(x)$", "ln 5 + sin(x)"],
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
  "$|x - 3$",
  "$\\left|x\\right)$",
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
    "+ - = < > ( ) [ ] , ; . : ? ! / \\text{|} \\text{“} \\text{”} \\times \\div \\cdot \\pm \\dots \\cdots \\to \\leftarrow \\Rightarrow \\approx \\leq \\geq \\circ \\pi \\% \\$ \\&";
  expect(paths(signs, 400)).toHaveLength(signs.split(" ").length);
  expect(paths(signs, 700)).toHaveLength(signs.split(" ").length);
  expect(paths("35^\\circ", 400)).toHaveLength(3);
  expect(paths("7x", 700)).not.toEqual(paths("7x", 400));
});

test("draws bars as tall as what they hold, and the 3 of a cube root", () => {
  const box = (tex: string) => layoutTex(parseTex(tex) ?? [])[0];
  const line = (tex: string) =>
    box(tex).shapes.map(({ char = "line" }) => char);
  expect(line("|x|")).toEqual(["|", "x", "|"]);
  expect(box("|x|").height).toBeLessThan(1);
  const fraction = box("\\left|\\dfrac{1}{2}\\right|");
  expect(fraction.shapes.at(-1)?.height).toBeGreaterThan(1.5);
  expect(line("\\sqrt[3]{8}")).toEqual(["3", "√", "8", "line"]);
  expect(box("\\underline{\\qquad}").width).toBe(2);
});

test("gives a box the space of the sign or number that goes in it", () => {
  const box = (tex: string) => layoutTex(parseTex(tex) ?? [])[0];
  const width = (tex: string) => box(tex).width;
  const [one, blank] = [width("1"), width("\\square")];
  // The student picks <, > or =.
  expect(width("1 \\square 1") - 2 * one - blank).toBeCloseTo(2 * 0.2778);
  expect(width("1 \\square 1 = 1")).toBeCloseTo(
    width("1 + 1 = 1") - width("+") + blank,
  );
  expect(width("1 = \\square")).toBeCloseTo(width("1 = 1") - one + blank);
  expect(width("\\square 1")).toBeCloseTo(one + blank);
  expect(parseMathText("$1 + 4 \\square 7$")?.speech).toBe("1 + 4 blank 7");
  expect(toPlainText("$1 + 4 \\square 7$")).toBe("1 + 4 ___ 7");
});

test("writes absolute values, roots and blanks as people type them", () => {
  expect(toPlainText("$|x - 3| = 7$")).toBe("|x − 3| = 7");
  expect(toPlainText("$\\sqrt[3]{27} + \\sqrt{x + 1}$")).toBe("∛27 + √(x + 1)");
  expect(toPlainText("$1,\\ \\underline{\\qquad},\\ 9$")).toBe("1, ___, 9");
});

test.each([
  ["{3/5}", "$\\frac{3}{5}$"],
  ["14_5", "$14_{5}$"],
  ["and", "and"],
  ["MCM", "MCM"],
  ["(7! + 6!) ÷ 5!", "$(7! + 6!) ÷ 5!$"],
  ["√(6 + √(6 + …))", "$\\sqrt{6 + \\sqrt{6 + …}}$"],
  ["4.7 × 10⁴", "$4.7 × 10^{4}$"],
  ["√72 = 6√2", "$\\sqrt{72} = 6\\sqrt{2}$"],
  ["|x − 3| = 7", "$|x − 3| = 7$"],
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
  const stacked = "$\\dbinom{12}{3} = \\frac{12!}{3! \\times 9!}$";
  expect(parseMathText(stacked)?.speech).toContain("12 choose 3 =");
  expect(toPlainText("$\\binom{8}{3}$")).toBe("8 choose 3");
});

test("a matrix is drawn, read and written by its rows", () => {
  const line = "$A = \\begin{pmatrix} 3 & -5 \\\\ 2 & 7 \\end{pmatrix}$";
  expect(parseMathText(line)?.speech).toBe(
    "A = the matrix with row 1: 3, −5; row 2: 2, 7",
  );
  expect(toPlainText(line)).toBe("A = [3, −5; 2, 7]");
  // Rows of different lengths are a mistake.
  const uneven = "$\\begin{pmatrix} 3 & 5 \\\\ 2 \\end{pmatrix}$";
  expect(parseMathText(uneven)).toBeNull();
});

test("orders are read and written apart from choices", () => {
  expect(parseMathText("${}_8P_3 = 336$")?.speech).toContain("8 permute 3 =");
  expect(toPlainText("${}_8P_3$")).toBe("8P3");
});
