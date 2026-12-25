import { ComponentType, ReactNode, useState } from "react";
import { Maths } from "~/components/math/Maths";
import { Drawer, Turn } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { DECIMAL_FAMILIES, decimalOf, percentOf } from "~/lib/decimals";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";

const Heading = ({ children }: { children: string }) => (
  <Text role="heading" aria-level={2} className="text-lg font-bold">
    {children}
  </Text>
);

/** Rows in one rounded box, with a line between them. */
const Rows = ({ children }: { children: ReactNode[] }) => (
  <View className="overflow-hidden rounded-2xl border border-line bg-card">
    {children.map((child, i) => (
      <View key={i} className={i ? "border-t border-line" : ""}>
        {child}
      </View>
    ))}
  </View>
);

const Cards = ({
  cards,
  columns,
  big,
}: {
  cards: [string, string | number][];
  columns: number;
  big?: boolean;
}) => (
  // The outer gap makes up for the half gap around each card.
  <View className="-m-[3px] flex-row flex-wrap">
    {cards.map(([top, bottom]) => (
      <View
        key={top}
        className="p-[3px]"
        style={{ width: `${(100 / columns).toString()}%` as `${number}%` }}
      >
        <View className="h-[62px] items-center justify-center rounded-xl border border-line bg-card">
          <Maths size={15}>{top}</Maths>
          <Maths size={big ? 24 : 19} weight={700} lineHeight={1.25}>
            {String(bottom)}
          </Maths>
        </View>
      </View>
    ))}
  </View>
);

const COLUMNS = ["fractions", "decimals", "percents"] as const;

function FractionChart() {
  const colors = useColors();
  const [covered, setCovered] = useState<number | null>(null);
  const [peeked, setPeeked] = useState<string[]>([]);
  const [open, setOpen] = useState<string[]>([]);

  return (
    <View className="gap-5">
      <View className="flex-row gap-2">
        {COLUMNS.map((column, i) => (
          <Pressable
            key={column}
            role="button"
            aria-pressed={covered === i}
            onPress={() => {
              setCovered(covered === i ? null : i);
              setPeeked([]);
            }}
            className={cn(
              "h-11 flex-1 items-center justify-center rounded-xl border-[1.5px] border-line bg-card active:opacity-70",
              covered === i && "border-strong bg-strong",
            )}
          >
            <Text
              className={cn(
                "text-center text-sm leading-[15px] font-medium",
                covered === i && "text-onstrong",
              )}
            >
              {`Cover\n${column}`}
            </Text>
          </Pressable>
        ))}
      </View>
      {DECIMAL_FAMILIES.map(({ name, folded, fractions }) => {
        const isOpen = !folded || open.includes(name);
        return (
          <View key={name}>
            {folded ? (
              <Pressable
                role="button"
                aria-expanded={isOpen}
                onPress={() => {
                  setOpen(
                    isOpen ? open.filter((x) => x !== name) : [...open, name],
                  );
                }}
                className="h-14 flex-row items-center justify-between rounded-2xl border border-line bg-card px-4 active:opacity-70"
              >
                <Heading>{name}</Heading>
                <Turn on={isOpen}>
                  <ChevronDown size={22} color={colors.fg} />
                </Turn>
              </Pressable>
            ) : (
              <Heading>{name}</Heading>
            )}
            <Drawer open={isOpen}>
              <View className="pt-1.5">
                <Rows>
                  {fractions.map(([top, bottom]) => {
                    const fraction = `${top.toString()}/${bottom.toString()}`;
                    const cells = [
                      `{${fraction}}`,
                      decimalOf(top, bottom),
                      percentOf(top, bottom),
                    ];
                    const isCovered = !peeked.includes(fraction);
                    return (
                      <Pressable
                        key={fraction}
                        disabled={covered === null}
                        onPress={() => {
                          setPeeked(
                            isCovered
                              ? [...peeked, fraction]
                              : peeked.filter((x) => x !== fraction),
                          );
                        }}
                        className="h-[54px] flex-row items-center"
                      >
                        {cells.map((cell, i) => (
                          <View
                            key={i}
                            className={cn(
                              "items-center",
                              ["flex-[1]", "flex-[1.3]", "flex-[1.2]"][i],
                            )}
                          >
                            {covered === i && isCovered ? (
                              <View
                                role="img"
                                aria-label="Covered. Press to look."
                                className="h-9 w-[70%] items-center justify-center rounded-lg bg-pale"
                              >
                                <Text className="text-soft font-bold">?</Text>
                              </View>
                            ) : (
                              <Maths size={i ? 19 : 22} weight={i ? 400 : 700}>
                                {cell}
                              </Maths>
                            )}
                          </View>
                        ))}
                      </Pressable>
                    );
                  })}
                </Rows>
              </View>
            </Drawer>
          </View>
        );
      })}
    </View>
  );
}

