import { ReactNode } from "react";
import { useSession } from "~/components/contexts/session";
import { SectionPage } from "~/components/screens/sections/SectionPage";
import { IconButton } from "~/components/ui/IconButton";
import { StepsPlaceholder } from "~/components/ui/Placeholders";
import useGoBack from "~/hooks/use-go-back";
import { Redirect } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { View } from "react-native";

/** A page about custom quizzes, for whoever is signed in. */
export const QuizPage = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => {
  const { session, loading } = useSession();
  const goBack = useGoBack("/tests");
  if (!session && !loading) return <Redirect href="/membership" />;
  return (
    <SectionPage
      title={title}
      narrow
      hasAccountButton={false}
      before={
        <IconButton
          icon={ChevronLeft}
          label="Back"
          className="-ml-2"
          onPress={goBack}
        />
      }
    >
      <View className="gap-5">{loading ? <StepsPlaceholder /> : children}</View>
    </SectionPage>
  );
};
