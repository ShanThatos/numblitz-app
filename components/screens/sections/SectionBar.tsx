import { useMySections } from "~/api/sections";
import { SearchLink } from "~/components/screens/home/SearchLink";
import { Logo } from "~/components/ui/Logo";
import { Text } from "~/components/ui/Text";
import useWideScreen from "~/hooks/use-wide-screen";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Link, usePathname } from "expo-router";
import {
  BookOpen,
  ChartNoAxesColumn,
  ClipboardCheck,
  MessageCircle,
  Trophy,
} from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AccountButton } from "./AccountButton";

const SECTIONS = [
  { href: "/", name: "Learn", icon: BookOpen },
  { href: "/tests", name: "Tests", icon: ClipboardCheck },
  // Its address is older than the bar, and emails and Google lead there.
  { href: "/tournament", name: "Compete", icon: Trophy },
  { href: "/progress", name: "Progress", icon: ChartNoAxesColumn },
] as const;
/** The server names the accounts that have it. */
const TUTOR = { href: "/tutor", name: "Tutor", icon: MessageCircle } as const;

/** Moves between the sections: at the bottom of a phone, at the top of a laptop. */
export function SectionBar() {
  const wide = useWideScreen();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const sections = useMySections().includes("tutor")
    ? [...SECTIONS, TUTOR]
    : SECTIONS;

  if (wide) {
    return (
      <View className="bg-coral" style={{ paddingTop: insets.top }}>
        <View className="mx-auto h-[76px] w-full max-w-[1280px] flex-row items-center gap-2.5 px-9">
          <Logo size={36} />
          <View>
            <Text className="text-2xl leading-7 tracking-tight text-ink font-bold">
              NumBlitz
            </Text>
            <Text className="text-[13px] leading-4 text-ink font-medium">
              Competition math
            </Text>
          </View>
          <View role="navigation" className="ml-5 flex-row gap-1.5">
            {sections.map(({ href, name }) => {
              const isHere = pathname === href;
              return (
                <Link key={href} href={href} asChild>
                  <Pressable
                    aria-current={isHere ? "page" : undefined}
                    className={cn(
                      "h-11 justify-center rounded-[14px] px-4 active:opacity-70 web:transition web:duration-150",
                      isHere ? "bg-tile" : "web:hover:bg-key",
                    )}
                  >
                    <Text
                      className={cn(
                        "text-[17px] text-ink",
                        isHere ? "font-bold" : "font-medium",
                      )}
                    >
                      {name}
                    </Text>
                  </Pressable>
                </Link>
              );
            })}
          </View>
          <View className="ml-auto flex-1 flex-row items-center justify-end gap-3">
            <SearchLink className="h-[50px] max-w-[300px] flex-1" />
            <AccountButton color={colors.ink} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View
      role="navigation"
      className="border-t border-line bg-card"
      style={{ paddingBottom: Math.max(insets.bottom - 8, 6) }}
    >
      <View className="mx-auto w-full max-w-[640px] flex-row px-1.5 pt-1.5">
        {sections.map(({ href, name, icon: Icon }) => {
          const isHere = pathname === href;
          return (
            <Link key={href} href={href} asChild>
              <Pressable
                aria-current={isHere ? "page" : undefined}
                aria-label={name}
                aria-selected={isHere}
                className="min-h-[50px] flex-1 items-center gap-0.5 active:opacity-60"
              >
                <View
                  className={cn(
                    "rounded-[14px] py-[3px]",
                    sections.length > 4 ? "px-4" : "px-5",
                    isHere && "bg-coral",
                  )}
                >
                  <Icon
                    size={23}
                    strokeWidth={2.3}
                    color={isHere ? colors.ink : colors.soft}
                  />
                </View>
                <Text
                  className={cn(
                    "text-[13px] leading-[17px]",
                    isHere ? "font-bold" : "text-soft font-medium",
                  )}
                >
                  {name}
                </Text>
              </Pressable>
            </Link>
          );
        })}
      </View>
    </View>
  );
}
