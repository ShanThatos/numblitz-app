import { fromNotation } from "~/lib/math";
import { MathText, MathTextProps } from "./MathText";

interface MathsProps extends MathTextProps {
  /** For sentences: a number on its own is drawn as a word. */
  prose?: boolean;
}

/** Maths in our short notation, such as 4{2/5} × 3 or 12^2. */
export const Maths = ({ children, prose, ...props }: MathsProps) => (
  <MathText {...props}>{fromNotation(children, prose)}</MathText>
);
