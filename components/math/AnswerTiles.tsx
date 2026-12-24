import { useColors } from "~/lib/theme";
import { AnswerTile } from "~/lib/trickPage";
import { View } from "react-native";
import { Maths } from "./Maths";

/** The digits of an answer, with the newest ones filled in. */
export function AnswerTiles({
  tiles,
  size,
  color,
  background,
}: {
  tiles: AnswerTile[];
  size: number;
  color?: string;
  background?: string;
}) {
  const colors = useColors();
  const tall = tiles.some(({ text }) => text.includes("{"));
  return (
    <View style={{ flexDirection: "row", gap: Math.max(3, size * 0.1) }}>
      {tiles.map(({ text, isNew }, index) => {
        const isFraction = text.includes("{");
        return (
          <View
            key={index}
            style={{
              minWidth: size,
              height: size * (tall ? 1.75 : 1.2),
              paddingHorizontal: isFraction ? size * 0.12 : 0,
              borderRadius: size * 0.26,
              alignItems: "center",
              justifyContent: "center",
              ...(text
                ? {
                    backgroundColor: isNew
                      ? (background ?? colors.strong)
                      : colors.pale,
                  }
                : {
                    borderWidth: 1.5,
                    borderStyle: "dashed",
                    borderColor: colors.line,
                  }),
            }}
          >
            {!!text && (
              <Maths
                size={size * 0.62}
                weight={700}
                color={isNew ? (color ?? colors.onstrong) : colors.fg}
              >
                {text}
              </Maths>
            )}
          </View>
        );
      })}
    </View>
  );
}
