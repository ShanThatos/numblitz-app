import { Drawing } from "~/lib/figure/layout";
import { Box, SLANT } from "~/lib/latex/layout";

/**
 * Writes PDF files that have only text, formulas, lines and drawings, in black and gray. The
 * characters are the outlines that `lib/latex` draws, so paper looks like the
 * screen, and the text can still be searched and copied.
 *
 * Lengths are in points, 1/72 of an inch, and y is the distance from the top.
 */
export const PAGE = { width: 612, height: 792 };

/** In a PDF, a font has at most 256 characters. */
const FONT_SIZE = 200;
const FIRST_CODE = 32;
/** Letters that lean do so around this height, as in `toPath`. */
const SLANT_FROM = 0.26;

const num = (value: number) => (Math.round(value * 1000) / 1000).toString();
const nums = (...values: number[]) => values.map(num).join(" ");
const hex = (code: number, digits: number) =>
  code.toString(16).padStart(digits, "0").toUpperCase();

/** How many numbers each command of an outline takes. */
const TAKES: Record<string, number> = { M: 2, L: 2, Q: 4, C: 6, Z: 0 };

/** An outline, as PDF commands, and the corners of a rectangle around it. */
const readOutline = (path: string) => {
  const xs: number[] = [];
  const ys: number[] = [];
  let [x, y] = [0, 0];
  const commands = [...path.matchAll(/([a-z])([^a-z]*)/gi)].map(
    ([, name, text]) => {
      const points = (text.match(/-?[\d.]+/g) ?? []).map(Number);
      // Some viewers guess what a wrong command means, and others draw nonsense.
      if (points.length !== TAKES[name])
        throw new Error(`can't draw ${name}${text}: use toCurves first`);
      xs.push(...points.filter((_, i) => i % 2 === 0));
      ys.push(...points.filter((_, i) => i % 2 === 1));
      const [startX, startY] = [x, y];
      if (points.length) [x, y] = points.slice(-2);
      switch (name) {
        case "M":
          return `${nums(...points)} m`;
        case "L":
          return `${nums(...points)} l`;
        case "C":
          return `${nums(...points)} c`;
        case "Q": {
          // PDF has only curves with two control points.
          const [cx, cy] = points;
          const toward = (from: number, control: number) =>
            from + ((control - from) * 2) / 3;
          return `${nums(
            toward(startX, cx),
            toward(startY, cy),
            toward(x, cx),
            toward(y, cy),
            x,
            y,
          )} c`;
        }
        default:
          return "h";
      }
    },
  );
  return {
    commands: commands.join(" "),
    corners: [
      Math.min(...xs),
      Math.min(...ys),
      Math.max(...xs),
      Math.max(...ys),
    ],
  };
};

/** 0 is black and 1 is white. Without a gray, that part isn't painted. */
export interface Paint {
  fill?: number;
  stroke?: number;
  width?: number;
  dash?: number[];
}

interface Glyph {
  char: string;
  width: number;
  path: string;
}

export class Pdf {
  private pages: string[][] = [];
  private current = -1;
  private glyphs: Glyph[] = [];
  /** Where each outline is in `glyphs`. */
  private found = new Map<string, number>();

  constructor(private title: string) {}

  addPage() {
    this.current = this.pages.push([]) - 1;
  }

  get count() {
    return this.pages.length;
  }

  /** Back to an earlier page, counted from 0, such as for its number. */
  goTo(page: number) {
    this.current = page;
  }

  /** On the current page, as everything below. */
  private write(command: string) {
    this.pages[this.current].push(command);
  }

  /** Everything that `drawIt` draws gets this much larger or smaller, and so do its places. */
  scaled(scale: number, drawIt: () => void) {
    this.write(
      `q ${nums(scale, 0, 0, scale, 0, PAGE.height * (1 - scale))} cm`,
    );
    drawIt();
    this.write("Q");
  }

  private glyph(glyph: Glyph) {
    const key = glyph.char + glyph.path;
    const known = this.found.get(key);
    if (known !== undefined) return known;
    this.found.set(key, this.glyphs.length);
    return this.glyphs.push(glyph) - 1;
  }

