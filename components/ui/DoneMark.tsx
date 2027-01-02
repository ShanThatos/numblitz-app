import { useContext } from "react";
import { DONE_SCORE } from "~/api/scores";
import useElapsed from "~/hooks/use-elapsed";
import { ScoresBeforeContext } from "~/hooks/use-scores-before";
import { easeInOut, easeOut, progress, spring } from "~/lib/celebration";
import { useColors } from "~/lib/theme";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

const AROUND = 2 * Math.PI * 10.25;
const LEAST = 10;
const CHECK = 15.5;
const WAIT = 250;
const FILL = 550;
const TURN = 550;

const Ring = ({ score, size }: { score: number; size: number }) => {
  const colors = useColors();
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 24 24">
      <Circle
        cx={12}
        cy={12}
        r={10.25}
        fill="none"
        stroke={colors.line}
        strokeWidth={3.5}
      />
      <Circle
        cx={12}
        cy={12}
        r={10.25}
        fill="none"
        stroke={colors.tick}
        strokeWidth={3.5}
        strokeDasharray={[(AROUND * score) / 100, AROUND]}
        transform="rotate(-90 12 12)"
      />
    </Svg>
  );
};

const Check = ({ size, drawn = 1 }: { size: number; drawn?: number }) => {
  const colors = useColors();
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={12} fill={colors.tick} />
      <Path
        d="M6.8 12.6l3.6 3.6 7-7.6"
        fill="none"
        stroke="#fff"
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={drawn < 1 ? [CHECK, CHECK] : undefined}
        strokeDashoffset={drawn < 1 ? CHECK * (1 - drawn) : undefined}
        strokeOpacity={drawn > 0 ? 1 : 0}
      />
    </Svg>
  );
};

interface MarkProps {
  score: number;
  size: number;
}

const Mark = ({ score, size }: MarkProps) =>
  score >= DONE_SCORE ? (
    <Check size={size} />
  ) : (
    <Ring score={Math.max(score, LEAST)} size={size} />
  );

const FillingMark = ({
  before,
  score,
  size,
}: MarkProps & { before: number }) => {
  const elapsed = useElapsed(WAIT + FILL + TURN);
  const isDone = score >= DONE_SCORE;
  const turned = progress(elapsed, WAIT + FILL, TURN);
  if (isDone && turned > 0) {
    return (
      <View style={{ transform: [{ scale: 0.6 + 0.4 * spring(turned) }] }}>
        <Check
          size={size}
          drawn={easeOut(progress(elapsed, WAIT + FILL + 100, TURN - 150))}
        />
      </View>
    );
  }
  const end = isDone ? 100 : Math.max(score, LEAST);
  const filled = easeInOut(progress(elapsed, WAIT, FILL));
  return <Ring score={before + (end - before) * filled} size={size} />;
};

export const DoneMark = ({
  trick,
  score,
  size,
}: {
  trick?: number;
  score?: number;
  size: number;
}) => {
  const { before: seen, isShown } = useContext(ScoresBeforeContext);
  if (score === undefined) return null;
  const before = trick === undefined || !seen ? score : (seen[trick] ?? 0);
  return (
    <View style={{ flexShrink: 0, width: size, height: size }}>
      {before >= score || before >= DONE_SCORE ? (
        <Mark score={score} size={size} />
      ) : isShown ? (
        <FillingMark key={score} before={before} score={score} size={size} />
      ) : (
        before > 0 && <Mark score={before} size={size} />
      )}
    </View>
  );
};
