import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { titleCase } from "../scripts/title-case.js";

const files = ["app", "components"].flatMap((folder) =>
  fs
    .readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".tsx"))
    .map((file) => path.join(folder, file)),
);

const SENTENCES = [
  "The tutor is closed",
  "The tutor is off",
  "This link doesn’t work",
  "We can’t find this page",
];

const titlesIn = (file: string) => {
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  const titles: string[] = [];
  const read = (node: ts.Node, isTitle: boolean) => {
    if (ts.isJsxAttribute(node))
      isTitle = /^(title|action)$/.test(node.name.getText());
    else if (ts.isJsxElement(node))
      isTitle = /^(Button|Heading)$/.test(
        node.openingElement.tagName.getText(),
      );
    else if (
      ts.isTemplateExpression(node) ||
      (ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken)
    )
      return;
    else if (isTitle && (ts.isJsxText(node) || ts.isStringLiteral(node)))
      titles.push(node.text.replace(/\s+/g, " ").trim());
    ts.forEachChild(node, (child) => {
      read(child, isTitle);
    });
  };
  read(source, false);
  return titles.filter((title) => title && !SENTENCES.includes(title));
};

test("titles and buttons have capitals", () => {
  const titles = files.flatMap(titlesIn);
  expect(titles.length).toBeGreaterThan(100);
  expect(titles.filter((title) => title !== titleCase(title))).toEqual([]);
});

test.each([
  ["solve for x with two equations", "Solve for x with Two Equations"],
  ["slope-intercept form", "Slope-Intercept Form"],
  ["translation: a move", "Translation: A Move"],
  ["what is $n + a$ for?", "What Is $n + a$ For?"],
])("writes %s with capitals", (text, title) => {
  expect(titleCase(text)).toBe(title);
});
