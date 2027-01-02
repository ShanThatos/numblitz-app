import { fontFamily } from "~/components/ui/Text";
import { Colors } from "~/lib/colors";
import { useColors } from "~/lib/theme";
import { parse, XmlAST } from "react-native-svg";
import { Picture } from "./drawing";

const withTextDefaults = (node: XmlAST): XmlAST => {
  if (node.tag === "text")
    node.props = {
      fontFamily: fontFamily(700),
      fontSize: "16",
      textAnchor: "middle",
      ...node.props,
    };
  for (const child of node.children)
    if (typeof child !== "string") withTextDefaults(child);
  return node;
};

export const readSvg = (svg: string, colors: Colors) => {
  const colored = svg.replace(/var\(--(\w+)\)/g, (_, name: string) => {
    if (!(name in colors)) throw new Error(`no color ${name}`);
    return colors[name as keyof Colors];
  });
  const root = parse(colored, withTextDefaults);
  if (!root) throw new Error("no picture in the SVG");
  const { viewBox, ariaLabel } = root.props as Record<string, string>;
  const [, , width, height] = viewBox.split(" ").map(Number);
  return { width, height, label: ariaLabel, children: root.children };
};

export const SvgPicture = ({ svg }: { svg: string }) => (
  <Picture {...readSvg(svg, useColors())} />
);
