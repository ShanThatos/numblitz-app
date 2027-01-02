import { fromNotation } from "~/lib/math";
import { MathText, MathTextProps } from "./MathText";

interface MathsProps extends MathTextProps {
  prose?: boolean;
}

export const Maths = ({ children, prose, ...props }: MathsProps) => (
  <MathText {...props}>{fromNotation(children, prose)}</MathText>
);