  /** `y` is where the baseline is. `gray` is 0 for black and 1 for white. */
  box(box: Box, x: number, y: number, size: number, gray = 0) {
    if (gray) this.write(`q ${num(gray)} g`);
    this.shapes(box, x, y, size);
    if (gray) this.write("Q");
  }

  private shapes(box: Box, x: number, y: number, size: number) {
    for (const shape of box.shapes) {
      const scale = shape.scale * size;
      const left = x + shape.x * size;
      const bottom = PAGE.height - y + shape.y * size;
      if (shape.char === undefined) {
        const matrix = nums(scale / 1000, 0, 0, scale / 1000, left, bottom);
        const { commands } = readOutline(shape.path);
        this.write(`q ${matrix} cm ${commands} f Q`);
        continue;
      }
      const index = this.glyph({
        char: shape.char,
        width: Math.round((shape.width / shape.scale) * 1000),
        path: shape.path,
      });
      const slant = shape.slanted ? SLANT : 0;
      const matrix = nums(
        scale,
        0,
        slant * scale,
        scale,
        left - slant * SLANT_FROM * scale,
        bottom,
      );
      const font = Math.floor(index / FONT_SIZE).toString();
      const code = hex(FIRST_CODE + (index % FONT_SIZE), 2);
      this.write(`BT /F${font} 1 Tf ${matrix} Tm <${code}> Tj ET`);
    }
  }

  /** `y` is its upper edge, and `size` the size of its text. */
  drawing({ strokes, labels }: Drawing, x: number, y: number, size: number) {
    // Upside down, because y goes down in the drawing.
    const matrix = nums(size, 0, 0, -size, x, PAGE.height - y);
    for (const { path, width, dash, ink } of strokes) {
      const { commands } = readOutline(path);
      const gray = { line: 0, faint: 0.6, shade: 0.78 }[ink];
      const dashes = dash ? `[${nums(dash, dash * 0.8)}] 0 d` : "";
      const paint = width
        ? `${num(gray)} G ${num(width)} w 1 j ${dashes} ${commands} S`
        : `${num(gray)} g ${commands} f*`;
      this.write(`q ${matrix} cm ${paint} Q`);
    }
    for (const { box, x: left, y: baseline } of labels)
      this.box(box, x + left * size, y + baseline * size, size);
  }

  /** An outline with only M, L, Q, C and Z. `x` and `y` are where its own 0, 0 goes. */
  path(
    path: string,
    { x, y, scale }: { x: number; y: number; scale: number },
    { fill, stroke, width = 1, dash }: Paint,
  ) {
    if (fill === undefined && stroke === undefined) return;
    // Upside down, because y goes down here.
    const matrix = nums(scale, 0, 0, -scale, x, PAGE.height - y);
    const paint = [
      fill === undefined ? "" : `${num(fill)} g`,
      stroke === undefined
        ? ""
        : `${num(stroke)} G ${num(width)} w 1 j 1 J [${dash ? nums(...dash) : ""}] 0 d`,
    ].join(" ");
    const end = stroke === undefined ? "f*" : fill === undefined ? "S" : "B*";
    this.write(
      `q ${matrix} cm ${paint} ${readOutline(path).commands} ${end} Q`,
    );
  }

  /** A filled rectangle. */
  shade(x: number, y: number, width: number, height: number, gray: number) {
    const area = nums(x, PAGE.height - y, width, -height);
    this.write(`q ${num(gray)} g ${area} re f Q`);
  }

  line(x: number, y: number, width: number, thickness = 0.7) {
    this.write(`${nums(x, PAGE.height - y, width, -thickness)} re f`);
  }

  /** Upright. */
  rule(x: number, y: number, height: number, thickness = 0.7) {
    this.write(`${nums(x, PAGE.height - y, thickness, -height)} re f`);
  }

  frame(x: number, y: number, width: number, height: number, thickness = 0.7) {
    this.write(
      `${num(thickness)} w ${nums(x, PAGE.height - y, width, -height)} re S`,
    );
  }

