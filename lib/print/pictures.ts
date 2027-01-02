import { readSvg } from "~/lib/svg";
import { tileColors } from "~/lib/theme";
import { XmlAST } from "react-native-svg";
import { circlePath, rectPath, toCurves } from "./outlines";
import { Paint, Pdf } from "./pdf";
import { draw, SANS, typeset } from "./typeset";

type Piece = (pdf: Pdf, x: number, y: number, scale: number) => void;

const OUTLINE = 0.45;
const GRAYS: Partial<Record<string, number>> = {
  "#121014": 0,
  "#54261c": 0.3,
  "#9c503e": 0.5,
  "#d8735a": 0.68,
  "#e49d8e": 0.88,
  "#fbddd6": 0.88,
  "#fff": 1,
  "#ffffff": 1,
};

const grayOf = (color: string) => {
  const gray = GRAYS[color.toLowerCase()];
  if (gray === undefined) throw new Error(`no gray for ${color}`);
  return gray;
};

interface ShapeProps {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
}

const paintOf = (
  { fill = "#121014", stroke, strokeWidth = 1, strokeDasharray }: ShapeProps,
  isOnGray = false,
): Paint => {
  const paint: Paint = {
    ...(fill !== "none" && { fill: grayOf(fill) }),
    ...(stroke && {
      stroke: Math.min(isOnGray ? 1 : 0.62, grayOf(stroke)),
      width: strokeWidth,
    }),
    ...(strokeDasharray && { dash: strokeDasharray.split(" ").map(Number) }),
  };
  return paint.fill !== undefined &&
    paint.fill > 0.85 &&
    paint.stroke === undefined
    ? { ...paint, stroke: OUTLINE, width: 1.2 }
    : paint;
};

const shape =
  (path: string, props: ShapeProps, isOnGray = false): Piece =>
  (pdf, x, y, scale) => {
    pdf.path(path, { x, y, scale }, paintOf(props, isOnGray));
  };

const ALIGN = { start: "left", middle: "center", end: "right" } as const;

const text =
  (
    words: string,
    at: number,
    baseline: number,
    size: number,
    gray = 0,
    anchor: keyof typeof ALIGN = "middle",
  ): Piece =>
  (pdf, x, y, scale) => {
    const block = typeset(words, {
      size: size * scale,
      width: 999,
      weight: 700,
      font: SANS,
    });
    draw(
      pdf,
      block,
      x + at * scale,
      y + baseline * scale - block.baseline,
      ALIGN[anchor],
      gray,
    );
  };

type Nodes = XmlAST["children"];

const readMove = (transform = "") => {
  const found = /^translate\(([-\d.]+)[ ,]+([-\d.]+)\)$/.exec(transform);
  if (transform && !found) throw new Error(`no ${transform} on paper`);
  return found ? [Number(found[1]), Number(found[2])] : [0, 0];
};

const readPieces = (nodes: Nodes, isOnGray: boolean): Piece[] =>
  nodes.flatMap((node): Piece[] => {
    if (typeof node === "string") return [];
    const props = node.props as Record<string, string>;
    const number = (name: string) => Number(props[name] ?? 0);
    const look = {
      ...props,
      strokeWidth: props.strokeWidth ? number("strokeWidth") : undefined,
    };
    switch (node.tag) {
      case "g": {
        const [right, down] = readMove(props.transform);
        const pieces = readPieces(node.children, isOnGray);
        return pieces.map((piece) => (pdf, x, y, scale) => {
          piece(pdf, x + right * scale, y + down * scale, scale);
        });
      }
      case "text":
        return [
          text(
            node.children.filter((x) => typeof x === "string").join(""),
            number("x"),
            number("y"),
            number("fontSize"),
            props.fill ? grayOf(props.fill) : 0,
            props.textAnchor as keyof typeof ALIGN,
          ),
        ];
      case "rect": {
        const [width, height] = [number("width"), number("height")];
        return [
          shape(
            rectPath(number("x"), number("y"), width, height, number("rx")),
            look,
          ),
        ];
      }
      case "circle":
        return [
          shape(circlePath(number("cx"), number("cy"), number("r")), look),
        ];
      case "path":
        return [shape(toCurves(props.d), look, isOnGray)];
      case "polygon": {
        const corners = props.points
          .split(" ")
          .map((point) => point.replace(",", " "));
        return [shape(`M${corners.join("L")}Z`, look)];
      }
      default:
        throw new Error(`paper doesn't know <${node.tag}>`);
    }
  });

const hasGrayCircle = (nodes: Nodes): boolean =>
  nodes.some((node) => {
    if (typeof node === "string") return false;
    const { fill, r } = node.props as { fill?: string; r?: string };
    if (node.tag === "circle")
      return (
        Number(r) > 20 && !!fill && fill !== "none" && grayOf(fill) === 0.68
      );
    return hasGrayCircle(node.children);
  });

export const paperSvg = (svg: string) => {
  const { width, height, nodes } = readSvg(svg, tileColors);
  const pieces = readPieces(nodes, hasGrayCircle(nodes));
  const drawAll: Piece = (...at) => {
    for (const piece of pieces) piece(...at);
  };
  return { width, height, draw: drawAll };
};
