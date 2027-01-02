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
import { ScrollsUp } from "~/components/screens/sections/ScrollsUp";
import { BandPage } from "~/components/ui/BandPage";
import { Loading } from "~/components/ui/Loading";
import { Logo } from "~/components/ui/Logo";
import { Appear } from "~/components/ui/motion";
import { CardsPlaceholder } from "~/components/ui/Placeholders";
import { Text } from "~/components/ui/Text";
import useStatusBar from "~/hooks/use-status-bar";
import useTopBar from "~/hooks/use-top-bar";
import useWideScreen from "~/hooks/use-wide-screen";
import { loadPageData } from "~/lib/site/pageData";
import { useColors } from "~/lib/theme";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ScrollView,
  ScrollViewInstance,
  useWindowDimensions,
  View,
  ViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { GenerateMetadataFunction } from "expo-router/server";

/** Runs on the server. `app/+html.tsx` then writes the page with it. */
export const generateMetadata: GenerateMetadataFunction = async () => {
  await loadPageData();
  return null;
};

export default function HomeScreen() {
  useStatusBar("coral");
  const wide = useWideScreen();
  const hasTopBar = useTopBar();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  const { width } = useWindowDimensions();
  const { families: all, best, failed, refresh } = useFamilies();
  // At most one drawer of each tab is open (the owner's wish).
  const [open, setOpen] = useState<Partial<Record<LearnTab, string>>>({});
  const [goTo, setGoTo] = useState<{ name: string }>();
  const scroll = useRef<ScrollViewInstance>(null);
  const topics = useRef<ScrollViewInstance>(null);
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

  // A topic's page links to its drawer. It opens once the drawers are there.
  const router = useRouter();
  const asked = useLocalSearchParams<{ tab?: string; drawer?: string }>();
  const askedTab = LEARN_TABS.find((tab) => tab === asked.tab);
  const link = askedTab && asked.drawer && `${askedTab}/${asked.drawer}`;
  const [opened, setOpened] = useState<string>();
  if (all && link !== opened) {
    setOpened(link);
    if (askedTab && asked.drawer) {
      setPicked(askedTab);
      setOpen({ ...open, [askedTab]: asked.drawer });
      setGoTo({ name: asked.drawer });
    }
  }
  // So that the same link works again, and a refresh doesn't undo what people open next.
  useEffect(() => {
    if (!opened) return;
    // Right after a page loads, the router isn't ready and would put the address back.
    const timer = setTimeout(() => {
      router.setParams({ tab: undefined, drawer: undefined });
    });
    return () => {
      clearTimeout(timer);
    };
  }, [opened, router]);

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
          setOpen({ ...open, [twin.tab]: twin.name });
          setGoTo({ name: twin.name });
        },
      }
    );
  };

  if (wide) {
    // A laptop always shows one drawer.
    const selected =
      families?.find(({ name }) => name === open[tab]) ?? families?.[0];
    return (
      <View className="flex-1 bg-page">
        <ScrollsUp scroll={topics} />
        <View
          className="bg-coral"
          style={{ paddingTop: hasTopBar ? 0 : insets.top }}
        >
          {!hasTopBar && (
            <View className="mx-auto w-full max-w-[1280px] flex-row items-center gap-3 px-9 pb-4 pt-2">
              <Logo size={36} />
              <Text
                role="heading"
                aria-level={1}
                className="flex-1 text-[28px] leading-9 tracking-tight text-ink font-bold"
              >
                Learn
              </Text>
              <SearchLink className="h-[50px] w-[320px]" />
              <AccountButton color={colors.ink} className="-mr-2.5" />
            </View>
          )}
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
                contentContainerClassName="gap-1 pt-7"
                contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
                showsVerticalScrollIndicator={false}
              >
                {suggestion && <SuggestionCard large suggestion={suggestion} />}
                {families.map((family) => (
                  <Family
                    key={family.name}
                    family={family}
                    selected={family === selected}
                    onPress={() => {
                      setOpen({ ...open, [tab]: family.name });
                    }}
                  />
                ))}
              </ScrollView>
              <ScrollView
                ref={topics}
                key={selected.name}
                className="flex-1"
                contentContainerClassName="pt-7"
                contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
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
            const isOpen = open[tab] === family.name;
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
                  setOpen({ ...open, [tab]: isOpen ? undefined : family.name });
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
