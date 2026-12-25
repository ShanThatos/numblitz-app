import { useMemo } from "react";
import { ProblemSearch } from "~/api/mathgen/search";
import { prefetchTrick, TrickSummary } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { Appear } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { trickPath } from "~/lib/trickPage";
import { cn } from "~/lib/utils";
import { Link } from "expo-router";
import Fuse from "fuse.js";
import { ChevronRight } from "lucide-react-native";
import { Pressable, View } from "react-native";

export interface SearchResult {
  trick: TrickSummary;
  /** Why the trick fits, or nothing when only its name does. */
  why?: string;
  start?: string;
}

/** Tricks whose names look like the text, best first. */
export const useNameSearch = (tricks: TrickSummary[] | undefined) => {
  const fuse = useMemo(
    () =>
      new Fuse(tricks ?? [], {
        keys: ["title", "name"],
        threshold: 0.3,
        ignoreLocation: true,
        includeScore: true,
      }),
    [tricks],
  );
  return (text: string): SearchResult[] =>
    fuse
      .search(text)
      .slice(0, 6)
      .map(({ item }) => ({ trick: item }));
};

export const problemResults = (
  search: ProblemSearch,
  tricks: TrickSummary[],
): SearchResult[] =>
  search.tricks.flatMap(({ name, why, start }) => {
    const trick = tricks.find((trick) => trick.name === name);
    return trick ? [{ trick, why, start }] : [];
  });

const Result = ({
  result: { trick, why, start },
  first,
}: {
  result: SearchResult;
  first: boolean;
}) => {
  const colors = useColors();
  const color = first ? colors.ink : colors.fg;
  const shown = why ? start : trick.example;
  return (
    <Link href={trickPath(trick)} asChild>
      <Pressable
        aria-label={trick.title}
        onPressIn={() => {
          prefetchTrick(trick.name);
        }}
        onHoverIn={() => {
          prefetchTrick(trick.name);
        }}
        className={cn(
          "flex-row items-center gap-2.5 rounded-[18px] border-[1.5px] py-3.5 pl-4 pr-3 active:scale-[0.98] active:opacity-70 web:transition web:duration-150",
          first ? "border-coral bg-coral" : "border-line bg-card",
        )}
      >
        <View className="flex-1 gap-[5px]">
          <Text
            className="text-xl leading-6 tracking-tight font-bold"
            style={{ color }}
          >
            {trick.title}
          </Text>
          {!!why && (
            <Maths prose size={16} color={color}>
              {why}
            </Maths>
          )}
          {!!shown && (
            <Maths size={18} weight={600} color={color}>
              {shown}
            </Maths>
          )}
        </View>
        <ChevronRight size={24} strokeWidth={2.4} color={color} />
      </Pressable>
    </Link>
  );
};

export const Results = ({
  heading,
  results,
}: {
  heading: string;
  results: SearchResult[];
}) => (
  <View className="gap-2.5">
    <Maths size={17} weight={600}>
      {heading}
    </Maths>
    {results.map((result, i) => (
      <Appear key={result.trick.name} delay={i * 40}>
        <Result result={result} first={i === 0} />
      </Appear>
    ))}
  </View>
);
