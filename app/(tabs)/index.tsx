import { ComponentProps, useState } from "react";
import { useFamilies } from "~/api/families";
import { TrickSummary } from "~/api/tricks";
import { AppStoreLink } from "~/components/screens/home/AppStoreLink";
import { Family } from "~/components/screens/home/Family";
import { LevelSwitch } from "~/components/screens/home/LevelSwitch";
import { SearchLink } from "~/components/screens/home/SearchLink";
import { TrickTiles } from "~/components/screens/home/TrickTile";
import { AccountButton } from "~/components/screens/sections/AccountButton";
import { Loading } from "~/components/ui/Loading";
import { Logo } from "~/components/ui/Logo";
import { Appear } from "~/components/ui/motion";
import { CardsPlaceholder } from "~/components/ui/Placeholders";
import { PrivacyLink } from "~/components/ui/PrivacyLink";
import { Text } from "~/components/ui/Text";
import useStatusBar from "~/hooks/use-status-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { Level } from "~/lib/level";
import { loadPageData } from "~/lib/site/pageData";
import {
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

/** In elementary school, what tests ask only near the end comes last. */
const LevelTiles = ({
  tricks,
  level,
  ...props
}: Omit<ComponentProps<typeof TrickTiles>, "tricks"> & {
  tricks: TrickSummary[];
  level: Level;
}) => {
  const harder =
    level === "elementary"
      ? tricks.filter((trick) => trick.elementary === "harder")
      : [];
  const main = tricks.filter((trick) => !harder.includes(trick));
  return (
    <View className={props.large ? "gap-4" : "gap-2"}>
      {main.length > 0 && <TrickTiles tricks={main} {...props} />}
      {harder.length > 0 && (
        <>
          <View className="flex-row items-center gap-2.5 px-0.5 pt-1">
            <Text className="text-[15px] text-soft font-semibold">
              Harder ones
            </Text>
            <View className="h-px flex-1 bg-line" />
          </View>
          <TrickTiles tricks={harder} {...props} />
        </>
      )}
    </View>
  );
};

export default function HomeScreen() {
  useStatusBar("page");
  const wide = useWideScreen();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { families, level, isDone, failed, refresh } = useFamilies();
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState<string>();

  if (wide) {
    // A laptop always shows one drawer.
    const selected =
      families?.find(({ name }) => name === open) ?? families?.[0];
    return (
      <View className="flex-1 bg-page">
        <View className="mx-auto w-full max-w-[1280px] flex-1 px-9">
          {families && selected ? (
            <View className="flex-1 flex-row gap-8">
              <ScrollView
                className="max-w-[310px] flex-1"
                contentContainerClassName="gap-1 pb-8 pt-7"
                showsVerticalScrollIndicator={false}
              >
                <View className="pb-2">
                  <LevelSwitch />
                </View>
                {families.map((family) => (
                  <Family
                    key={family.name}
                    family={family}
                    selected={family === selected}
                    onPress={() => {
                      setOpen(family.name);
                    }}
                  />
                ))}
                <PrivacyLink className="mt-3 pl-3.5" />
              </ScrollView>
              <ScrollView
                className="flex-1"
                contentContainerClassName="gap-4 p-1 pb-8 pt-7"
              >
                <Text
                  role="heading"
                  aria-level={1}
                  className="text-[28px] leading-9 tracking-tight font-bold"
                >
                  {selected.title}
                </Text>
                <Appear key={selected.name}>
                  <LevelTiles
                    large
                    tricks={selected.tricks}
                    level={level}
                    isDone={isDone}
                    columns={width >= 1150 ? 3 : 2}
                  />
                </Appear>
              </ScrollView>
            </View>
          ) : (
            <Loading failed={failed} onRetry={() => void refresh()}>
              <View className="max-w-[310px] pt-7">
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
        className="mx-auto w-full max-w-[640px] flex-1 px-4 pt-2"
        style={{ paddingBottom: insets.bottom + 20 }}
      >
        <View className="flex-row items-center gap-2">
          <Logo size={30} />
          <Text
            role="heading"
            aria-level={1}
            className="flex-1 text-2xl leading-8 tracking-tight font-bold"
          >
            Tricks
          </Text>
          <LevelSwitch short />
          <AccountButton className="-ml-1 -mr-2.5" />
        </View>
        <Text className="pt-1.5 text-[15px] leading-5 text-soft">
          Competition math for grades 3 to 8
        </Text>
        <SearchLink className="my-2.5 h-[50px]" />
        {families ? (
          <View className="gap-1.5">
            {families.map((family) => {
              const isOpen = family.name === open;
              return (
                <Family
                  key={family.name}
                  isDrawer
                  family={family}
                  selected={isOpen}
                  onPress={() => {
                    setOpen(isOpen ? undefined : family.name);
                  }}
                >
                  <LevelTiles
                    tricks={family.tricks}
                    level={level}
                    isDone={isDone}
                    columns={width >= 560 ? 3 : 2}
                  />
                </Family>
              );
            })}
            <AppStoreLink />
            <PrivacyLink className="mt-4 self-center" />
          </View>
        ) : (
          <Loading failed={failed} onRetry={() => void refresh()}>
            <CardsPlaceholder count={8} className="h-[54px]" />
          </Loading>
        )}
      </View>
    </ScrollView>
  );
}