  /** The whole file. It has only ASCII characters. */
  toString() {
    const objects: string[] = [];
    const add = (object: string) => objects.push(object);
    const stream = (text: string) =>
      `<< /Length ${text.length.toString()} >>\nstream\n${text}\nendstream`;
    const ref = (id: number) => `${id.toString()} 0 R`;

    // Filled in below, when the pages are known.
    const catalog = add("");
    const tree = add("");
    const info = add(
      `<< /Title <FEFF${Array.from(this.title, (char) => hex(char.charCodeAt(0), 4)).join("")}> /Producer (NumBlitz) >>`,
    );

    const fonts: string[] = [];
    for (let i = 0; i < this.glyphs.length; i += FONT_SIZE) {
      const glyphs = this.glyphs.slice(i, i + FONT_SIZE);
      const names = glyphs.map((_, j) => `/g${j.toString()}`);
      const drawings = glyphs.map(({ width, path }) => {
        const { commands, corners } = readOutline(path);
        return add(stream(`${nums(width, 0, ...corners)} d1 ${commands} f`));
      });
      const characters = glyphs.map(
        ({ char }, j) =>
          `<${hex(FIRST_CODE + j, 2)}> <${hex(char.charCodeAt(0), 4)}>`,
      );
      const blocks: string[] = [];
      // At most 100 lines for each block.
      for (let j = 0; j < characters.length; j += 100) {
        const block = characters.slice(j, j + 100);
        blocks.push(
          `${block.length.toString()} beginbfchar\n${block.join("\n")}\nendbfchar`,
        );
      }
      const unicode = add(
        stream(
          [
            "/CIDInit /ProcSet findresource begin 12 dict begin begincmap",
            "/CMapName /Characters def /CMapType 2 def",
            "1 begincodespacerange <00> <FF> endcodespacerange",
            ...blocks,
            "endcmap CMapName currentdict /CMap defineresource pop end end",
          ].join("\n"),
        ),
      );
      const font = add(
        [
          "<< /Type /Font /Subtype /Type3 /FontMatrix [0.001 0 0 0.001 0 0]",
          "/FontBBox [0 0 0 0] /Resources << >>",
          `/CharProcs << ${names.map((name, j) => `${name} ${ref(drawings[j])}`).join(" ")} >>`,
          `/Encoding << /Type /Encoding /Differences [${FIRST_CODE.toString()} ${names.join(" ")}] >>`,
          `/FirstChar ${FIRST_CODE.toString()} /LastChar ${(FIRST_CODE + glyphs.length - 1).toString()}`,
          `/Widths [${nums(...glyphs.map(({ width }) => width))}]`,
          `/ToUnicode ${ref(unicode)} >>`,
        ].join("\n"),
      );
      fonts.push(`/F${fonts.length.toString()} ${ref(font)}`);
    }

    const pages = this.pages.map((commands) => {
      const content = add(stream(commands.join("\n")));
      return add(
        `<< /Type /Page /Parent ${ref(tree)} /MediaBox [0 0 ${nums(PAGE.width, PAGE.height)}] /Resources << /Font << ${fonts.join(" ")} >> >> /Contents ${ref(content)} >>`,
      );
    });
    objects[catalog - 1] =
      `<< /Type /Catalog /Pages ${ref(tree)} /Lang (en-US) /ViewerPreferences << /DisplayDocTitle true >> >>`;
    objects[tree - 1] =
      `<< /Type /Pages /Kids [${pages.map(ref).join(" ")}] /Count ${pages.length.toString()} >>`;

    let file = "%PDF-1.7\n";
    const starts = objects.map((object, i) => {
      const start = file.length;
      file += `${(i + 1).toString()} 0 obj\n${object}\nendobj\n`;
      return start;
    });
    const count = (objects.length + 1).toString();
    const table = starts.map(
      (x) => `${x.toString().padStart(10, "0")} 00000 n `,
    );
    return `${file}xref\n0 ${count}\n0000000000 65535 f \n${table.join("\n")}\ntrailer\n<< /Size ${count} /Root ${ref(catalog)} /Info ${ref(info)} >>\nstartxref\n${file.length.toString()}\n%%EOF\n`;
  }
}
