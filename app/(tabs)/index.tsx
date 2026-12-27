import { ComponentProps, useState } from "react";
import { FamilyWithTricks, useFamilies } from "~/api/families";
import { useSuggestion } from "~/api/suggestion";
import { LearnTab } from "~/api/tricks";
import { AppStoreLink } from "~/components/screens/home/AppStoreLink";
import { ConceptRows } from "~/components/screens/home/ConceptRow";
import { Family } from "~/components/screens/home/Family";
import { LearnTabs } from "~/components/screens/home/LearnTabs";
import { LevelSwitch } from "~/components/screens/home/LevelSwitch";
import { SearchLink } from "~/components/screens/home/SearchLink";
import { SuggestionCard } from "~/components/screens/home/SuggestionCard";
import { TrickTiles } from "~/components/screens/home/TrickTile";
import { AccountButton } from "~/components/screens/sections/AccountButton";
import { BandPage } from "~/components/ui/BandPage";
import { Loading } from "~/components/ui/Loading";
import { Logo } from "~/components/ui/Logo";
import { Appear } from "~/components/ui/motion";
import { CardsPlaceholder } from "~/components/ui/Placeholders";
import { SmallPrint } from "~/components/ui/SmallPrint";
import { Text } from "~/components/ui/Text";
import useStatusBar from "~/hooks/use-status-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { loadPageData } from "~/lib/site/pageData";
import { ScrollView, useWindowDimensions, View } from "react-native";

import type { GenerateMetadataFunction } from "expo-router/server";

/** Runs on the server. `app/+html.tsx` then writes the page with it. */
export const generateMetadata: GenerateMetadataFunction = async () => {
  await loadPageData();
  return null;
};

/** Tricks are tiles with an example, and concepts are rows that say what is inside. */
const Pages = ({
  family: { tab, tricks },
  large,
  best,
  columns,
}: Omit<ComponentProps<typeof TrickTiles>, "tricks"> & {
  family: FamilyWithTricks;
}) =>
  tab === "mental" ? (
    <TrickTiles {...{ tricks, large, best, columns }} />
  ) : (
    <ConceptRows
      {...{ large, best }}
      concepts={tricks}
      columns={large ? 2 : 1}
    />
  );

const TABS: LearnTab[] = ["mental", "concepts", "problems"];

export default function HomeScreen() {
  useStatusBar("coral");
  const wide = useWideScreen();
  const { width } = useWindowDimensions();
  const { families: all, best, failed, refresh } = useFamilies();
  const [open, setOpen] = useState<string>();
  const [picked, setPicked] = useState<LearnTab>("mental");
  // Until they are known, both that always have pages.
  const tabs = TABS.filter((tab) =>
    all ? all.some((family) => family.tab === tab) : tab !== "problems",
  );
  const tab = tabs.includes(picked) ? picked : "mental";
  const families = all?.filter((family) => family.tab === tab);
  const suggestion = useSuggestion(
    families?.flatMap(({ tricks }) => tricks) ?? [],
    best,
  );

  if (wide) {
    // A laptop always shows one drawer.
    const selected =
      families?.find(({ name }) => name === open) ?? families?.[0];
    return (
      <View className="flex-1 bg-page">
        <View className="bg-coral">
          <View className="mx-auto w-full max-w-[1280px] flex-row items-end justify-between px-9">
            <LearnTabs wide tabs={tabs} selected={tab} onSelect={setPicked} />
            <View className="pb-2">
              <LevelSwitch />
            </View>
          </View>
        </View>
        <View className="mx-auto w-full max-w-[1280px] flex-1 px-9">
          {families && selected ? (
            <View className="flex-1 flex-row gap-8">
              <ScrollView
                className="max-w-[310px] flex-1"
                contentContainerClassName="gap-1 pb-8 pt-7"
                showsVerticalScrollIndicator={false}
              >
                {suggestion && <SuggestionCard large suggestion={suggestion} />}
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
                <SmallPrint className="mt-3 pl-3.5" />
              </ScrollView>
              <ScrollView
                className="flex-1"
                contentContainerClassName="pb-8 pt-7"
              >
                <View className="gap-4 rounded-[24px] bg-pale p-6">
                  <Text
                    role="heading"
                    aria-level={1}
                    className="text-[28px] leading-9 tracking-tight font-bold"
                  >
                    {selected.title}
                  </Text>
                  <Appear key={selected.name}>
                    <Pages
                      large
                      family={selected}
                      best={best}
                      columns={width >= 1150 ? 3 : 2}
                    />
                  </Appear>
                </View>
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
    <BandPage
      onRefresh={() => void refresh()}
      panel={
        <View>
          <View className="flex-row items-center gap-2">
            {width >= 360 && <Logo size={30} />}
            <Text
              role="heading"
              aria-level={1}
              className="flex-1 text-2xl leading-8 tracking-tight text-ink font-bold"
            >
              Learn
            </Text>
            <LevelSwitch short />
            <AccountButton color="#121014" className="-ml-1 -mr-2.5" />
          </View>
          <Text className="pb-2.5 pt-1.5 text-[15px] leading-5 text-ink">
            Competition math for grades 3 to 8
          </Text>
          <SearchLink className="h-[50px]" />
          {/* The tabs stand on the lower edge of the coral. */}
          <View className="-mx-1 -mb-5 pt-3">
            <LearnTabs tabs={tabs} selected={tab} onSelect={setPicked} />
          </View>
        </View>
      }
    >
      {families ? (
        <View className="gap-1.5">
          {suggestion && <SuggestionCard suggestion={suggestion} />}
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
                <Pages
                  family={family}
                  best={best}
                  columns={width >= 560 ? 3 : 2}
                />
              </Family>
            );
          })}
          <AppStoreLink />
          <SmallPrint className="mt-4 items-center" />
        </View>
      ) : (
        <Loading failed={failed} onRetry={() => void refresh()}>
          <CardsPlaceholder count={8} className="h-[54px]" />
        </Loading>
      )}
    </BandPage>
  );
}
