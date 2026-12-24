import { AnswerTiles } from "~/components/math/AnswerTiles";
import { Maths } from "~/components/math/Maths";
import { parseSoFar, TrickSection } from "~/lib/trickPage";
import { ArrowDown } from "lucide-react-native";
import { View } from "react-native";
import { PICTURES } from "./pictures";

// This part of the page is coral in light and dark, so its colors are fixed.
const INK = "#121014";
const WHITE = "#fff";
const WIDTH = 330;

const digitWidth = (digits: string) =>
  digits.includes("{") ? 1.4 : digits.length;

const Pieces = ({ pieces }: { pieces: [string, string][] }) => {
  const count = pieces.reduce((sum, [digits]) => sum + digitWidth(digits), 0);
  const gaps = 14 * (pieces.length - 1) + 5 * count;
  const size = Math.min(60, Math.floor((WIDTH - gaps) / count));
  const tall = pieces.some(([digits]) => digits.includes("{"));
  return (
    <View className="flex-row justify-center gap-3.5">
      {pieces.map(([digits, from], index) => (
        <View key={index} className="items-center gap-2">
          <View
            style={{
              height: size * (tall ? 1.75 : 1.2),
              justifyContent: "center",
            }}
          >
            <AnswerTiles
              tiles={parseSoFar(`[${digits}]`)}
              size={size}
              color={WHITE}
              background={INK}
            />
          </View>
          <Maths
            size={pieces.length > 3 ? 14 : 15.5}
            weight={500}
            color={INK}
            align="center"
          >
            {from}
          </Maths>
        </View>
      ))}
    </View>
  );
};

const Arrow = () => <ArrowDown size={20} strokeWidth={3} color={INK} />;

const Chain = ({ chain }: { chain: string[] }) => (
  <View className="items-center">
    {chain.map((text, index) => {
      if (index % 2) {
        return (
          <View key={index} className="h-8 flex-row items-center gap-2">
            <Arrow />
            {!!text && (
              <Maths size={15} weight={500} color={INK}>
                {text}
              </Maths>
            )}
          </View>
        );
      }
      const isLast = index === chain.length - 1;
      const isLong = text.replace(/[{}]/g, "").length > 17;
      return (
        <View
          key={index}
          className="min-h-[46px] justify-center rounded-[14px] px-[18px] py-1"
          style={{ backgroundColor: isLast ? INK : WHITE }}
        >
          <Maths
            size={isLong ? 18 : 23}
            weight={700}
            color={isLast ? WHITE : INK}
            align="center"
          >
            {text}
          </Maths>
        </View>
      );
    })}
  </View>
);

const Groups = ({ groups }: { groups: [string, string][] }) => {
  const gap = 10;
  const width = Math.min(
    62,
    (WIDTH + 10 - gap * (groups.length - 1)) / groups.length,
  );
  const box = (digits: string, color: string, background: string) => (
    <View
      className="h-[52px] items-center justify-center rounded-[14px]"
      style={{ width, backgroundColor: background }}
    >
      <Maths size={23} weight={700} color={color}>
        {digits}
      </Maths>
    </View>
  );
  return (
    <View className="flex-row justify-center" style={{ gap }}>
      {groups.map(([from, to], index) => (
        <View key={index} className="items-center gap-1.5">
          {box(from, INK, WHITE)}
          <Arrow />
          {box(to, WHITE, INK)}
        </View>
      ))}
    </View>
  );
};

/** Shows the whole trick at a glance, above the steps. */
export function Lead({ section }: { section: TrickSection }) {
  const { pieces, chain, groups, picture } = section;
  if (pieces) return <Pieces pieces={pieces} />;
  if (chain) return <Chain chain={chain} />;
  if (groups) return <Groups groups={groups} />;
  return (picture && PICTURES[picture]) ?? null;
}
