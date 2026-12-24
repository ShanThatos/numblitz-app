import { Maths } from "~/components/math/Maths";
import { Platform, Pressable, View } from "react-native";

const KEYS: { shows: string; types: string; label: string; size?: number }[] = [
  { shows: "×", types: " × ", label: "Times" },
  { shows: "÷", types: " ÷ ", label: "Divided by" },
  { shows: "+", types: " + ", label: "Plus" },
  { shows: "−", types: " − ", label: "Minus" },
  { shows: "{a/b}", types: "/", label: "Fraction", size: 16 },
  { shows: "x^2", types: "^2", label: "Squared", size: 20 },
  { shows: "base", types: " base ", label: "Base", size: 14 },
  { shows: "%", types: "%", label: "Percent" },
];

/** Signs that are hard to find on a phone's keyboard. */
export function MathKeys({ onType }: { onType: (text: string) => void }) {
  return (
    <View className="flex-row gap-1.5">
      {KEYS.map(({ shows, types, label, size = 22 }) => (
        <Pressable
          key={label}
          role="button"
          aria-label={label}
          // Pressing a key must not take the focus, or the keyboard would close.
          {...(Platform.OS === "web" && {
            onMouseDown: (event: Event) => {
              event.preventDefault();
            },
          })}
          onPress={() => {
            onType(types);
          }}
          className="h-11 flex-1 items-center justify-center rounded-[10px] bg-ink active:opacity-70 dark:bg-pale"
        >
          <Maths size={size} weight={600} color="#fff">
            {shows}
          </Maths>
        </Pressable>
      ))}
    </View>
  );
}
