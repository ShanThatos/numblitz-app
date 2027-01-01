import { useHasTutor } from "~/api/sections";
import { SidePanelHost } from "~/components/ui/SidePanel";
import { fontFamily } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { NativeTabs } from "expo-router/native-tabs";

import type { SFSymbol } from "sf-symbols-typescript";

const SECTIONS: { name: string; title: string; icon: SFSymbol }[] = [
  { name: "index", title: "Learn", icon: "book" },
  { name: "tests", title: "Tests", icon: "doc.text" },
  // Its address is older than the bar, and emails and Google lead there.
  { name: "tournament", title: "Compete", icon: "trophy" },
  { name: "progress", title: "Progress", icon: "chart.bar" },
];
const TUTOR = {
  name: "tutor",
  title: "Tutor",
  icon: "bubble.left",
} as const;

/**
 * The sections in the app, with the system's own bar: at the bottom of an iPhone, on top of an iPad. Pages
 * outside the folder `(tabs)` cover it. `Sections.web.tsx` is the website's.
 */
export function Sections() {
  const colors = useColors();
  const sections = useHasTutor() ? [...SECTIONS, TUTOR] : SECTIONS;
  return (
    <SidePanelHost>
      <NativeTabs
        backBehavior="history"
        tintColor={colors.tick}
        iconColor={{ default: colors.soft, selected: colors.tick }}
        labelStyle={{
          default: { fontFamily: fontFamily(500), color: colors.soft },
          selected: { fontFamily: fontFamily(600), color: colors.fg },
        }}
        // These two only count before iOS 26, which draws the bar as glass.
        backgroundColor={colors.card}
        disableTransparentOnScrollEdge
      >
        {sections.map(({ name, title, icon }) => (
          <NativeTabs.Trigger
            key={name}
            name={name}
            // Each page keeps clear of the bar itself, with `useSafeAreaInsets`.
            disableAutomaticContentInsets
            contentStyle={{ backgroundColor: colors.page }}
          >
            <NativeTabs.Trigger.Icon
              sf={{ default: icon, selected: `${icon}.fill` as SFSymbol }}
            />
            <NativeTabs.Trigger.Label>{title}</NativeTabs.Trigger.Label>
          </NativeTabs.Trigger>
        ))}
      </NativeTabs>
    </SidePanelHost>
  );
}
