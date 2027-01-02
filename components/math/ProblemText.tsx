import { mathWidth } from "~/lib/math";
import { MathText, MathTextProps } from "./MathText";

interface ProblemTextProps extends Omit<MathTextProps, "size"> {
  size: number | ((width: number) => number);
}

export function ProblemText({ children, size, ...props }: ProblemTextProps) {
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
