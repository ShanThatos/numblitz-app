import { fontFamily } from "~/components/ui/Text";
import { readSvg } from "~/lib/svg";
import { useColors } from "~/lib/theme";
import { View } from "react-native";
import Svg from "react-native-svg";

export const SvgPicture = ({ svg }: { svg: string }) => {
  const { width, height, label, children } = readSvg(
    svg,
    useColors(),
    fontFamily(700),
  );
  return (
    <View role="img" aria-label={label} className="self-center">
      <Svg
        width={width}
        height={height}
        viewBox={`0 0 ${width.toString()} ${height.toString()}`}
        style={{ maxWidth: "100%" }}
      >
        {children}
      </Svg>
    </View>
  );
};