const countTo = (n: number, from = 1) =>
  Array.from({ length: n - from + 1 }, (_, i) => from + i);

const power = (base: number, exponent: number): [string, number] => [
  `${base.toString()}^${exponent.toString()}`,
  base ** exponent,
];

const Squares = () => (
  <Cards columns={4} cards={countTo(36).map((n) => power(n, 2))} />
);

const Cubes = () => (
  <View className="gap-3">
    <Heading>Cubes</Heading>
    <Cards
      columns={4}
      cards={[...countTo(16), 20, 25].map((n) => power(n, 3))}
    />
    <View className="pt-2">
      <Heading>Powers of 2</Heading>
    </View>
    <Cards columns={4} cards={countTo(12, 4).map((n) => power(2, n))} />
  </View>
);

const isPrime = (n: number) =>
  n > 1 && countTo(n - 1, 2).every((divisor) => n % divisor !== 0);

const Primes = () => (
  <Rows>
    {countTo(9, 0).map((ten) => {
      const primes = countTo(ten * 10 + 9, ten * 10).filter(isPrime);
      return (
        <View key={ten} className="h-[46px] flex-row items-center">
          <Text className="w-16 pl-3.5 text-[15px] text-soft">
            {(ten * 10).toString()}s
          </Text>
          {countTo(3, 0).map((i) => (
            <Text key={i} className="flex-1 text-xl font-bold">
              {primes[i] ?? ""}
            </Text>
          ))}
        </View>
      );
    })}
  </Rows>
);

const Roman = () => (
  <View className="gap-3">
    <Cards
      big
      columns={4}
      cards={[
        ["I", 1],
        ["V", 5],
        ["X", 10],
        ["L", 50],
        ["C", 100],
        ["D", 500],
        ["M", 1000],
      ].map(([letter, value]) => [String(value), letter])}
    />
    <View className="pt-2">
      <Heading>Fours and nines</Heading>
    </View>
    <Cards
      big
      columns={3}
      cards={[
        ["4", "IV"],
        ["9", "IX"],
        ["40", "XL"],
        ["90", "XC"],
        ["400", "CD"],
        ["900", "CM"],
      ]}
    />
  </View>
);

const DIVISIBILITY: [divisor: number, rule: string, remainder: boolean][] = [
  [2, "The last digit is even", false],
  [3, "Add the digits, divide by 3", true],
  [4, "Divide the last two digits by 4", true],
  [5, "Divide the last digit by 5", true],
  [6, "2 and 3 both divide it", false],
  [7, "Double the last digit, take it from the rest. Repeat.", false],
  [8, "Divide the last three digits by 8", true],
  [9, "Add the digits, divide by 9", true],
  [10, "The last digit is 0", true],
  [11, "From the right: add, subtract, add, …", true],
  [12, "3 and 4 both divide it", false],
];

const Divisibility = () => (
  <View className="gap-3">
    <Rows>
      {DIVISIBILITY.map(([divisor, rule, remainder]) => (
        <View
          key={divisor}
          className="min-h-[54px] flex-row items-center gap-3 py-1.5 pl-2 pr-3"
        >
          <View className="h-[42px] w-[42px] items-center justify-center rounded-[10px] bg-coral">
            <Text className="text-[19px] text-ink font-bold">{divisor}</Text>
          </View>
          <Text className="flex-1 leading-[21px]">{rule}</Text>
          {remainder && (
            <View className="rounded-lg bg-pale px-2 py-1">
              <Text className="text-sm">remainder</Text>
            </View>
          )}
        </View>
      ))}
    </Rows>
    <Text className="text-[15px] leading-[21px] text-soft">
      “Remainder” means the rule also finds what is left over.
    </Text>
  </View>
);

const Counting = () => (
  <View className="gap-4">
    <Text className="text-[17px] leading-[25px]">
      We count with ten digits, 0 to 9. That is base 10. Base 8 only has 0 to 7,
      so after 7 comes 10.
    </Text>
    <Rows>
      {[
        ["Base 10", "Base 8", "Base 2"],
        ...[0, 1, 2, 3, 4, 7, 8, 9, 10].map((n) => [
          n.toString(),
          n.toString(8),
          n.toString(2),
        ]),
      ].map((cells, i) => (
        <View key={i} className="h-[42px] flex-row items-center">
          {cells.map((cell, j) => (
            <Text
              key={j}
              className={cn(
                "flex-1 text-center",
                i ? "text-[19px] font-bold" : "text-[15px] font-medium",
              )}
            >
              {cell}
            </Text>
          ))}
        </View>
      ))}
    </Rows>
  </View>
);

/** By the name in a section's `chart`. */
export const CHARTS: Record<string, ComponentType | undefined> = {
  fdp: FractionChart,
  squares: Squares,
  cubes: Cubes,
  primes: Primes,
  roman: Roman,
  div: Divisibility,
  count: Counting,
};
