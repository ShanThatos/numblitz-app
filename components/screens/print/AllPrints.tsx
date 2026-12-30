import { useState } from "react";
import { PrintSummary, testCode, useDeletePrints } from "~/api/prints";
import { messageFor } from "~/api/tournaments";
import { useTricks } from "~/api/tricks";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { Drawer, Sheet, Turn } from "~/components/ui/motion";
import { PageScroll } from "~/components/ui/PageScroll";
import { Text } from "~/components/ui/Text";
import useBackCloses from "~/hooks/use-back-closes";
import useWideScreen from "~/hooks/use-wide-screen";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Check, ChevronDown } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { detailsOf, FileButtons, nameOf } from "./PrintInfo";

/** How many show at first, and with each press of the button below them. */
const STEP = 20;

const countOf = (count: number) =>
  `${count.toString()} ${count === 1 ? "print" : "prints"}`;

/** One line for each, with a box to pick it. A press on its name shows its PDFs. */
const Row = ({
  print,
  isPicked,
  onPick,
  isOpen,
  onOpen,
}: {
  print: PrintSummary;
  isPicked: boolean;
  onPick: () => void;
  isOpen: boolean;
  onOpen: () => void;
}) => {
  const colors = useColors();
  const { data: tricks } = useTricks();
  const name = nameOf(print, tricks);
  return (
    <>
      <View className="flex-row items-stretch">
        <Pressable
          role="checkbox"
          aria-checked={isPicked}
          aria-label={`Select ${name}, ${testCode(print)}`}
          onPress={onPick}
          className="w-[52px] items-center justify-center active:opacity-70 web:-outline-offset-2"
        >
          <View
            className={cn(
              "h-6 w-6 items-center justify-center rounded-md border-2",
              isPicked ? "border-strong bg-strong" : "border-soft",
            )}
          >
            {isPicked && (
              <Check size={16} strokeWidth={3.5} color={colors.onstrong} />
            )}
          </View>
        </Pressable>
        <Pressable
          role="button"
          aria-expanded={isOpen}
          onPress={onOpen}
          className="min-h-[60px] flex-1 flex-row items-center gap-2 py-2 pr-3.5 active:opacity-70 web:-outline-offset-2"
        >
          <View className="flex-1">
            <Text className="text-[17px] leading-6 font-semibold">{name}</Text>
            <Text className="text-[15px] leading-5 text-soft">
              {detailsOf(print)}
            </Text>
          </View>
          <Turn on={isOpen}>
            <ChevronDown size={22} color={colors.fg} />
          </Turn>
        </Pressable>
      </View>
      <Drawer open={isOpen}>
        <View className="pb-3 pl-[52px] pr-3 pt-1">
          <FileButtons print={print} />
        </View>
      </Drawer>
    </>
  );
};

/** Over the page: everything someone printed, and a way to delete many at once. */
export const AllPrints = ({
  open,
  onClose,
  prints,
}: {
  open: boolean;
  onClose: () => void;
  prints: PrintSummary[];
}) => {
  const insets = useSafeAreaInsets();
  const wide = useWideScreen();
  const [shown, setShown] = useState(STEP);
  const [opened, setOpened] = useState<string>();
  const [picked, setPicked] = useState<string[]>([]);
  const [isAsking, setIsAsking] = useState(false);
  const remove = useDeletePrints();
  const close = useBackCloses(open, () => {
    setShown(STEP);
    setOpened(undefined);
    setPicked([]);
    setIsAsking(false);
    remove.reset();
    onClose();
  });
  // Without what is deleted already.
  const ids = prints.map(({ id }) => id).filter((id) => picked.includes(id));
  const isAll = ids.length === prints.length;
  const pick = (next: string[]) => {
    setPicked(next);
    setIsAsking(false);
  };
  const removePicked = () => {
    remove.mutate(ids, {
      onSuccess: () => {
        pick([]);
        if (isAll) close();
      },
    });
  };
  return (
    <Sheet open={open} onClose={close} closeLabel="Close your prints">
      <View
        className={cn(
          "flex-1 bg-page",
          wide && "web:rounded-[22px] web:border web:border-line",
        )}
        style={{ paddingTop: insets.top }}
      >
        <View className="min-h-[74px] flex-row items-center gap-3 border-b border-line px-4 py-3">
          <View className="flex-1">
            <Text role="heading" aria-level={2} className="text-xl font-bold">
              Your Prints
            </Text>
            <Text aria-live="polite" className="text-[15px] text-soft">
              {ids.length
                ? `${ids.length.toString()} of ${prints.length.toString()} selected`
                : countOf(prints.length)}
            </Text>
          </View>
          <Button small className="px-5" onPress={close}>
            Done
          </Button>
        </View>
        <PageScroll
          className="flex-1"
          contentContainerClassName="gap-3 px-4 pt-1"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        >
          <Pressable
            role="button"
            className="-mb-2 min-h-11 justify-center self-start active:opacity-70"
            onPress={() => {
              pick(isAll ? [] : prints.map(({ id }) => id));
            }}
          >
            <Text className="underline font-semibold">
              {isAll ? "Select None" : "Select All"}
            </Text>
          </Pressable>
          <View className="overflow-hidden rounded-[18px] border border-line bg-card">
            {prints.slice(0, shown).map((print, i) => (
              <View key={print.id} className={i ? "border-t border-line" : ""}>
                <Row
                  print={print}
                  isPicked={ids.includes(print.id)}
                  onPick={() => {
                    pick(
                      ids.includes(print.id)
                        ? ids.filter((id) => id !== print.id)
                        : [...ids, print.id],
                    );
                  }}
                  isOpen={opened === print.id}
                  onOpen={() => {
                    setOpened(opened === print.id ? undefined : print.id);
                  }}
                />
              </View>
            ))}
          </View>
          {prints.length > shown && (
            <Button
              look="outline"
              onPress={() => {
                setShown(shown + STEP);
              }}
            >
              {`Show ${Math.min(STEP, prints.length - shown).toString()} More`}
            </Button>
          )}
        </PageScroll>
        {ids.length > 0 && (
          <View
            className="gap-2.5 border-t border-line bg-page px-4 pt-3"
            style={{ paddingBottom: insets.bottom + 12 }}
          >
            {isAsking && (
              <Text>
                {`Delete ${countOf(ids.length)} with ${ids.length === 1 ? "its" : "their"} PDFs? You can’t undo this.`}
              </Text>
            )}
            <Problem>{remove.error ? messageFor(remove.error) : ""}</Problem>
            <View className="flex-row gap-2">
              <Button
                small
                look="danger"
                className="flex-1"
                loading={remove.isPending}
                onPress={() => {
                  if (isAsking) removePicked();
                  else setIsAsking(true);
                }}
              >
                {isAsking
                  ? "Delete"
                  : `Delete ${ids.length.toString()} ${ids.length === 1 ? "Print" : "Prints"}`}
              </Button>
              {isAsking && (
                <Button
                  small
                  look="outline"
                  className="flex-1"
                  disabled={remove.isPending}
                  onPress={() => {
                    setIsAsking(false);
                  }}
                >
                  Keep
                </Button>
              )}
            </View>
          </View>
        )}
      </View>
    </Sheet>
  );
};
