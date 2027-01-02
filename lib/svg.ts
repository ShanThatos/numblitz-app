import { Colors } from "~/lib/colors";
import { parse, XmlAST } from "react-native-svg";

const withTextDefaults = (node: XmlAST, fontFamily?: string): XmlAST => {
  if (node.tag === "text")
    node.props = {
      fontFamily,
      fontSize: "16",
      textAnchor: "middle",
      ...node.props,
    };
  for (const child of node.children)
    if (typeof child !== "string") withTextDefaults(child, fontFamily);
  return node;
};

/** Reads a picture of a topic: `children` for the screen, `nodes` for paper. */
export const readSvg = (svg: string, colors: Colors, fontFamily?: string) => {
  const colored = svg.replace(/var\(--(\w+)\)/g, (_, name: string) => {
    if (!(name in colors)) throw new Error(`no color ${name}`);
    return colors[name as keyof Colors];
  });
  let nodes: XmlAST["children"] = [];
  const root = parse(colored, (node) => {
    nodes = node.children;
    return withTextDefaults(node, fontFamily);
  });
  if (!root) throw new Error("no picture in the SVG");
  const { viewBox, ariaLabel } = root.props as Record<string, string>;
  const [, , width, height] = viewBox.split(" ").map(Number);
  return { width, height, label: ariaLabel, children: root.children, nodes };
};
