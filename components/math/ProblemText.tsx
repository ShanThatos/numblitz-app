import { mathWidth } from "~/lib/math";
import { MathText, MathTextProps } from "./MathText";

interface ProblemTextProps extends Omit<MathTextProps, "size"> {
  /** A size, or one that depends on how many times wider than high it is. */
  size: number | ((width: number) => number);
}

/** A problem or an answer from the server. */
export function ProblemText({ children, size, ...props }: ProblemTextProps) {
  // Answers that are only a number come without dollar signs.
  const source = /^[-−\d.,:/%]+$/.test(children) ? `$${children}$` : children;
  return (
    <MathText
      {...props}
      size={typeof size === "number" ? size : size(mathWidth(source))}
    >
      {source}
    </MathText>
  );
}
