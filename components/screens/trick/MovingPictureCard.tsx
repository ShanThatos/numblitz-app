import {
  cloneElement,
  isValidElement,
  ReactNode,
  useEffect,
  useState,
} from "react";
import { MathText } from "~/components/math/MathText";
import { Icon } from "~/components/ui/Icon";
import { Text } from "~/components/ui/Text";
import useElapsed from "~/hooks/use-elapsed";
import { easeInOut, progress } from "~/lib/celebration";
import {
  between,
  Changes,
  changesUntil,
  lengthOf,
  MovingPicture,
} from "~/lib/moving";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Pause, Play, RotateCcw } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Picture } from "./drawing";
import { readSvg, withColors } from "./SvgPicture";

const MOVE_MS = 650;

const changed = (
  nodes: ReactNode,
  from: Changes,
  to: Changes,
  t: number,
): ReactNode => {
  if (Array.isArray(nodes))
    return nodes.map((node: ReactNode) => changed(node, from, to, t));
  if (!isValidElement<Record<string, unknown>>(nodes)) return nodes;
  const { id, children } = nodes.props;
  const goals = typeof id === "string" ? to[id] : undefined;
  const attributes = Object.fromEntries(
    Object.entries(goals ?? {}).map(([name, goal]) => {
      const start = from[id as string]?.[name] ?? String(nodes.props[name]);
      return [name, between(start, goal, t)];
    }),
  );
  return cloneElement(
    nodes,
    attributes,
    changed(children as ReactNode, from, to, t),
  );
};

const Drawing = ({
  picture,
  from,
  to,
  run,
}: {
  picture: MovingPicture;
  from: number;
  to: number;
  run: number;
}) => {
  const colors = useColors();
  const elapsed = useElapsed(MOVE_MS, run > 0, run);
  const svg = readSvg(picture.svg, colors);
  const steps = JSON.parse(
    withColors(JSON.stringify(picture.steps), colors),
  ) as MovingPicture["steps"];
  return (
    <Picture {...svg}>
      {changed(
        svg.children,
        changesUntil(steps, from),
        changesUntil(steps, to),
        easeInOut(progress(elapsed, 0, MOVE_MS)),
      )}
    </Picture>
  );
};

export function MovingPictureCard({ picture }: { picture: MovingPicture }) {
  const { steps } = picture;
  const [{ before, step, run }, setMove] = useState({
    before: 0,
    step: 0,
    run: 0,
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const isOver = step === steps.length - 1;
  const go = (to: number) => {
    setMove({ before: step, step: to, run: run + 1 });
  };

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setTimeout(
      () => {
        if (isOver) setIsPlaying(false);
        else setMove({ before: step, step: step + 1, run: run + 1 });
      },
      isOver ? MOVE_MS : lengthOf(steps[step]),
    );
    return () => {
      clearTimeout(timer);
    };
  }, [isOver, isPlaying, run, step, steps]);

  return (
    <View className="gap-3 rounded-[18px] border border-line bg-card p-3.5">
      <Drawing picture={picture} from={before} to={step} run={run} />
      <View aria-live="polite" className="min-h-[50px] justify-center">
        {steps[step].say.split("\n").map((line) => (
          <MathText key={line} size={17} lineHeight={1.45} align="center">
            {line}
          </MathText>
        ))}
      </View>
      <View className="flex-row items-center justify-between">
        <View className="shrink flex-row">
          {steps.map((_, i) => (
            <Pressable
              key={i}
              role="button"
              aria-label={`Step ${(i + 1).toString()} of ${steps.length.toString()}`}
              className="h-11 w-[18px] shrink items-center justify-center"
              onPress={() => {
                setIsPlaying(false);
                go(i);
              }}
            >
              <View
                className={cn(
                  "h-2.5 w-2.5 rounded-full",
                  i <= step ? "bg-tick" : "bg-line",
                )}
              />
            </Pressable>
          ))}
        </View>
        <Pressable
          role="button"
          className="h-11 flex-row items-center gap-2 rounded-xl bg-strong px-4 active:scale-[0.96] active:opacity-70"
          onPress={() => {
            if (isOver && !isPlaying) go(0);
            setIsPlaying(!isPlaying);
          }}
        >
          <Icon
            as={isPlaying ? Pause : isOver ? RotateCcw : Play}
            size={18}
            strokeWidth={2.6}
            className="text-onstrong"
          />
          <Text className="font-semibold text-onstrong">
            {isPlaying ? "Pause" : isOver ? "Watch Again" : "Watch"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
