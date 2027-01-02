import * as z from "zod/mini";

const Point = z.tuple([z.number(), z.number()]);
const Loop = z.union([
  z.array(Point),
  z.object({
    center: Point,
    radius: z.number(),
    from: z.optional(z.number()),
    to: z.optional(z.number()),
  }),
]);

const FigureColor = z.enum(["red", "blue", "green", "gold", "gray"]);
export type FigureColor = z.infer<typeof FigureColor>;

const color = z.optional(FigureColor);
const Item = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("line"),
    points: z.array(Point),
    look: z.optional(z.enum(["thin", "thick", "dashed"])),
    arrows: z.optional(z.enum(["end", "both"])),
    color,
  }),
  z.object({ type: z.literal("outline"), points: z.array(Point), color }),
  z.object({ type: z.literal("shaded"), loops: z.array(Loop), color }),
  z.object({
    type: z.literal("circle"),
    center: Point,
    radius: z.number(),
    color,
  }),
  z.object({
    type: z.literal("arc"),
    center: Point,
    radius: z.number(),
    from: z.number(),
    to: z.number(),
    color,
  }),
  z.object({
    type: z.literal("dot"),
    at: Point,
    open: z.optional(z.literal(true)),
    color,
  }),
  z.object({ type: z.literal("corner"), points: z.array(Point), color }),
  z.object({
    type: z.literal("angle"),
    points: z.array(Point),
    text: z.string(),
    radius: z.optional(z.number()),
    color,
  }),
  z.object({
    type: z.literal("marks"),
    points: z.array(Point),
    count: z.number(),
    color,
  }),
  z.object({
    type: z.literal("side"),
    points: z.array(Point),
    text: z.string(),
    color,
  }),
  z.object({
    type: z.literal("name"),
    at: Point,
    text: z.string(),
    toward: z.optional(z.number()),
    color,
  }),
  z.object({ type: z.literal("text"), at: Point, text: z.string(), color }),
]);

export const Figure = z.object({
  about: z.string(),
  items: z.array(Item),
  size: z.optional(Point),
});
export type Figure = z.infer<typeof Figure>;

/**
 * Raise it together with `FIGURES` on the server when there is a new kind of
 * item.
 */
export const FIGURES = 1;
