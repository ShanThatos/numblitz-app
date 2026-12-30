import { useState } from "react";
import { PrintSummary, testCode, useDeletePrints } from "~/api/prints";
import { messageFor } from "~/api/tournaments";
import { useTricks } from "~/api/tricks";
import { Problem } from "~/components/screens/tournament/Problem";
import { Button } from "~/components/ui/Button";
import { IconButton } from "~/components/ui/IconButton";
import { ComeIntoView, Tint } from "~/components/ui/motion";
import { Text } from "~/components/ui/Text";
import { useColors } from "~/lib/theme";
import { cn } from "~/lib/utils";
import { Trash2 } from "lucide-react-native";
import { Alert, Platform, StyleSheet, View } from "react-native";
import { AllPrints } from "./AllPrints";
import { detailsOf, FileButtons, kindOf, nameOf } from "./PrintInfo";
import { NewPrintState } from "./use-new-print";

/** When and what, and a button for each file. */
const PrintRow = ({
  print,
  isMaking,
  onOpen,
}: {
  print: PrintSummary;
  /** Its files aren't ready yet. */
  isMaking: boolean;
  onOpen: () => void;
}) => {
  const colors = useColors();
  const { data: tricks } = useTricks();
  const [isAsking, setIsAsking] = useState(false);
  const remove = useDeletePrints();
  const kind = kindOf(print);
  const question = `Delete this ${kind} and its PDFs?`;
  const askToDelete = () => {
    if (Platform.OS === "web") {
      setIsAsking(!isAsking);
      return;
    }
    Alert.alert(question, "You can’t undo this.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          remove.mutate([print.id]);
        },
      },
    ]);
  };
  return (
    <View className="gap-2 py-3 pl-4 pr-3">
      <View className="flex-row items-start gap-2">
        <View className="flex-1">
          <Text className="text-[17px] font-semibold">
            {nameOf(print, tricks)}
          </Text>
          <Text className="text-[15px] text-soft">
            {isMaking ? `Making your ${kind}…` : detailsOf(print)}
          </Text>
        </View>
        <IconButton
          icon={Trash2}
          label={`Delete ${kind} ${testCode(print)}`}
          color={colors.soft}
          disabled={isMaking}
          className={cn("-mr-1 -mt-1.5", isMaking && "opacity-0")}
          onPress={askToDelete}
        />
      </View>
      {isAsking ? (
        <View className="gap-2">
          <Text>{`${question} You can’t undo this.`}</Text>
          <View className="flex-row gap-2">
            <Button
              small
              look="danger"
              loading={remove.isPending}
              onPress={() => {
                remove.mutate([print.id]);
              }}
            >
              Delete
            </Button>
            <Button
              small
              look="outline"
              disabled={remove.isPending}
              onPress={() => {
                setIsAsking(false);
              }}
            >
              Keep
            </Button>
          </View>
        </View>
      ) : (
        <FileButtons print={print} disabled={isMaking} onOpen={onOpen} />
      )}
      <Problem>{remove.error ? messageFor(remove.error) : ""}</Problem>
    </View>
  );
};

const PrintRows = ({
  prints,
  latest: { marked, isMaking, unmark },
}: {
  prints: PrintSummary[];
  latest: NewPrintState;
}) => {
  const colors = useColors();
  return (
    <View className="overflow-hidden rounded-[18px] border border-line bg-card">
      {prints.map((print, i) => {
        const isMarked = print.id === marked?.id;
        return (
          <View key={print.id} className={i ? "border-t border-line" : ""}>
            <Tint
              color={isMarked ? colors.pale : colors.card}
              style={StyleSheet.absoluteFill}
            />
            {/* Only when it is asked for, not again when it is ready. */}
            <ComeIntoView when={!print.id}>
              <PrintRow
                print={print}
                isMaking={isMarked && isMaking}
                onOpen={() => {
                  if (isMarked) unmark();
                }}
              />
            </ComeIntoView>
          </View>
        );
      })}
    </View>
  );
};

/** The rest has a window of its own, so that the page stays short (the owner's wish). */
const SHOWN = 3;

export const PastPrints = ({
  prints: saved,
  latest,
}: {
  prints: PrintSummary[];
  latest: NewPrintState;
}) => {
  const [isAllOpen, setIsAllOpen] = useState(false);
  const { marked, isMaking } = latest;
  const { data: tricks } = useTricks();
  const isMissing =
    isMaking && marked && !saved.some(({ id }) => id === marked.id);
  const prints = isMissing ? [marked, ...saved] : saved;
  if (!prints.length && !isAllOpen) return null;
  return (
    <View className="gap-2.5 pt-2">
      <Text role="heading" aria-level={2} className="text-xl font-bold">
        Your Prints
      </Text>
      <PrintRows prints={prints.slice(0, SHOWN)} latest={latest} />
      <Text role="status" className="sr-only">
        {marked && !isMaking ? `${nameOf(marked, tricks)} is ready.` : ""}
      </Text>
      {prints.length > SHOWN && (
        <Button
          look="outline"
          onPress={() => {
            setIsAllOpen(true);
          }}
        >
          {`See All ${prints.length.toString()}`}
        </Button>
      )}
      <AllPrints
        open={isAllOpen}
        onClose={() => {
          setIsAllOpen(false);
        }}
        prints={saved}
      />
    </View>
  );
};
