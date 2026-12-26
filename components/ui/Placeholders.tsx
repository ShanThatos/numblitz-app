import { cn } from "~/lib/utils";
import { View } from "react-native";
import { BandPage } from "./BandPage";
import { Placeholder } from "./motion";
import { SplitPage } from "./SplitPage";

const times = (count: number) => Array.from({ length: count }, (_, i) => i);

/** A line of text that isn't there yet. */
export const Bar = ({ className }: { className?: string }) => (
  <View className={cn("h-4 rounded-lg bg-pale", className)} />
);

/** A list of cards, such as the drawers of tricks. */
export const CardsPlaceholder = ({
  count = 6,
  className = "h-[68px]",
}: {
  count?: number;
  /** The height of a card. */
  className?: string;
}) => (
  <Placeholder>
    <View className="gap-2">
      {times(count).map((i) => (
        <View
          key={i}
          className={cn(
            "justify-center gap-3 rounded-[18px] border border-line bg-card px-3.5",
            className,
          )}
        >
          <Bar className={i % 2 ? "w-2/5" : "w-1/2"} />
          <Bar className="h-2.5 w-full" />
        </View>
      ))}
    </View>
  </Placeholder>
);

/** A titled card with rows, such as the steps of a trick. */
export const StepsPlaceholder = () => (
  <Placeholder>
    <View className="gap-3">
      <Bar className="h-5 w-24" />
      <View className="overflow-hidden rounded-[18px] border border-line bg-card">
        <View className="h-12 bg-pale" />
        {times(3).map((i) => (
          <View
            key={i}
            className="h-[76px] flex-row items-center gap-3 border-t border-line px-4"
          >
            <View className="h-[30px] w-[30px] rounded-[10px] bg-pale" />
            <View className="flex-1 gap-2.5">
              <Bar className="w-4/5" />
              <Bar className="w-1/2" />
            </View>
          </View>
        ))}
      </View>
    </View>
  </Placeholder>
);

/** A page with a coral part, such as a competition or its results. */
export const SplitPagePlaceholder = ({
  page: Page = SplitPage,
}: {
  page?: typeof SplitPage | typeof BandPage;
}) => (
  <Page
    panel={
      <Placeholder>
        <View className="gap-3 pt-11">
          <Bar className="h-9 w-4/5 bg-[rgba(255,255,255,0.55)]" />
          <Bar className="w-3/5 bg-[rgba(255,255,255,0.55)]" />
        </View>
      </Placeholder>
    }
  >
    <StepsPlaceholder />
  </Page>
);
