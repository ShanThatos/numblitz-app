import { useMemo, useState } from "react";
import { isDone as isTrickDone, useBestScores } from "~/api/scores";
import { TrickSummary, useTrickFamilies, useTricks } from "~/api/tricks";
import { AppStoreLink } from "~/components/screens/home/AppStoreLink";
import { CompetitionsLink } from "~/components/screens/home/CompetitionsLink";
import { Family, FamilyWithTricks } from "~/components/screens/home/Family";
import { TrickTiles } from "~/components/screens/home/TrickTile";
import { IconButton } from "~/components/ui/IconButton";
import { Loading } from "~/components/ui/Loading";
import { Logo } from "~/components/ui/Logo";
import { Appear } from "~/components/ui/motion";
import { CardsPlaceholder } from "~/components/ui/Placeholders";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import useStatusBar from "~/hooks/use-status-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { loadPageData } from "~/lib/site/pageData";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Link, useRouter } from "expo-router";
import { Search, UserRound } from "lucide-react-native";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { GenerateMetadataFunction } from "expo-router/server";

/** Runs on the server. `app/+html.tsx` then writes the page with it. */
export const generateMetadata: GenerateMetadataFunction = async () => {
  await loadPageData();
  return null;
};

const useFamilies = () => {
  const { data: tricks, isError: tricksFailed, refetch } = useTricks();
  const {
    data: families,
    isError: familiesFailed,
    refetch: refetchFamilies,
  } = useTrickFamilies();
  const { data: best, refetch: refetchBest } = useBestScores();

  return useMemo(() => {
    const isDone = (trick: TrickSummary) => isTrickDone(best, trick.id);
    return {
      isDone,
      families:
        tricks &&
        families
          ?.map(({ name, display_name: title }): FamilyWithTricks => {
            const own = tricks.filter((trick) => trick.family === name);
            return {
              name,
              title,
              tricks: own,
              done: own.filter(isDone).length,
            };
          })
          .filter((family) => family.tricks.length),
      failed: (tricksFailed && !tricks) || (familiesFailed && !families),
      refresh: () => Promise.all([refetch(), refetchFamilies(), refetchBest()]),
    };
  }, [
    best,
    families,
    familiesFailed,
    refetch,
    refetchBest,
    refetchFamilies,
    tricks,
    tricksFailed,
  ]);
};

const SearchLink = ({ className }: { className?: string }) => {
  const colors = useColors();
  return (
    <Link href="/search" asChild>
      <Pressable
        className={cn(
          "h-[54px] flex-row items-center gap-2.5 rounded-2xl border-2 border-fg bg-card px-3.5 active:scale-[0.98] active:opacity-70 web:transition web:duration-150",
          className,
        )}
      >
        <Search size={22} strokeWidth={2.4} color={colors.soft} />
        <Text className="text-[17px] text-soft">Type a problem or a trick</Text>
      </Pressable>
    </Link>
  );
};

/** At the end, so that they don't get in the way of the tricks. */
const HomeLinks = ({ className }: { className?: string }) => (
  <View className={cn("flex-row flex-wrap gap-x-5 gap-y-2", className)}>
    {/* The app can't save the files. */}
    {Platform.OS === "web" && (
      <Link href="/teachers">
        <Text className="text-[15px] text-soft underline">Tests to print</Text>
      </Link>
    )}
    <PrivacyLink />
  </View>
);

