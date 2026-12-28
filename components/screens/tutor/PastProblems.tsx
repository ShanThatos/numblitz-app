import { ReactNode } from "react";
import { useTutorChats } from "~/api/tutor";
import { BandPage } from "~/components/ui/BandPage";
import { IconButton } from "~/components/ui/IconButton";
import { LinkRows } from "~/components/ui/LinkRows";
import { Text } from "~/components/ui/Text";
import useGoBack from "~/hooks/use-go-back";
import { ChevronLeft } from "lucide-react-native";
import { DateTime } from "luxon";
import { View } from "react-native";

/** Every conversation with the tutor, to read again or go on with. Nobody can delete one. */
export function PastProblems({ nothing }: { nothing: ReactNode }) {
  const goBack = useGoBack("/tutor");
  const { data, error } = useTutorChats();
  if (error) return nothing;
  return (
    <BandPage
      panel={
        <View className="flex-row items-center gap-1">
          <IconButton
            icon={ChevronLeft}
            label="Back"
            color="#121014"
            className="-ml-2"
            onPress={goBack}
          />
          <Text
            role="heading"
            aria-level={1}
            className="flex-1 text-[22px] leading-7 text-ink font-bold"
          >
            Past problems
          </Text>
        </View>
      }
    >
      {data && !data.length && (
        <Text className="text-[17px] leading-6 text-soft">
          The problems you work on with the tutor show up here.
        </Text>
      )}
      {!!data?.length && (
        <LinkRows
          rows={data.map(({ id, title, updated_at: updatedAt }) => ({
            key: id,
            title: title || "Problem",
            note: DateTime.fromISO(updatedAt).toLocaleString({
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            }),
            href: { pathname: "/tutor", params: { chat: id } },
          }))}
        />
      )}
    </BandPage>
  );
}
