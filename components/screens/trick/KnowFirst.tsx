import { Trick } from "~/api/tricks";
import { View } from "react-native";
import { Note } from "./Note";
import { SkillLink } from "./SkillLink";

export const KnowFirst = ({ topics }: { topics: Trick["builds_on"] }) =>
  !!topics?.length && (
    <View className="mb-6">
      <Note title="Know This First">
        <View className="flex-row flex-wrap gap-2">
          {topics.map((topic) => (
            <SkillLink key={topic.title} topic={topic}>
              {topic.title}
            </SkillLink>
          ))}
        </View>
      </Note>
    </View>
  );
