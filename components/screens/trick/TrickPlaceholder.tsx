import { useTricks } from "~/api/tricks";
import { IconButton } from "~/components/ui/IconButton";
import { Placeholder } from "~/components/ui/motion";
import { StepsPlaceholder } from "~/components/ui/Placeholders";
import { SplitPage } from "~/components/ui/SplitPage";
import useGoBack from "~/hooks/use-go-back";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";
import { TrickTitle } from "./TrickTitle";

/** A trick's page while its explanation loads. The home page knows its title. */
export function TrickPlaceholder({ name }: { name: string }) {
  const goBack = useGoBack("/");
  const { data: tricks } = useTricks();
  const title = tricks?.find((trick) => trick.name === name)?.title;
  return (
    <SplitPage
      panel={
        <View className="gap-4">
          <View className="-mx-2 flex-row">
            <IconButton
              icon={ChevronLeft}
              label="Back"
              color="#121014"
              onPress={goBack}
            />
          </View>
          {title && <TrickTitle>{title}</TrickTitle>}
          <Placeholder>
            <View className="h-24 rounded-[18px] bg-[rgba(255,255,255,0.55)]" />
          </Placeholder>
        </View>
      }
    >
      <StepsPlaceholder />
    </SplitPage>
  );
}