export default function HomeScreen() {
  useStatusBar("page");
  const router = useRouter();
  const wide = useWideScreen();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { families, isDone, failed, refresh } = useFamilies();
  const [refreshing, setRefreshing] = useState(false);
  // Null once the only open drawer is closed.
  const [opened, setOpened] = useState<string | null>();
  const open = opened === undefined ? families?.[0]?.name : opened;

  const count = families?.reduce((sum, { tricks }) => sum + tricks.length, 0);
  const done = families?.reduce((sum, family) => sum + family.done, 0);
  const title = (
    <>
      <Logo size={wide ? 38 : 32} />
      <Text
        role="heading"
        aria-level={1}
        className={cn(
          "tracking-tight font-bold",
          wide ? "text-3xl" : "text-[25px] leading-8",
        )}
      >
        Tricks
      </Text>
    </>
  );
  const status = (
    <>
      {!!count && (
        <Text className="text-[15px] text-soft">
          {done} of {count} done
        </Text>
      )}
      <IconButton
        icon={UserRound}
        label="My scores"
        onPress={() => {
          router.push("/profile");
        }}
      />
    </>
  );

  if (wide) {
    const selected =
      families?.find(({ name }) => name === open) ?? families?.[0];
    return (
      <View className="flex-1 bg-page" style={{ paddingTop: insets.top }}>
        <View className="mx-auto w-full max-w-[1280px] flex-1 px-9">
          <View className="flex-row items-center gap-3 pb-[18px] pt-5">
            {title}
            <SearchLink className="ml-8 max-w-[480px] flex-1" />
            <View className="ml-auto flex-row items-center gap-3">
              {status}
            </View>
          </View>
          {families && selected ? (
            <View className="flex-1 flex-row gap-7">
              <ScrollView
                className="max-w-[320px] flex-1"
                contentContainerClassName="gap-2 pb-8"
                showsVerticalScrollIndicator={false}
              >
                <CompetitionsLink className="mb-1" />
                {families.map((family) => (
                  <Family
                    key={family.name}
                    family={family}
                    selected={family === selected}
                    onPress={() => {
                      setOpened(family.name);
                    }}
                  />
                ))}
                <HomeLinks className="mt-3 pl-4" />
              </ScrollView>
              <ScrollView
                className="flex-1"
                contentContainerClassName="gap-4 p-1 pb-8"
              >
                <Text
                  role="heading"
                  aria-level={2}
                  className="text-[26px] leading-9 font-bold"
                >
                  {selected.title}
                </Text>
                <Appear key={selected.name}>
                  <TrickTiles
                    large
                    tricks={selected.tricks}
                    isDone={isDone}
                    columns={width >= 1150 ? 3 : 2}
                  />
                </Appear>
              </ScrollView>
            </View>
          ) : (
            <Loading failed={failed} onRetry={() => void refresh()}>
              <View className="max-w-[320px]">
                <CardsPlaceholder count={8} />
              </View>
            </Loading>
          )}
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-page"
      style={{ marginTop: insets.top }}
      contentContainerClassName="min-h-full"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            void refresh().finally(() => {
              setRefreshing(false);
            });
          }}
        />
      }
    >
      <View
        className="mx-auto w-full max-w-[640px] flex-1 px-4"
        style={{
          paddingTop: 8,
          paddingBottom: insets.bottom + 20,
        }}
      >
        <View className="flex-row items-center gap-2.5">
          {title}
          <View className="-mr-2.5 ml-auto flex-row items-center gap-1">
            {status}
          </View>
        </View>
        <SearchLink className="mb-2 mt-2" />
        <CompetitionsLink className="mb-3.5" />
        {families ? (
          <View className="gap-2">
            {families.map((family) => {
              const isOpen = family.name === open;
              return (
                <Family
                  key={family.name}
                  isDrawer
                  family={family}
                  selected={isOpen}
                  onPress={() => {
                    setOpened(isOpen ? null : family.name);
                  }}
                >
                  <TrickTiles
                    tricks={family.tricks}
                    isDone={isDone}
                    columns={width >= 560 ? 3 : 2}
                  />
                </Family>
              );
            })}
            <AppStoreLink />
            <HomeLinks className="mt-4 self-center" />
          </View>
        ) : (
          <Loading failed={failed} onRetry={() => void refresh()}>
            <CardsPlaceholder count={8} />
          </Loading>
        )}
      </View>
    </ScrollView>
  );
}
