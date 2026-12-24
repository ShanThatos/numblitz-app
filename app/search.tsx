import { useRef, useState } from "react";
import { useProblemSearch } from "~/api/mathgen/search";
import { trickPath, useTricks } from "~/api/tricks";
import { Maths } from "~/components/math/Maths";
import { MathKeys } from "~/components/screens/search/MathKeys";
import {
  problemResults,
  Results,
  useNameSearch,
} from "~/components/screens/search/SearchResults";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { fontFamily, Text } from "~/components/ui/Text";
import useDebounced from "~/hooks/use-debounced";
import useGoBack from "~/hooks/use-go-back";
import useStatusBar from "~/hooks/use-status-bar";
import useTypedText from "~/hooks/use-typed-text";
import { useColors } from "~/lib/theme";
import { useRouter } from "expo-router";
import { ChevronLeft, X } from "lucide-react-native";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  TextInputInstance,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Only the app that scripts/ios tests on a simulator, never a released one: it
// writes down what the box reports, to tell where a lost letter went missing.
const LOG_TYPING =
  !!process.env.EXPO_PUBLIC_SUPABASE_API_URL?.startsWith("http://localhost");

/** What is typed, and how it is drawn. */
const EXAMPLES = [
  ["32 × 25", "32 × 25"],
  ["46^2", "46^2"],
  ["4 2/5 × 4 3/5", "4{2/5} × 4{3/5}"],
  ["125 base 6", "125 base 6"],
  ["15% of 80", "15% of 80"],
  ["1 + 2 + … + 50", "1 + 2 + … + 50"],
];

const Examples = ({ onPick }: { onPick: (text: string) => void }) => (
  <View className="gap-3.5">
    <Text className="text-[19px] leading-[27px] font-semibold">
      {"Type it the way you see it.\nWe’ll show the tricks that work on it."}
    </Text>
    <View className="flex-row flex-wrap gap-2">
      {EXAMPLES.map(([text, shown]) => (
        <Pressable
          key={text}
          role="button"
          className="h-[46px] justify-center rounded-[14px] border-[1.5px] border-line bg-card px-3.5 active:opacity-70"
          onPress={() => {
            onPick(text);
          }}
        >
          <Maths size={17} weight={600}>
            {shown}
          </Maths>
        </Pressable>
      ))}
    </View>
    <Text className="leading-[22px] text-soft">
      Know the name? Type that: “multiplying by 25”.
    </Text>
  </View>
);

const NothingFits = ({ problem }: { problem: string }) => (
  <View className="gap-2.5">
    <Text role="heading" aria-level={2} className="text-[17px] font-semibold">
      No trick fits this one
    </Text>
    <View className="gap-1 rounded-[18px] bg-pale p-4">
      <Maths size={20} weight={700}>
        {problem}
      </Maths>
      <Text className="text-[17px] leading-[25px]">
        We checked every trick, and none is made for this. Work it out the usual
        way.
      </Text>
    </View>
    <Text className="pt-1 leading-[22px] text-soft">
      Typed it wrong? Check the numbers and the sign.
    </Text>
  </View>
);

const NothingFound = ({ offline }: { offline: boolean }) => (
  <View className="gap-1 rounded-[18px] bg-pale p-4">
    <Text className="text-[17px] font-semibold">
      {offline ? "Problem search is not answering" : "Nothing found"}
    </Text>
    <Text className="leading-[22px]">
      {offline
        ? "Check your internet connection, or type the name of a trick."
        : "Type a problem, such as 32 × 25, or the name of a trick."}
    </Text>
  </View>
);

