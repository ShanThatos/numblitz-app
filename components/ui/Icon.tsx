import { styled } from "nativewind";

import type { LucideIcon, LucideProps } from "lucide-react-native";

interface IconProps extends LucideProps {
  as: LucideIcon;
}

/** An icon in the color of a class, such as `text-soft`. */
export const Icon = styled(
  ({ as: Shape, ...props }: IconProps) => <Shape {...props} />,
  { className: { target: "style", nativeStyleMapping: { color: "color" } } },
);
