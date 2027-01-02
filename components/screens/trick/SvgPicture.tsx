import { fontFamily } from "~/components/ui/Text";
import { Colors } from "~/lib/colors";
import { layoutTex, toPath } from "~/lib/latex/layout";
import { parseTex } from "~/lib/latex/parse";
import { useColors } from "~/lib/theme";
import { parse, Path, XmlAST } from "react-native-svg";
import { Picture } from "./drawing";

/** A text that is one formula between dollar signs becomes its drawing. */
const withFormula = (node: XmlAST) => {
  const [text] = node.children;
  const [, tex] = /^\$(.+)\$$/.exec(typeof text === "string" ? text : "") ?? [];
  const box = tex && layoutTex(parseTex(tex) ?? [], 700, Infinity)[0];
  if (!box) return;
  const { x, y, fontSize, ...props } = node.props as Record<string, string>;
  const size = Number(fontSize);
  const left = Number(x) - (box.width * size) / 2;
  const top = Number(y) - box.height * size;
  node.tag = "path";
  node.Tag = Path as unknown as typeof node.Tag;
  node.props = {
    id: props.id,
    fill: props.fill,
    opacity: props.opacity,
    d: toPath(box.shapes, box.height),
    transform: `translate(${left.toFixed(2)} ${top.toFixed(2)}) scale(${(size / 1000).toString()})`,
  };
  node.children = [];
};

const withTextDefaults = (node: XmlAST): XmlAST => {
  if (node.tag === "text")
    node.props = {
      fontFamily: fontFamily(700),
      fontSize: "16",
      textAnchor: "middle",
      ...node.props,
    };
  if (node.tag === "text") withFormula(node);
  for (const child of node.children)
    if (typeof child !== "string") withTextDefaults(child);
  return node;
};

export const withColors = (text: string, colors: Colors) =>
  text.replace(/var\(--(\w+)\)/g, (_, name: string) => {
    if (!(name in colors)) throw new Error(`no color ${name}`);
    return colors[name as keyof Colors];
  });

export const readSvg = (svg: string, colors: Colors) => {
  const root = parse(withColors(svg, colors), withTextDefaults);
  if (!root) throw new Error("no picture in the SVG");
  const { viewBox, ariaLabel } = root.props as Record<string, string>;
  const [, , width, height] = viewBox.split(" ").map(Number);
  return { width, height, label: ariaLabel, children: root.children };
};

export const SvgPicture = ({ svg }: { svg: string }) => (
  <Picture {...readSvg(svg, useColors())} />
);
