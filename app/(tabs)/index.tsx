import { useEffect, useRef, useState } from "react";
import { FamilyWithTricks, useFamilies } from "~/api/families";
import { useSuggestion } from "~/api/suggestion";
import { LearnTab } from "~/api/tricks";
import { AppStoreLink } from "~/components/screens/home/AppStoreLink";
import { Family } from "~/components/screens/home/Family";
import {
  LEARN_TABS,
  LearnTabs,
  TAB_NAMES,
} from "~/components/screens/home/LearnTabs";
import { LevelSwitch } from "~/components/screens/home/LevelSwitch";
import { SearchLink } from "~/components/screens/home/SearchLink";
import { SuggestionCard } from "~/components/screens/home/SuggestionCard";
import { Topics, Twin } from "~/components/screens/home/Topics";
import { AccountButton } from "~/components/screens/sections/AccountButton";
import { BandPage } from "~/components/ui/BandPage";
import { Loading } from "~/components/ui/Loading";
import { Logo } from "~/components/ui/Logo";
import { Appear } from "~/components/ui/motion";
import { CardsPlaceholder } from "~/components/ui/Placeholders";
import { Text } from "~/components/ui/Text";
import useStatusBar from "~/hooks/use-status-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { loadPageData } from "~/lib/site/pageData";
import {
  ScrollView,
  ScrollViewInstance,
  useWindowDimensions,
  View,
  ViewInstance,
} from "react-native";

import type { GenerateMetadataFunction } from "expo-router/server";

/** Runs on the server. `app/+html.tsx` then writes the page with it. */
export const generateMetadata: GenerateMetadataFunction = async () => {
  await loadPageData();
  return null;
};

export default function HomeScreen() {
  useStatusBar("coral");
  const wide = useWideScreen();
  const { width } = useWindowDimensions();
  const { families: all, best, failed, refresh } = useFamilies();
  // On a phone several can be open, so that nothing moves away when another one opens.
  // A laptop shows the last one of the tab.
  const [open, setOpen] = useState<string[]>([]);
  const [goTo, setGoTo] = useState<{ name: string }>();
  const scroll = useRef<ScrollViewInstance>(null);
  const top = useRef<ViewInstance>(null);
  const drawers = useRef(new Map<string, ViewInstance>());
  const [picked, setPicked] = useState<LearnTab>("mental");
  // Until they are known, all three: one that came later would move the others under a finger.
  const tabs = LEARN_TABS.filter(
    (tab) => !all || all.some((family) => family.tab === tab),
  );
  const tab = tabs.includes(picked) ? picked : "mental";
  const families = all?.filter((family) => family.tab === tab);
  const suggestion = useSuggestion(
    families?.flatMap(({ tricks }) => tricks) ?? [],
    best,
  );

  // Another subject can be anywhere on the page. A laptop has no such drawers.
  useEffect(() => {
    if (!goTo) return;
    const timer = setTimeout(() => {
      top.current?.measureInWindow((_x, start) => {
        drawers.current.get(goTo.name)?.measureInWindow((_left, y) => {
          scroll.current?.scrollTo({ y: y - start, animated: false });
        });
      });
    }, 50);
    return () => {
      clearTimeout(timer);
    };
  }, [goTo]);

  /** The same subject on the other tab, if both have it. */
  const twinOf = ({ tab, title }: FamilyWithTricks): Twin | undefined => {
    if (tab === "mental") return;
    const twin = all?.find(
      (family) =>
        family.title === title && ![tab, "mental"].includes(family.tab),
    );
    return (
      twin && {
        label: `${title} in ${TAB_NAMES[twin.tab]}`,
        count: twin.tricks.length,
        onPress: () => {
          setPicked(twin.tab);
          setOpen((open) => [
            ...open.filter(
              (name) =>
                all?.find((family) => family.name === name)?.tab !== twin.tab,
            ),
            twin.name,
          ]);
          setGoTo({ name: twin.name });
        },
      }
    );
  };

  if (wide) {
    // A laptop always shows one drawer.
    const selected =
      families?.find(
        ({ name }) =>
          name ===
          open.findLast((key) =>
            families.some((family) => family.name === key),
          ),
      ) ?? families?.[0];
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
                      setOpen([
                        ...open.filter((name) => name !== family.name),
                        family.name,
                      ]);
                    }}
                  />
                ))}
              </ScrollView>
              <ScrollView
                key={selected.name}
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
                  <Appear>
                    <Topics
                      large
                      family={selected}
                      best={best}
                      twin={twinOf(selected)}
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
      isSection
      onRefresh={() => void refresh()}
      scroll={scroll}
      panel={
        <View ref={top}>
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
            const isOpen = open.includes(family.name);
            return (
              <Family
                key={family.name}
                ref={(view: ViewInstance | null) => {
                  if (view) drawers.current.set(family.name, view);
                  else drawers.current.delete(family.name);
                }}
                isDrawer
                family={family}
                selected={isOpen}
                onPress={() => {
                  setOpen(
                    isOpen
                      ? open.filter((name) => name !== family.name)
                      : [...open, family.name],
                  );
                }}
              >
                <Topics family={family} best={best} twin={twinOf(family)} />
              </Family>
            );
          })}
          <AppStoreLink />
        </View>
      ) : (
        <Loading failed={failed} onRetry={() => void refresh()}>
          <CardsPlaceholder count={8} className="h-[54px]" />
        </Loading>
      )}
    </BandPage>
  );
}