export default function SearchScreen() {
  useStatusBar("page");
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const goBack = useGoBack("/");
  const input = useRef<TextInputInstance>(null);
  const { text, write, boxProps } = useTypedText();
  const [cursor, setCursor] = useState(0);

  const query = useDebounced(text.trim(), 250);
  const { data: tricks, isError: tricksFailed, refetch } = useTricks();
  const { data: search, isError, isPlaceholderData } = useProblemSearch(query);
  const searchNames = useNameSearch(tricks);

  const isProblem = !!search?.problem && !isError;
  const isSettled = query === text.trim() && !isPlaceholderData;
  const isWaiting = !!query && !search && !isError;
  const results = !tricks
    ? []
    : isProblem
      ? problemResults(search, tricks)
      : searchNames(query);

  const type = (added: string) => {
    const next = (text.slice(0, cursor) + added + text.slice(cursor)).replace(
      / {2,}/g,
      " ",
    );
    write(next);
    setCursor(cursor + added.length);
    input.current?.focus();
  };

  const keys = <MathKeys onType={type} />;
  const body = () => {
    if (!text.trim() || !query) {
      return (
        <Examples
          onPick={(example) => {
            write(example);
            setCursor(example.length);
          }}
        />
      );
    }
    if (!tricks || isWaiting) {
      return (
        <Loading
          failed={tricksFailed && !tricks}
          onRetry={() => void refetch()}
        />
      );
    }
    if (isProblem && search.problem) {
      const count = results.length;
      return count ? (
        <Results
          heading={`${count.toString()} ${count === 1 ? "trick works" : "tricks work"} on ${search.problem}`}
          results={results}
        />
      ) : (
        <NothingFits problem={search.problem} />
      );
    }
    return results.length ? (
      <Results
        heading={
          results.length === 1
            ? "A trick with that name"
            : "Tricks with that name"
        }
        results={results}
      />
    ) : (
      <NothingFound offline={isError} />
    );
  };

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-page"
      behavior="padding"
      // The keyboard covers the space that is kept free at the bottom.
      keyboardVerticalOffset={Math.min(0, 8 - insets.bottom)}
      enabled={Platform.OS === "ios"}
    >
      <View
        className="mx-auto w-full max-w-[680px] flex-1"
        style={{ paddingTop: insets.top }}
      >
        <View className="flex-row items-center gap-1.5 py-3 pl-1 pr-3">
          <IconButton icon={ChevronLeft} label="Back" onPress={goBack} />
          <View className="h-14 flex-1 flex-row items-center rounded-2xl border-2 border-fg bg-card pl-3.5">
            <TextInput
              ref={input}
              autoFocus
              aria-label="Type a problem or a trick"
              placeholder="Type your problem"
              placeholderTextColor={colors.soft}
              {...boxProps}
              onChangeText={(typed) => {
                if (LOG_TYPING) console.error(`Search box: ${typed}`);
                boxProps.onChangeText(typed);
              }}
              onKeyPress={({ nativeEvent: { key } }) => {
                if (LOG_TYPING) console.error(`Search key: ${key}`);
              }}
              onSelectionChange={({ nativeEvent: { selection } }) => {
                setCursor(selection.end);
              }}
              onSubmitEditing={() => {
                if (isSettled && results.length) {
                  router.push(trickPath(results[0].trick));
                }
              }}
              keyboardType={
                Platform.OS === "ios" ? "numbers-and-punctuation" : "default"
              }
              returnKeyType="search"
              autoCapitalize="none"
              autoCorrect={false}
              className="h-full min-w-0 flex-1 web:outline-none"
              // Always the same: on iOS, a style that changes with the text
              // makes the box lose letters that are typed quickly.
              style={{
                color: colors.fg,
                fontFamily: fontFamily(600),
                fontSize: 20,
              }}
            />
            {/* Always there, so that the box keeps its size while you type. */}
            <IconButton
              icon={X}
              label="Clear"
              disabled={!text}
              aria-hidden={!text}
              className={text ? undefined : "opacity-0"}
              onPress={() => {
                write("");
                setCursor(0);
                input.current?.focus();
              }}
            />
          </View>
        </View>
        {Platform.OS === "web" && <View className="px-4 pb-3">{keys}</View>}
        <ScrollView
          className="flex-1"
          contentContainerClassName="grow px-4 pb-6 pt-1"
          keyboardShouldPersistTaps="handled"
        >
          {body()}
        </ScrollView>
        {Platform.OS !== "web" && (
          <View
            className="px-2 pt-2"
            style={{ paddingBottom: Math.max(insets.bottom, 8) }}
          >
            {keys}
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
