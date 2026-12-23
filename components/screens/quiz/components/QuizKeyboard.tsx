import { ReactNode } from "react";
import { MathProblem } from "~/api/types";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import ChevronsLeft from "~/lib/icons/ChevronsLeft";
import ChevronsRight from "~/lib/icons/ChevronsRight";
import Delete from "~/lib/icons/Delete";
import RotateCw from "~/lib/icons/RotateCw";
import { View } from "react-native";
import QuizAnswerChoice from "./QuizAnswerChoice";
import { QuizInputEvent } from "./QuizInputEvent";
import QuizKeyboardKey from "./QuizKeyboardKey";

const KeyboardRow = ({ children }: { children?: ReactNode }) => {
  return (
    <View className="flex flex-row items-stretch justify-center gap-2">
      {children}
    </View>
  );
};

interface QuizKeyboardProps {
  problem: MathProblem;
  currentAnswerChoice?: string | null;
  onPress?: (event: QuizInputEvent) => void;
}

export default function QuizKeyboard({
  problem,
  currentAnswerChoice,
  onPress,
}: QuizKeyboardProps) {
  return (
    <View className="pb-safe w-full border-t-hairline border-t-gray-400 bg-gray-300">
      <View className="flex flex-col gap-2 p-2">
        <View className="pb-2">
          <KeyboardRow>
            <Button
              size="lg"
              className="flex-1 border-none bg-red-700 shadow-sm"
              onPress={() => onPress?.({ type: "exit" })}
            >
              <Text>Exit</Text>
            </Button>
            <Button
              size="lg"
              className="flex-1 border-none bg-green-700 shadow-sm"
              onPress={() => onPress?.({ type: "submit" })}
            >
              <Text>Submit</Text>
            </Button>
          </KeyboardRow>
        </View>
        {problem.format === "multiplechoice" ? (
          problem.choices?.map((choice, index) => (
            <View key={`${choice}-${index.toString()}`}>
              <QuizAnswerChoice
                type="choice"
                choice={choice}
                value={"ABCDEFG".at(index)}
                onPress={onPress}
                selected={currentAnswerChoice === "ABCDEFG".at(index)}
              />
            </View>
          ))
        ) : (
          <>
            <KeyboardRow>
              <QuizKeyboardKey onPress={onPress} type="clear" value="C" />
              <QuizKeyboardKey
                onPress={onPress}
                type="sign"
                value="+/−"
                className="pb-0.5 font-bold"
              />
              <QuizKeyboardKey onPress={onPress} type="backspace">
                <Delete className="text-black" size={30} />
              </QuizKeyboardKey>
            </KeyboardRow>
            {[1, 4, 7].map((i) => (
              <KeyboardRow key={i.toString()}>
                <QuizKeyboardKey
                  onPress={onPress}
                  type="number"
                  value={i.toString()}
                />
                <QuizKeyboardKey
                  onPress={onPress}
                  type="number"
                  value={(i + 1).toString()}
                />
                <QuizKeyboardKey
                  onPress={onPress}
                  type="number"
                  value={(i + 2).toString()}
                />
              </KeyboardRow>
            ))}
            <KeyboardRow>
              <QuizKeyboardKey
                onPress={onPress}
                type="decimal"
                value="."
                disabled={!["decimal", "money"].includes(problem.format)}
              />
              <QuizKeyboardKey onPress={onPress} type="number" value="0" />
              <QuizKeyboardKey onPress={onPress} type="next">
                <RotateCw className="text-black" size={30} />
              </QuizKeyboardKey>
            </KeyboardRow>
            <KeyboardRow>
              <QuizKeyboardKey onPress={onPress} type="cursor-start">
                <ChevronsLeft className="text-black" size={30} />
              </QuizKeyboardKey>
              <QuizKeyboardKey onPress={onPress} type="cursor-end">
                <ChevronsRight className="text-black" size={30} />
              </QuizKeyboardKey>
            </KeyboardRow>
          </>
        )}
      </View>
    </View>
  );
}
